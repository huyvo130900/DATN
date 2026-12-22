using BanTayVang.API.DTOs.Common;
using BanTayVang.API.DTOs.Question;
using BanTayVang.API.Models;
using Microsoft.EntityFrameworkCore.Storage;

namespace BanTayVang.API.Repositories.Interfaces
{
    public interface IQuestionRepository : IBaseRepository<Question>
    {
        Task<PagedResultDto<Question>> GetFilteredAsync(QuestionFilterDto filter);
        Task<int> GetFilteredCountAsync(QuestionFilterDto filter);
        Task<List<Question>> GetByKhoaPhongAsync(string department);
        Task<List<Question>> GetRandomQuestionsAsync(int count, int? categoryId = null);
        Task<Question?> GetWithChoicesAsync(int id);

        Task<List<Question>> GetWithChoicesByIdsAsync(IEnumerable<int> ids);
        Task<Question?> FindDuplicateAsync(string standardizedContent, string? department);

        Task<Dictionary<string, int>> GetContentIndexAsync(string? department);
        Task<List<int>> GetValidQuestionIdsAsync(List<int> questionIds);
        Task<IDbContextTransaction> BeginTransactionAsync();
    }
}