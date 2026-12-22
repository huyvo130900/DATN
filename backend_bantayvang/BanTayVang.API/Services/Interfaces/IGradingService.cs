using BanTayVang.API.DTOs.Common;
using BanTayVang.API.DTOs.Grading;

namespace BanTayVang.API.Services.Interfaces
{
    public interface IGradingService
    {
        Task<BaseResponseDto<ExamResultDetailDto>> GetResultDetailAsync(int examSubmissionId);

        Task<BaseResponseDto<List<ExamResultDetailDto>>> GetResultsByExamAsync(int examId);

        Task<BaseResponseDto<ExamResultDetailDto>> RegradeAsync(int examSubmissionId);

        Task<BaseResponseDto> ManualGradeAsync(ManualGradingDto dto);

        Task<BaseResponseDto<List<ExamResultDetailDto>>> GetRankingByExamAsync(int examId, int top = 50);

        Task<BaseResponseDto<int>> AutoGradeAllAsync(string? restrictToDepartment = null);

        Task<BaseResponseDto<List<ExamResultDetailDto>>> GetResultsByExamCampaignAsync(int examCampaignId);

        Task<BaseResponseDto> EvaluateCandidateAsync(int examSubmissionId, string evaluation);
    }
}
