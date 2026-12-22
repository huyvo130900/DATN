using BanTayVang.API.DTOs.Common;
using BanTayVang.API.DTOs.Exam;

namespace BanTayVang.API.Services.Interfaces.Exams
{
    public interface IExamSubmissionService
    {
        Task<BaseResponseDto> SaveAnswerAsync(SubmitAnswerDto answerDto, int userId, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<ExamSubmissionDto>> SubmitExamAsync(SubmitExamDto submitDto, int userId, CancellationToken cancellationToken = default);

        Task<BaseResponseDto> AutoSubmitExpiredExamsAsync(CancellationToken cancellationToken = default);

        Task<BaseResponseDto> ForceSubmitAsync(int examSubmissionId, int? supervisorId, int? supervisorDeptId, string? supervisorDeptName = null, bool isDeptManager = false);

        Task<BaseResponseDto<bool>> ValidateAnswerAsync(SubmitAnswerDto answerDto, CancellationToken cancellationToken = default);
    }
}