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
        Task<bool> SoftDeleteAsync(int id, int updatedBy);
        Task<List<Question>> GetRandomQuestionsAsync(int count, int? categoryId = null);
        Task<Question?> GetWithChoicesAsync(int id);

        /// <summary>
        /// Nạp nhiều câu hỏi kèm đáp án + loại câu hỏi trong 1 truy vấn. Dùng cho luồng import:
        /// trước đây import gọi GetWithChoicesAsync từng câu (N SELECT, mỗi SELECT còn kéo theo
        /// cả chuỗi ExamPaperQuestions -> ExamPaper -> ExamCampaign mà câu vừa chèn chắc chắn
        /// chưa có). Hàm này bỏ chuỗi include vô ích đó và gộp về 1 truy vấn.
        /// </summary>
        Task<List<Question>> GetWithChoicesByIdsAsync(IEnumerable<int> ids);
        Task<Question?> FindDuplicateAsync(string standardizedContent, string? department);

        /// <summary>
        /// Nạp MỘT LẦN bảng tra "nội dung đã chuẩn hoá -> Id" của các câu hỏi thuộc một khoa,
        /// để luồng import kiểm tra trùng lặp trong bộ nhớ. Trước đây mỗi dòng Excel/Word gọi
        /// FindDuplicateAsync riêng: import 500 dòng = 500 truy vấn, mà điều kiện
        /// `Content.ToLower().Trim() == ...` lại không dùng được index (hàm bọc quanh cột),
        /// nên mỗi truy vấn là một lần quét bảng Questions.
        /// </summary>
        Task<Dictionary<string, int>> GetContentIndexAsync(string? department);
        Task<List<int>> GetValidQuestionIdsAsync(List<int> questionIds);
        Task<IDbContextTransaction> BeginTransactionAsync();
    }
}