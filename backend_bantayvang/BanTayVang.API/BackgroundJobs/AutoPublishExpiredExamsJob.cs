using BanTayVang.API.Helpers;
using BanTayVang.API.Models;
using Microsoft.EntityFrameworkCore;

namespace BanTayVang.API.BackgroundJobs
{
    public class AutoPublishExpiredExamsJob : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<AutoPublishExpiredExamsJob> _logger;
        private readonly TimeSpan _interval = TimeSpan.FromMinutes(2);

        public AutoPublishExpiredExamsJob(
            IServiceScopeFactory scopeFactory,
            ILogger<AutoPublishExpiredExamsJob> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("AutoPublishExpiredExamsJob started");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await PublishExpiredExamsAsync(stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in AutoPublishExpiredExamsJob");
                }

                try
                {
                    await Task.Delay(_interval, stoppingToken);
                }
                catch (TaskCanceledException)
                {
                    break;
                }
            }

            _logger.LogInformation("AutoPublishExpiredExamsJob stopped");
        }

        private async Task PublishExpiredExamsAsync(CancellationToken ct)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<BanTayVangDbContext>();

            var now = DateTime.UtcNow.AddHours(7);
            var nowUtc = DateTime.UtcNow;

            var candidates = await db.ExamPapers
                .Include(d => d.ExamCampaign)
                .Where(d => d.IsResultPublished == false
                         && d.ExamCampaignId != null
                         && d.ExamCampaign != null
                         && d.ExamCampaign.EndTime != null
                         && d.ExamCampaign.EndTime <= nowUtc)
                .ToListAsync(ct);

            int published = 0;

            foreach (var examPaper in candidates)
            {
                bool hasInProgress = await db.ExamSubmissions
                    .AnyAsync(b => b.ExamPaperId == examPaper.Id && b.Status == "InProgress", ct);

                if (hasInProgress)
                    continue;

                bool hasUngradedEssay = await db.SubmissionDetails
                    .AnyAsync(c => c.ExamSubmission != null
                                && c.ExamSubmission.ExamPaperId == examPaper.Id
                                && c.ExamSubmission.Status == "Completed"
                                && c.Question != null
                                && c.Question.QuestionCategory != null
                                && EssayQuestionHelper.EssayCategoryNamesArray.Contains(c.Question.QuestionCategory.CategoryName)
                                && c.ScoreObtained == null, ct);

                if (hasUngradedEssay)
                {
                    _logger.LogInformation(
                        "AutoPublish: skipping ExamPaper {TenDe} (Id={Id}) - still has ungraded essay answers",
                        examPaper.ExamPaperName, examPaper.Id);
                    continue;
                }

                examPaper.IsResultPublished = true;
                examPaper.PublishedAt = now;
                published++;

                _logger.LogInformation(
                    "Auto-published ExamPaper {TenDe} (Id={Id}) at {Time}",
                    examPaper.ExamPaperName, examPaper.Id, now);
            }

            if (published > 0)
            {
                await db.SaveChangesAsync(ct);
                _logger.LogInformation("AutoPublish: published {Count} đề thi", published);
            }
        }
    }
}
