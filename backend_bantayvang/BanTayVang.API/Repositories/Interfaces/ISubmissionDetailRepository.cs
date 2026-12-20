using BanTayVang.API.Models;

namespace BanTayVang.API.Repositories.Interfaces
{
    public interface ISubmissionDetailRepository : IBaseRepository<SubmissionDetail>
    {
        Task<List<SubmissionDetail>> GetByBaiThiAsync(int examSubmissionId);
        Task<SubmissionDetail?> GetAnswerAsync(int examSubmissionId, int questionId);
        Task<bool> SaveAnswerAsync(SubmissionDetail detail);
        Task DeleteAnswersByQuestionAsync(int examSubmissionId, int questionId);

        /// <summary>
        /// Xoá đáp án cũ/placeholder của NHIỀU câu hỏi trong 1 lệnh. Dùng khi nộp bài: trước đây
        /// vòng lặp gọi DeleteAnswersByQuestionAsync cho từng câu, mỗi lần là 1 SELECT + 1
        /// SaveChanges - bài 40 câu tốn 80 lượt đi về DB ngay tại thời điểm nhạy cảm nhất
        /// (hết giờ, cả phòng thi nộp cùng lúc).
        /// </summary>
        Task DeleteAnswersByQuestionsAsync(int examSubmissionId, IEnumerable<int> questionIds);
        Task<int> CountCorrectAnswersAsync(int examSubmissionId);
    }
}