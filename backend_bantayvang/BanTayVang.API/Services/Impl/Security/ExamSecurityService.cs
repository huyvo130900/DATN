using BanTayVang.API.DTOs.AntiCheat;
using BanTayVang.API.DTOs.Common;
using BanTayVang.API.Models;
using BanTayVang.API.Repositories.Interfaces;
using BanTayVang.API.Services.Interfaces;
using BanTayVang.API.Services.Interfaces.Security;

namespace BanTayVang.API.Services.Impl.Security
{
    public class ExamSecurityService : IExamSecurityService
    {
        private readonly ICheatWarningRepository _cheatWarningRepository;
        private readonly IExamSubmissionRepository _examSubmissionRepository;
        private readonly ILogger<ExamSecurityService> _logger;
        private readonly IConfiguration _configuration;
        private readonly IAuditLogService _auditLogService;

        public ExamSecurityService(
            ICheatWarningRepository cheatWarningRepository,
            IExamSubmissionRepository baithiRepository,
            ILogger<ExamSecurityService> logger,
            IConfiguration configuration,
            IAuditLogService auditLogService)
        {
            _cheatWarningRepository = cheatWarningRepository;
            _examSubmissionRepository = baithiRepository;
            _logger = logger;
            _configuration = configuration;
            _auditLogService = auditLogService;
        }

        public async Task<BaseResponseDto> LogSecurityEventAsync(string eventType, string description, int? userId = null, string severity = "Info", CancellationToken cancellationToken = default)
        {
            try
            {
                var logData = new
                {
                    EventType = eventType,
                    Description = description,
                    UserId = userId,
                    Severity = severity,
                    Timestamp = DateTime.UtcNow,
                    CorrelationId = Guid.NewGuid().ToString()
                };

                switch (severity.ToLower())
                {
                    case "critical":
                    case "high":
                        _logger.LogError("SECURITY_EVENT: {EventType} - {Description} - User: {UserId} - Severity: {Severity} - CorrelationId: {CorrelationId}", 
                            eventType, description, userId, severity, logData.CorrelationId);
                        break;
                    case "medium":
                        _logger.LogWarning("SECURITY_EVENT: {EventType} - {Description} - User: {UserId} - Severity: {Severity} - CorrelationId: {CorrelationId}", 
                            eventType, description, userId, severity, logData.CorrelationId);
                        break;
                    default:
                        _logger.LogInformation("SECURITY_EVENT: {EventType} - {Description} - User: {UserId} - Severity: {Severity} - CorrelationId: {CorrelationId}",
                            eventType, description, userId, severity, logData.CorrelationId);
                        break;
                }

                await _auditLogService.LogActionAsync(
                    actionType: $"SECURITY_{eventType}",
                    description: $"[{severity}] {description}",
                    userId: userId);

                return BaseResponseDto.SuccessResult("Security event logged successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error logging security event: {EventType}", eventType);
                return BaseResponseDto.FailureResult("Failed to log security event");
            }
        }

        public async Task<BaseResponseDto> LogSuspiciousActivityAsync(int examSubmissionId, int userId, string warningType, string description, CancellationToken cancellationToken = default)
        {
            try
            {
                var correlationId = Guid.NewGuid().ToString();
                
                var examSubmission = await _examSubmissionRepository.GetByIdAsync(examSubmissionId);
                if (examSubmission != null)
                {
                    if (examSubmission.UserId != userId)
                    {
                        return new BaseResponseDto { Success = false, Message = "Người dùng không hợp lệ" };
                    }
                    if (warningType == "FULLSCREEN_EXIT")
                    {
                        examSubmission.WarningCount = Math.Max(examSubmission.WarningCount ?? 0, 6);
                    }
                    else
                    {
                        examSubmission.WarningCount = (examSubmission.WarningCount ?? 0) + 1;
                    }
                    await _examSubmissionRepository.UpdateAsync(examSubmission);
                }

                var warning = new CheatWarning
                {
                    ExamSubmissionId = examSubmissionId,
                    WarningType = warningType,
                    Description = description,
                    ActionTime = DateTime.UtcNow.AddHours(7),
                    SoLanViPham = 1,
                    MucDoNghiemTrong = "Medium",
                    CorrelationId = correlationId
                };

                await _cheatWarningRepository.AddAsync(warning);

                _logger.LogWarning("Suspicious activity logged: {Type} for exam session {ExamSessionId}. CorrelationId: {CorrelationId}", 
                    warningType, examSubmissionId, correlationId);

                return BaseResponseDto.SuccessResult("Suspicious activity logged successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error logging suspicious activity for exam session {ExamSessionId}", examSubmissionId);
                return BaseResponseDto.FailureResult("Failed to log suspicious activity");
            }
        }

        public async Task<BaseResponseDto<int>> GetWarningCountAsync(int examSubmissionId, CancellationToken cancellationToken = default)
        {
            try
            {
                var count = await _cheatWarningRepository.GetCountByExamSubmissionIdAsync(examSubmissionId);
                return BaseResponseDto<int>.SuccessResult(count, "Warning count retrieved successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting warning count for exam session {ExamSessionId}", examSubmissionId);
                return BaseResponseDto<int>.FailureResult("Failed to get warning count");
            }
        }
    }
}

