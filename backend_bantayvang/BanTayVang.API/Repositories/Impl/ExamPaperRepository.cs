using BanTayVang.API.Models;
using BanTayVang.API.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace BanTayVang.API.Repositories.Impl
{
    public class ExamPaperRepository : BaseRepository<ExamPaper>, IExamPaperRepository
    {
        public ExamPaperRepository(BanTayVangDbContext context) : base(context)
        {
        }

        public async Task<ExamPaper?> GetByMaDeThiAsync(string examPaperCode)
        {
            return await _dbSet
                .FirstOrDefaultAsync(d => d.ExamPaperCode == examPaperCode);
        }

        public async Task<ExamPaper?> GetByMaDeThiAsync(string examPaperCode, CancellationToken cancellationToken = default)
        {
            return await _dbSet
                .FirstOrDefaultAsync(d => d.ExamPaperCode == examPaperCode, cancellationToken);
        }

        public async Task<List<ExamPaper>> GetActiveExamsAsync()
        {
            return await _dbSet
                .Where(d => d.Status == "Active" || d.Status == "Published")
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync();
        }

        public async Task<List<ExamPaper>> GetActiveExamsAsync(CancellationToken cancellationToken = default)
        {
            return await _dbSet
                .Where(d => d.Status == "Active" || d.Status == "Published")
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync(cancellationToken);
        }

        public async Task<ExamPaper?> GetWithQuestionsAsync(int id)
        {
            return await _dbSet
                .Include(d => d.ExamPaperQuestions)
                    .ThenInclude(dc => dc.Question)
                        .ThenInclude(c => c!.QuestionOptions)
                .FirstOrDefaultAsync(d => d.Id == id);
        }

        public async Task<ExamPaper?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
        {
            return await _dbSet
                .Include(d => d.ExamPaperQuestions)
                .FirstOrDefaultAsync(d => d.Id == id, cancellationToken);
        }

        public async Task<bool> AddQuestionsToExamAsync(int ExamPaperId, List<int> questionIds)
        {
            try
            {
                var existingQuestions = await _context.ExamPaperQuestions
                    .Where(dc => dc.ExamPaperId == ExamPaperId)
                    .ToListAsync();
                _context.ExamPaperQuestions.RemoveRange(existingQuestions);

                foreach (var questionId in questionIds)
                {
                    _context.ExamPaperQuestions.Add(new ExamPaperQuestion
                    {
                        ExamPaperId = ExamPaperId,
                        QuestionId = questionId
                    });
                }

                await _context.SaveChangesAsync();
                return true;
            }
            catch
            {
                return false;
            }
        }

        public async Task<bool> UpdateExamQuestionsAsync(int examId, List<int> questionIds)
        {
            try
            {
                var existingQuestions = await _context.ExamPaperQuestions
                    .Where(dc => dc.ExamPaperId == examId)
                    .ToListAsync();
                _context.ExamPaperQuestions.RemoveRange(existingQuestions);

                foreach (var questionId in questionIds)
                {
                    _context.ExamPaperQuestions.Add(new ExamPaperQuestion
                    {
                        ExamPaperId = examId,
                        QuestionId = questionId
                    });
                }

                await _context.SaveChangesAsync();
                return true;
            }
            catch
            {
                return false;
            }
        }

        public async Task<List<ExamPaper>> GetAllExamsAsync(string? status = null, CancellationToken cancellationToken = default)
        {
            var query = _dbSet
                .Include(d => d.ExamPaperQuestions)
                .AsQueryable();
            if (!string.IsNullOrEmpty(status))
                query = query.Where(d => d.Status == status);
            return await query
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync(cancellationToken);
        }

        public async Task<ExamPaper?> ResolveExamForCandidateAsync(int examCampaignId, int userId, CancellationToken cancellationToken = default)
        {
            var kyThiExams = await _dbSet
                .Where(d => d.ExamCampaignId == examCampaignId)
                .OrderBy(d => d.Id)
                .ToListAsync(cancellationToken);

            if (!kyThiExams.Any())
            {
                return null;
            }

            var activeSession = await _context.ExamSubmissions
                .Where(b => b.UserId == userId 
                         && b.ExamCampaignId == examCampaignId 
                         && b.ExamPaperId.HasValue
                         && (b.Status == "InProgress" || b.Status == "Paused"))
                .OrderByDescending(b => b.Id)
                .FirstOrDefaultAsync(cancellationToken);

            if (activeSession != null)
            {
                var exam = kyThiExams.FirstOrDefault(d => d.Id == activeSession.ExamPaperId!.Value);
                if (exam != null)
                {
                    return exam;
                }
            }

            var pastSessions = await _context.ExamSubmissions
                .Where(b => b.UserId == userId 
                         && b.ExamCampaignId == examCampaignId 
                         && b.ExamPaperId.HasValue)
                .ToListAsync(cancellationToken);

            var examAttemptCounts = pastSessions
                .GroupBy(b => b.ExamPaperId!.Value)
                .ToDictionary(g => g.Key, g => g.Count());

            int startIndex = -1;
            var campaignDeptNames = await _context.Set<ExamCampaignDepartment>()
                .Where(kd => kd.ExamCampaignId == examCampaignId)
                .Select(kd => kd.Department!.DepartmentName)
                .ToListAsync(cancellationToken);
            if (campaignDeptNames.Count > 0)
            {
                var students = await _context.Users
                    .Where(u => u.Department != null && campaignDeptNames.Contains(u.Department) && u.RoleId == 3)
                    .OrderBy(u => u.Id)
                    .Select(u => u.Id)
                    .ToListAsync(cancellationToken);

                var studentIndex = students.IndexOf(userId);
                if (studentIndex >= 0)
                {
                    startIndex = studentIndex % kyThiExams.Count;
                }
            }

            if (startIndex == -1)
            {
                startIndex = userId % kyThiExams.Count;
            }

            int N = kyThiExams.Count;
            var sortedExams = kyThiExams
                .Select((exam, i) => new
                {
                    Exam = exam,
                    Attempts = examAttemptCounts.TryGetValue(exam.Id, out var count) ? count : 0,
                    OrderIndex = (i - startIndex + N) % N
                })
                .OrderBy(x => x.Attempts)
                .ThenBy(x => x.OrderIndex)
                .Select(x => x.Exam)
                .ToList();

            return sortedExams.FirstOrDefault();
        }

        public async Task<IDbContextTransaction> BeginTransactionAsync()
        {
            return await _context.Database.BeginTransactionAsync();
        }

        public override async Task<bool> DeleteAsync(int id)
        {
            var entity = await _dbSet
                .Include(d => d.ExamPaperQuestions)
                .FirstOrDefaultAsync(d => d.Id == id);
            if (entity == null)
                return false;

            if (entity.ExamPaperQuestions != null && entity.ExamPaperQuestions.Any())
            {
                _context.ExamPaperQuestions.RemoveRange(entity.ExamPaperQuestions);
            }

            var assignments = await _context.ExamAssignments
                .Where(a => a.ExamId == id)
                .ToListAsync();
            if (assignments.Any())
            {
                _context.ExamAssignments.RemoveRange(assignments);
            }

            var examSubmissions = await _context.ExamSubmissions
                .Include(b => b.CheatWarnings)
                .Include(b => b.SubmissionDetails)
                .Where(b => b.ExamPaperId == id)
                .ToListAsync();
            if (examSubmissions.Any())
            {
                foreach (var bt in examSubmissions)
                {
                    if (bt.CheatWarnings != null && bt.CheatWarnings.Any())
                        _context.CheatWarnings.RemoveRange(bt.CheatWarnings);
                    if (bt.SubmissionDetails != null && bt.SubmissionDetails.Any())
                        _context.SubmissionDetails.RemoveRange(bt.SubmissionDetails);
                }
                _context.ExamSubmissions.RemoveRange(examSubmissions);
            }

            _dbSet.Remove(entity);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
