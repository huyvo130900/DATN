using BanTayVang.API.DTOs.Common;
using BanTayVang.API.DTOs.Exam;

namespace BanTayVang.API.Services.Interfaces
{
    public interface IExamService
    {
        Task<BaseResponseDto<ExamPaperDto>> CreateExamAsync(CreateExamPaperDto createDto, int createdBy);
        Task<BaseResponseDto<ExamPaperDto>> GetExamByCodeAsync(string examPaperCode);
        Task<BaseResponseDto<List<ExamPaperDto>>> GetActiveExamsAsync();
        Task<BaseResponseDto<List<ExamPaperDto>>> GetAllExamsAsync(string? status = null, string? department = null);
        Task<BaseResponseDto<ExamPreviewDto>> GetExamPreviewAsync(int examId);

        Task<BaseResponseDto<ExamPaperDto>> UpdateExamAsync(int examId, UpdateExamPaperDto updateDto, int updatedBy);
        Task<BaseResponseDto<ExamPaperDto>> UpdateExamStatusAsync(int examId, string status, int updatedBy);
        Task<BaseResponseDto> DeleteExamAsync(int examId, int nguoiXoa);

        Task<BaseResponseDto<ExamSubmissionDto>> StartExamAsync(StartExamDto startDto, int userId);
        Task<BaseResponseDto<List<ExamQuestionDto>>> GetExamQuestionsAsync(int examSubmissionId, int userId);

        Task<BaseResponseDto> SaveAnswerAsync(SubmitAnswerDto answerDto, int userId);
        Task<BaseResponseDto<ExamSubmissionDto>> GetExamProgressAsync(int examSubmissionId, int userId);

        Task<BaseResponseDto<ExamSubmissionDto>> SubmitExamAsync(SubmitExamDto submitDto, int userId);
        Task<BaseResponseDto> AutoSubmitExpiredExamsAsync();

        Task<BaseResponseDto<List<ExamSubmissionDto>>> GetMyResultsAsync(int userId);

        Task<BaseResponseDto> LogSuspiciousActivityAsync(int examSubmissionId, int userId, string warningType, string description);
        Task<BaseResponseDto<int>> GetWarningCountAsync(int examSubmissionId);
        
        Task<BaseResponseDto<List<DTOs.AntiCheat.ActiveStudentMonitorDto>>> GetActiveMonitorListAsync(int examCampaignId, int? myDeptId, bool isDeptManager = false);
        Task<BaseResponseDto> ForceSubmitAsync(int examSubmissionId, int? supervisorId, int? supervisorDeptId, string? supervisorDeptName = null, bool isDeptManager = false);
    }
}