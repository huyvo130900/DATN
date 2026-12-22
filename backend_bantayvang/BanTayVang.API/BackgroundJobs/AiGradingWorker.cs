using BanTayVang.API.Helpers;
using BanTayVang.API.Hubs;
using BanTayVang.API.Models;
using BanTayVang.API.Services.Impl;
using BanTayVang.API.Services.Impl.Exams;
using BanTayVang.API.Services.Interfaces;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace BanTayVang.API.BackgroundJobs
{
    public class AiGradingWorker : BackgroundService
    {
        private readonly AiGradingQueue _queue;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<AiGradingWorker> _logger;

        public AiGradingWorker(
            AiGradingQueue queue,
            IServiceScopeFactory scopeFactory,
            ILogger<AiGradingWorker> logger)
        {
            _queue = queue;
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("AiGradingWorker started - cho doi cau tu luan can cham...");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await foreach (var item in _queue.ReadAllAsync(stoppingToken))
                    {
                        await ProcessItemAsync(item.SubmissionDetailId, item.AutoFinalize, stoppingToken);
                    }
                    break;
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "AiGradingWorker: loi khong mong doi trong vong lap doc queue, se thu lai sau 5s");
                    try { await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken); } catch (OperationCanceledException) { break; }
                }
            }

            _logger.LogInformation("AiGradingWorker stopped.");
        }

        private async Task ProcessItemAsync(int submissionDetailId, bool autoFinalize, CancellationToken stoppingToken)
        {
            _logger.LogInformation("AI bat dau cham SubmissionDetail {Id}", submissionDetailId);

            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<BanTayVangDbContext>();
                var aiService = scope.ServiceProvider.GetRequiredService<IAIGradingService>();
                var hubContext = scope.ServiceProvider.GetRequiredService<IHubContext<NotificationHub>>();

                var detail = await db.SubmissionDetails
                    .Include(c => c.Question)
                    .Include(c => c.ExamSubmission)
                        .ThenInclude(e => e!.User)
                    .FirstOrDefaultAsync(c => c.Id == submissionDetailId, stoppingToken);

                if (detail == null)
                {
                    _logger.LogWarning("Khong tim thay SubmissionDetail {Id}", submissionDetailId);
                    return;
                }

                if (detail.AiGradingStatus == "Done")
                {
                    _logger.LogInformation("SubmissionDetail {Id} da duoc AI cham, bo qua", submissionDetailId);
                    return;
                }

                detail.AiGradingStatus = "Processing";
                await db.SaveChangesAsync(stoppingToken);

                var (score, comment) = await aiService.GradeEssayAsync(
                    detail.Question?.Content ?? "",
                    detail.Question?.SuggestedAnswer,
                    detail.EssayAnswer,
                    detail.EssayImageUrl,
                    stoppingToken);

                detail.AiScore = score;
                detail.AiComment = comment;
                detail.AiGradingStatus = "Done";

                if (autoFinalize)
                {
                    await db.SubmissionDetails
                        .Where(c => c.Id == submissionDetailId && c.ScoreObtained == null)
                        .ExecuteUpdateAsync(s => s
                            .SetProperty(c => c.ScoreObtained, score)
                            .SetProperty(c => c.TeacherComment, $"[AI] {comment}"), stoppingToken);
                }

                await db.SaveChangesAsync(stoppingToken);
                _logger.LogInformation("AI cham xong SubmissionDetail {Id}: score={Score}, autoFinalize={AutoFinalize}", submissionDetailId, score, autoFinalize);

                if (detail.ExamSubmissionId.HasValue)
                {
                    await RecalculateTotalScoreAsync(db, detail.ExamSubmissionId.Value, stoppingToken);
                }

                var actualScoreObtained = await db.SubmissionDetails
                    .Where(c => c.Id == submissionDetailId)
                    .Select(c => c.ScoreObtained)
                    .FirstOrDefaultAsync(stoppingToken);

                var managerId = detail.ExamSubmission?.UserId ?? 0;
                try
                {
                    await hubContext.Clients
                        .All
                        .SendAsync("AiGradingDone", new
                        {
                            submissionDetailId = detail.Id,
                            examSubmissionId = detail.ExamSubmissionId,
                            aiScore = score,
                            aiComment = comment,
                            scoreObtained = actualScoreObtained
                        }, stoppingToken);
                }
                catch (Exception hubEx)
                {
                    _logger.LogWarning(hubEx, "SignalR push that bai cho SubmissionDetail {Id}", submissionDetailId);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Loi khi AI cham SubmissionDetail {Id}", submissionDetailId);

                try
                {
                    using var scope = _scopeFactory.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<BanTayVangDbContext>();
                    var detail = await db.SubmissionDetails.FindAsync(submissionDetailId);
                    if (detail != null)
                    {
                        detail.AiGradingStatus = "Error";
                        var errMsg = ex.Message ?? "Loi khong xac dinh";
                        detail.AiComment = errMsg.Length > 500 ? errMsg[..500] : errMsg;
                        await db.SaveChangesAsync();
                    }
                }
                catch (Exception innerEx)
                {
                    _logger.LogError(innerEx, "Khong the cap nhat AiGradingStatus=Error cho {Id}", submissionDetailId);
                }
            }
        }

        private async Task RecalculateTotalScoreAsync(BanTayVangDbContext db, int examSubmissionId, CancellationToken ct)
        {
            var examSubmission = await db.ExamSubmissions
                .FirstOrDefaultAsync(b => b.Id == examSubmissionId, ct);

            if (examSubmission == null) return;

            var details = await db.SubmissionDetails
                .AsNoTracking()
                .Include(c => c.Question)
                    .ThenInclude(q => q!.QuestionCategory)
                .Include(c => c.Question)
                    .ThenInclude(q => q!.QuestionOptions)
                .Where(c => c.ExamSubmissionId == examSubmissionId)
                .ToListAsync(ct);

            double sumScore = 0;
            int correctAnswers = 0;

            var byQuestion = details
                .Where(c => c.QuestionId.HasValue)
                .GroupBy(c => c.QuestionId!.Value);

            foreach (var group in byQuestion)
            {
                var question = group.First().Question;
                var categoryName = question?.QuestionCategory?.CategoryName;
                bool isTuLuan = EssayQuestionHelper.IsEssay(question);

                if (isTuLuan)
                {
                    var s = group.First().ScoreObtained;
                    if (s > 0) correctAnswers++;
                    sumScore += s ?? 0;
                }
                else
                {
                    var groupSum = group.Sum(c => c.ScoreObtained ?? 0);
                    if (groupSum > 0) correctAnswers++;
                    sumScore += groupSum;
                }
            }

            examSubmission.CorrectAnswers = correctAnswers;
            examSubmission.TotalScore = ExamSubmissionService.CalculateTotalScore(sumScore, examSubmission.TotalQuestions ?? 0);
            await db.SaveChangesAsync(ct);

            _logger.LogInformation("Tinh lai TotalScore ExamSubmission {Id}: {Score}", examSubmissionId, examSubmission.TotalScore);
        }
    }
}
