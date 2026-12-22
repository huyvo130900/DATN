using BanTayVang.API.DTOs.AntiCheat;
using BanTayVang.API.DTOs.Common;

namespace BanTayVang.API.Services.Interfaces.Security
{
    public interface IExamSecurityService
    {
        Task<BaseResponseDto> LogSecurityEventAsync(string eventType, string description, int? userId = null, string severity = "Info", CancellationToken cancellationToken = default);

        Task<BaseResponseDto> LogSuspiciousActivityAsync(int examSubmissionId, int userId, string warningType, string description, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<int>> GetWarningCountAsync(int examSubmissionId, CancellationToken cancellationToken = default);
    }
}