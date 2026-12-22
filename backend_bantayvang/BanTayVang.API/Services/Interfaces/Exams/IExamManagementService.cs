using BanTayVang.API.DTOs.Common;
using BanTayVang.API.DTOs.Exam;

namespace BanTayVang.API.Services.Interfaces.Exams
{
    public interface IExamManagementService
    {
        Task<BaseResponseDto<ExamPaperDto>> CreateExamAsync(CreateExamPaperDto createDto, int createdBy, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<ExamPaperDto>> GetExamByCodeAsync(string examPaperCode, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<List<ExamPaperDto>>> GetActiveExamsAsync(CancellationToken cancellationToken = default);

        Task<BaseResponseDto<List<ExamPaperDto>>> GetAllExamsAsync(string? status = null, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<ExamPaperDto>> UpdateExamStatusAsync(int examId, string status, int updatedBy, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<ExamPaperDto>> UpdateExamAsync(int examId, UpdateExamPaperDto updateDto, int updatedBy, CancellationToken cancellationToken = default);

        Task<BaseResponseDto> DeleteExamAsync(int examId, int nguoiXoa, CancellationToken cancellationToken = default);
    }
}