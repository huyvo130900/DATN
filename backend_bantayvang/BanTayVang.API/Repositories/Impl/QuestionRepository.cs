using BanTayVang.API.DTOs.Common;
using BanTayVang.API.DTOs.Question;
using BanTayVang.API.Models;
using BanTayVang.API.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace BanTayVang.API.Repositories.Impl
{
    public class QuestionRepository : IQuestionRepository
    {
        private readonly BanTayVangDbContext _context;
        
        public QuestionRepository(BanTayVangDbContext context)
        {
            _context = context;
        }

        public async Task<Question?> GetByIdAsync(int id)
        {
            return await _context.Questions
                .Include(c => c.QuestionCategory)
                .Include(c => c.QuestionOptions)
                .Include(c => c.ExamPaperQuestions)
                    .ThenInclude(dc => dc.ExamPaper)
                        .ThenInclude(d => d.ExamCampaign)
                .FirstOrDefaultAsync(c => c.Id == id && c.IsDeleted != true);
        }

        public async Task<IEnumerable<Question>> GetAllAsync()
        {
            return await _context.Questions
                .AsNoTracking()
                .Include(c => c.QuestionCategory)
                .Include(c => c.QuestionOptions)
                .Where(c => c.IsDeleted != true)
                .ToListAsync();
        }

        public async Task<PagedResultDto<Question>> GetPagedAsync(int pageNumber, int pageSize)
        {
            var query = _context.Questions
                .AsNoTracking()
                .Include(c => c.QuestionCategory)
                .Include(c => c.QuestionOptions)
                .Where(c => c.IsDeleted != true);

            var totalRecords = await query.CountAsync();
            var items = await query
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return new PagedResultDto<Question>
            {
                Items = items,
                Pagination = new PaginationDto
                {
                    PageNumber = pageNumber,
                    PageSize = pageSize,
                    TotalRecords = totalRecords,
                    TotalPages = (int)Math.Ceiling((double)totalRecords / pageSize)
                }
            };
        }

        public async Task<PagedResultDto<Question>> GetFilteredAsync(QuestionFilterDto filter)
        {
            var query = _context.Questions
                .AsNoTracking()
                .Include(c => c.QuestionCategory)
                .Include(c => c.QuestionOptions)
                .Include(c => c.ExamPaperQuestions)
                    .ThenInclude(dc => dc.ExamPaper)
                        .ThenInclude(d => d.ExamCampaign)
                .Where(c => c.IsDeleted != true);

            // Apply filters
            if (filter.QuestionCategoryId.HasValue)
                query = query.Where(c => c.QuestionCategoryId == filter.QuestionCategoryId);
                
            if (!string.IsNullOrEmpty(filter.Difficulty))
            {
                var doKhoNorm = filter.Difficulty.Trim().ToLower();
                if (doKhoNorm == "khó" || doKhoNorm == "kho" || doKhoNorm == "3") doKhoNorm = "3";
                else if (doKhoNorm == "trung bình" || doKhoNorm == "trung binh" || doKhoNorm == "trungbinh" || doKhoNorm == "2") doKhoNorm = "2";
                else doKhoNorm = "1";
                query = query.Where(c => c.Difficulty == doKhoNorm);
            }
                
            if (!string.IsNullOrEmpty(filter.Department))
            {
                query = query.Where(c => c.Department == filter.Department);
            }
            else
            {
                query = query.Where(c => c.Department != "Không thuộc ngân hàng");
            }
                
            if (!string.IsNullOrEmpty(filter.SearchKeyword))
                query = query.Where(c => c.Content!.Contains(filter.SearchKeyword));

            if (filter.ExamCampaignId.HasValue)
            {
                query = query.Where(c => c.ExamPaperQuestions.Any(dc => dc.ExamPaper != null && dc.ExamPaper.ExamCampaignId == filter.ExamCampaignId.Value));
            }

            if (filter.ExamPaperId.HasValue)
            {
                query = query.Where(c => c.ExamPaperQuestions.Any(dc => dc.ExamPaperId == filter.ExamPaperId.Value));
            }

            if (filter.ShowDuplicatesOnly == true)
            {
                query = query.Where(c => !string.IsNullOrEmpty(c.Content) && _context.Questions.Any(other => 
                    other.Id != c.Id && 
                    other.IsDeleted != true && 
                    other.Department == c.Department && 
                    !string.IsNullOrEmpty(other.Content) && 
                    other.Content.Trim().ToLower() == c.Content.Trim().ToLower()
                ));
            }

            var totalRecords = await query.CountAsync();
            var items = await query
                .Skip((filter.PageNumber - 1) * filter.PageSize)
                .Take(filter.PageSize)
                .ToListAsync();

            return new PagedResultDto<Question>
            {
                Items = items,
                Pagination = new PaginationDto
                {
                    PageNumber = filter.PageNumber,
                    PageSize = filter.PageSize,
                    TotalRecords = totalRecords,
                    TotalPages = (int)Math.Ceiling((double)totalRecords / filter.PageSize)
                }
            };
        }

        public async Task<int> GetFilteredCountAsync(QuestionFilterDto filter)
        {
            var query = _context.Questions.Where(c => c.IsDeleted != true);

            if (filter.QuestionCategoryId.HasValue)
                query = query.Where(c => c.QuestionCategoryId == filter.QuestionCategoryId);

            if (!string.IsNullOrEmpty(filter.Difficulty))
            {
                var doKhoNorm = filter.Difficulty.Trim().ToLower();
                if (doKhoNorm == "khó" || doKhoNorm == "kho" || doKhoNorm == "3") doKhoNorm = "3";
                else if (doKhoNorm == "trung bình" || doKhoNorm == "trung binh" || doKhoNorm == "trungbinh" || doKhoNorm == "2") doKhoNorm = "2";
                else doKhoNorm = "1";
                query = query.Where(c => c.Difficulty == doKhoNorm);
            }

            if (!string.IsNullOrEmpty(filter.Department))
            {
                query = query.Where(c => c.Department == filter.Department);
            }
            else
            {
                query = query.Where(c => c.Department != "Không thuộc ngân hàng");
            }

            if (!string.IsNullOrEmpty(filter.SearchKeyword))
                query = query.Where(c => c.Content!.Contains(filter.SearchKeyword));

            if (filter.ExamCampaignId.HasValue)
            {
                query = query.Where(c => c.ExamPaperQuestions.Any(dc => dc.ExamPaper != null && dc.ExamPaper.ExamCampaignId == filter.ExamCampaignId.Value));
            }

            if (filter.ExamPaperId.HasValue)
            {
                query = query.Where(c => c.ExamPaperQuestions.Any(dc => dc.ExamPaperId == filter.ExamPaperId.Value));
            }

            if (filter.ShowDuplicatesOnly == true)
            {
                query = query.Where(c => !string.IsNullOrEmpty(c.Content) && _context.Questions.Any(other => 
                    other.Id != c.Id && 
                    other.IsDeleted != true && 
                    other.Department == c.Department && 
                    !string.IsNullOrEmpty(other.Content) && 
                    other.Content.Trim().ToLower() == c.Content.Trim().ToLower()
                ));
            }

            return await query.CountAsync();
        }

        public async Task<Question?> FindDuplicateAsync(string standardizedContent, string? department)
        {
            var khoa = string.IsNullOrEmpty(department) ? null : department.Trim();
            return await _context.Questions
                .FirstOrDefaultAsync(c => c.IsDeleted != true
                    && c.Content != null
                    && c.Content.ToLower().Trim() == standardizedContent
                    && (khoa == null ? (c.Department == null || c.Department == "") : c.Department == khoa));
        }

        public async Task<Dictionary<string, int>> GetContentIndexAsync(string? department)
        {
            var khoa = string.IsNullOrEmpty(department) ? null : department.Trim();

            var rows = await _context.Questions
                .AsNoTracking()
                .Where(c => c.IsDeleted != true
                    && c.Content != null
                    && (khoa == null ? (c.Department == null || c.Department == "") : c.Department == khoa))
                .Select(c => new { c.Id, c.Content })
                .ToListAsync();

            // Chuẩn hoá trong bộ nhớ đúng như các nơi gọi đang làm (Trim().ToLower()).
            // Trùng nội dung thì giữ Id nhỏ nhất, khớp hành vi FirstOrDefault của bản cũ.
            var index = new Dictionary<string, int>();
            foreach (var r in rows.OrderBy(r => r.Id))
            {
                var key = r.Content!.Trim().ToLower();
                if (!index.ContainsKey(key)) index[key] = r.Id;
            }
            return index;
        }

        public async Task<Question?> GetWithChoicesAsync(int id)
        {
            return await _context.Questions
                .Include(c => c.QuestionOptions)
                .Include(c => c.QuestionCategory)
                .Include(c => c.ExamPaperQuestions)
                    .ThenInclude(dc => dc.ExamPaper)
                        .ThenInclude(d => d.ExamCampaign)
                .FirstOrDefaultAsync(c => c.Id == id && c.IsDeleted != true);
        }

        public async Task<List<Question>> GetWithChoicesByIdsAsync(IEnumerable<int> ids)
        {
            var idList = ids as IList<int> ?? ids.ToList();
            if (idList.Count == 0) return new List<Question>();

            return await _context.Questions
                .Include(c => c.QuestionOptions)
                .Include(c => c.QuestionCategory)
                .Where(c => idList.Contains(c.Id) && c.IsDeleted != true)
                .ToListAsync();
        }

        public async Task<List<int>> GetValidQuestionIdsAsync(List<int> questionIds)
        {
            return await _context.Questions
                .Where(c => questionIds.Contains(c.Id) && c.IsDeleted != true)
                .Select(c => c.Id)
                .ToListAsync();
        }

        public async Task<IDbContextTransaction> BeginTransactionAsync()
        {
            return await _context.Database.BeginTransactionAsync();
        }

        public async Task<Question> AddAsync(Question entity)
        {
            entity.CreatedAt = DateTime.UtcNow.AddHours(7);
            entity.IsDeleted = false;
            _context.Questions.Add(entity);
            await _context.SaveChangesAsync();
            return entity;
        }

        /// <summary>
        /// Chèn cả lô trong 1 lần SaveChanges (EF tự cascade QuestionOptions theo navigation).
        /// Áp đúng CreatedAt/IsDeleted như AddAsync ở trên để hành vi không lệch.
        /// </summary>
        public async Task<IReadOnlyList<Question>> AddRangeAsync(IEnumerable<Question> entities)
        {
            var list = entities as IList<Question> ?? entities.ToList();
            if (list.Count == 0) return Array.Empty<Question>();

            foreach (var entity in list)
            {
                entity.CreatedAt = DateTime.UtcNow.AddHours(7);
                entity.IsDeleted = false;
            }

            _context.Questions.AddRange(list);
            await _context.SaveChangesAsync();
            return list.ToList();
        }

        public async Task<Question> UpdateAsync(Question entity)
        {
            entity.UpdatedAt = DateTime.UtcNow.AddHours(7);
            _context.Questions.Update(entity);
            await _context.SaveChangesAsync();
            return entity;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var entity = await _context.Questions.FindAsync(id);
            if (entity == null) return false;
            
            _context.Questions.Remove(entity);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> SoftDeleteAsync(int id, int updatedBy)
        {
            var entity = await _context.Questions.FindAsync(id);
            if (entity == null) return false;
            
            entity.IsDeleted = true;
            entity.UpdatedAt = DateTime.UtcNow.AddHours(7);
            entity.UpdatedBy = updatedBy;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ExistsAsync(int id)
        {
            return await _context.Questions.AnyAsync(c => c.Id == id && c.IsDeleted != true);
        }

        public async Task<List<Question>> GetByKhoaPhongAsync(string department)
        {
            return await _context.Questions
                .AsNoTracking()
                .Include(c => c.QuestionOptions)
                .Where(c => c.Department == department && c.IsDeleted != true)
                .ToListAsync();
        }

        public async Task<List<Question>> GetRandomQuestionsAsync(int count, int? categoryId = null)
        {
            var query = _context.Questions
                .AsNoTracking()
                .Include(c => c.QuestionOptions)
                .Where(c => c.IsDeleted != true && c.Department != "Không thuộc ngân hàng");

            // BUG FIX: the categoryId filter was accepted by the controller (danhMucId) but never
            // threaded through to this query, so GET /api/Question/random?danhMucId=X silently
            // ignored the filter and returned questions from every category.
            if (categoryId.HasValue)
            {
                query = query.Where(c => c.QuestionCategoryId == categoryId.Value);
            }

            return await query
                .OrderBy(x => Guid.NewGuid())
                .Take(count)
                .ToListAsync();
        }
    }
}
