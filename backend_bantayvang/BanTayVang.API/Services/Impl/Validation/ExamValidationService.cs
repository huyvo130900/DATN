using BanTayVang.API.DTOs.Exam;
using BanTayVang.API.Models;
using BanTayVang.API.Repositories.Interfaces;
using BanTayVang.API.Services.Interfaces.Validation;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

namespace BanTayVang.API.Services.Impl.Validation
{
    /// <summary>
    /// Exam validation service implementing OWASP security standards
    /// Follows SRP - focused on validation only
    /// </summary>
    public class ExamValidationService : IExamValidationService
    {
        private readonly IExamPaperRepository _examPaperRepository;
        private readonly IExamSubmissionRepository _examSubmissionRepository;
        private readonly IQuestionRepository _questionRepository;
        private readonly BanTayVangDbContext _context;
        private readonly ILogger<ExamValidationService> _logger;

        // OWASP: Define security patterns
        private static readonly Regex SafeTextPattern = new(@"^[^<>""'%;()&+]*$", RegexOptions.Compiled);
        private static readonly Regex ExamCodePattern = new(@"^[a-zA-Z0-9_-]+$", RegexOptions.Compiled);
        private static readonly Regex SqlInjectionPattern = new(
            @"(--|;\s*--|/\*.*?\*/)" +
            @"|('\s*(or|and)\s+.+?=)" +
            @"|(\bunion\b(\s+all)?\s+\bselect\b)" +
            @"|(\b(select\s+.+?\s+from|insert\s+into|delete\s+from|drop\s+(table|database)|update\s+\S+\s+set|alter\s+(table|database)|exec(ute)?\s*\(|xp_cmdshell|sp_executesql)\b)",
            RegexOptions.IgnoreCase | RegexOptions.Compiled);

        public ExamValidationService(
            IExamPaperRepository examPaperRepository,
            IExamSubmissionRepository baithiRepository,
            IQuestionRepository questionRepository,
            BanTayVangDbContext context,
            ILogger<ExamValidationService> logger)
        {
            _examPaperRepository = examPaperRepository;
            _examSubmissionRepository = baithiRepository;
            _questionRepository = questionRepository;
            _context = context;
            _logger = logger;
        }

        public async Task<ValidationResultDto> ValidateCreateExamAsync(CreateExamPaperDto createDto, CancellationToken cancellationToken = default)
        {
            var errors = new List<string>();
            var warnings = new List<string>();

            try
            {
                // OWASP A03: Injection Prevention
                if (ContainsSqlInjection(createDto.ExamPaperCode) || ContainsSqlInjection(createDto.ExamPaperName))
                {
                    errors.Add("Input contains potentially malicious content");
                    _logger.LogWarning("SQL injection attempt detected in exam creation: {ExamCode}", createDto.ExamPaperCode);
                    return ValidationResultDto.Failure(errors, "SECURITY_VIOLATION");
                }

                // OWASP A03: XSS Prevention
                if (!string.IsNullOrEmpty(createDto.ExamPaperName) && !SafeTextPattern.IsMatch(createDto.ExamPaperName))
                {
                    errors.Add("Exam name contains invalid characters that could pose security risks");
                }

                if (!ExamCodePattern.IsMatch(createDto.ExamPaperCode))
                {
                    errors.Add("Exam code format is invalid");
                }

                // Business validation
                var existingExam = await _examPaperRepository.GetByMaDeThiAsync(createDto.ExamPaperCode);
                if (existingExam != null)
                {
                    errors.Add("Exam code already exists");
                }

                // OWASP A04: Insecure Design - Validate reasonable limits
                if (createDto.DurationMinutes.HasValue && createDto.DurationMinutes.Value > 1008000)
                {
                    errors.Add("Exam duration exceeds maximum allowed time");
                }

                if (createDto.QuestionIds.Count > 200)
                {
                    errors.Add("Too many questions (maximum 200 allowed)");
                }

                // Validate question IDs exist and are accessible
                if (createDto.QuestionIds.Any())
                {
                    var validQuestionIds = await _questionRepository.GetValidQuestionIdsAsync(createDto.QuestionIds);
                    var invalidIds = createDto.QuestionIds.Except(validQuestionIds).ToList();

                    if (invalidIds.Any())
                    {
                        errors.Add($"Invalid question IDs: {string.Join(", ", invalidIds)}");
                    }
                }

                if (createDto.StartTime < DateTime.UtcNow.AddMinutes(-10))
                {
                    warnings.Add("Start time is in the past");
                }

                if (errors.Any())
                {
                    return ValidationResultDto.Failure(errors, "VALIDATION_FAILED");
                }

                var successResult = ValidationResultDto.Success();
                successResult.Warnings = warnings;
                return successResult;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error validating exam creation");
                return ValidationResultDto.Failure("Validation error occurred", "INTERNAL_ERROR");
            }
        }

        public async Task<ValidationResultDto> ValidateStartExamAsync(StartExamDto startDto, int userId, CancellationToken cancellationToken = default)
        {
            var errors = new List<string>();

            try
            {
                // OWASP A01: Broken Access Control - Validate user permissions
                if (userId <= 0)
                {
                    errors.Add("Invalid user ID");
                    return ValidationResultDto.Failure(errors, "INVALID_USER");
                }

                // Resolve exam paper (ExamPaper)
                ExamPaper? exam = null;
                if (startDto.ExamCampaignId.HasValue)
                {
                    exam = await _examPaperRepository.ResolveExamForCandidateAsync(startDto.ExamCampaignId.Value, userId, cancellationToken);
                }
                else
                {
                    // OWASP A03: Injection Prevention
                    if (ContainsSqlInjection(startDto.ExamPaperCode))
                    {
                        errors.Add("Exam code contains invalid characters");
                        _logger.LogWarning("SQL injection attempt in exam start: {ExamCode} by user {UserId}", startDto.ExamPaperCode, userId);
                        return ValidationResultDto.Failure(errors, "SECURITY_VIOLATION");
                    }

                    // Validate exam exists
                    exam = await _examPaperRepository.GetByMaDeThiAsync(startDto.ExamPaperCode);
                }

                if (exam == null)
                {
                    errors.Add("Không tìm thấy đề thi");
                    return ValidationResultDto.Failure(errors, "EXAM_NOT_FOUND");
                }

                // FIX 1: Bỏ check cứng Status == "Active"
                // Chỉ block nếu đề bị đóng/hủy rõ ràng
                var closedStatuses = new[] { "Closed", "DaDong", "Inactive", "Cancelled" };
                if (closedStatuses.Contains(exam.Status, StringComparer.OrdinalIgnoreCase))
                {
                    errors.Add("Đề thi đã đóng, không thể thi");
                    return ValidationResultDto.Failure(errors, "EXAM_CLOSED");
                }

                var nowUtcForStartCheck = DateTime.UtcNow;

                // Kỳ thi luyện tập (IsPracticeMode) tồn tại vĩnh viễn - cần biết cờ này TRƯỚC khi
                // kiểm tra StartTime, để bỏ qua luôn cả gate "chưa đến giờ thi" bên dưới.
                var campaignIdForStatusCheck = startDto.ExamCampaignId ?? exam.ExamCampaignId;
                var campaignInfo = campaignIdForStatusCheck.HasValue
                    ? await _context.ExamCampaigns
                        .Where(c => c.Id == campaignIdForStatusCheck.Value)
                        .Select(c => new { c.Status, c.AccessMode, c.IsPracticeMode })
                        .FirstOrDefaultAsync(cancellationToken)
                    : null;
                var isPracticeMode = campaignInfo?.IsPracticeMode == true;

                if (!isPracticeMode && exam.StartTime.HasValue && exam.StartTime > nowUtcForStartCheck)
                {
                    errors.Add("Chưa đến thời gian thi");
                    return ValidationResultDto.Failure(errors, "EXAM_NOT_STARTED");
                }

                if (campaignIdForStatusCheck.HasValue)
                {
                    if (campaignInfo?.Status == "TamDung")
                    {
                        errors.Add("Kỳ thi đang tạm dừng, vui lòng thử lại sau");
                        return ValidationResultDto.Failure(errors, "EXAM_CAMPAIGN_PAUSED");
                    }
                    if (campaignInfo?.Status == "DaKetThuc")
                    {
                        errors.Add("Kỳ thi đã kết thúc");
                        return ValidationResultDto.Failure(errors, "EXAM_CAMPAIGN_ENDED");
                    }

                    if (campaignInfo?.AccessMode == "AssignedList")
                    {
                        var isAssigned = await _context.ExamAssignments
                            .AnyAsync(a => a.UserId == userId && a.ExamId == exam.Id && a.IsActive, cancellationToken);
                        if (!isAssigned)
                        {
                            errors.Add("Bạn không có trong danh sách được chỉ định thi kỳ thi này");
                            return ValidationResultDto.Failure(errors, "NOT_ASSIGNED");
                        }
                    }
                    else
                    {
                        var callerRole = await _context.Users
                            .Where(u => u.Id == userId)
                            .Select(u => new { u.RoleId, u.Department })
                            .FirstOrDefaultAsync(cancellationToken);
                        if (callerRole != null && (callerRole.RoleId == 3 || callerRole.RoleId == 6))
                        {
                            var campaignDeptNames = await _context.Set<ExamCampaignDepartment>()
                                .Where(kd => kd.ExamCampaignId == campaignIdForStatusCheck.Value)
                                .Select(kd => kd.Department!.DepartmentName)
                                .ToListAsync(cancellationToken);
                            // Case/whitespace-insensitive match: User.Department is a free-text field
                            // (UserManagementService.cs sets it straight from the admin edit-user form,
                            // not validated against the Departments table), so an exact match here would
                            // false-lock legitimate students out of their own department's exam over a
                            // harmless casing/whitespace difference.
                            var callerDeptNormalized = callerRole.Department?.Trim();
                            if (campaignDeptNames.Count > 0 &&
                                (string.IsNullOrEmpty(callerDeptNormalized) ||
                                 !campaignDeptNames.Any(n => string.Equals(n?.Trim(), callerDeptNormalized, StringComparison.OrdinalIgnoreCase))))
                            {
                                errors.Add("Kỳ thi này không thuộc khoa của bạn");
                                return ValidationResultDto.Failure(errors, "DEPARTMENT_MISMATCH");
                            }
                        }
                    }
                }

                // Check if user already completed this exam / ExamCampaign
                // Allow retakes if still within duration of ExamCampaign (or ExamPaper if standalone)
                var studentSessions = await _examSubmissionRepository.GetByTaiKhoanAsync(userId);
                bool withinDuration = false;

                if (startDto.ExamCampaignId.HasValue)
                {
                    var examCampaign = await _context.ExamCampaigns.FindAsync(startDto.ExamCampaignId.Value, cancellationToken);
                    if (examCampaign != null)
                    {
                        var start = examCampaign.StartTime;
                        var end = examCampaign.EndTime;
                        if ((!start.HasValue || nowUtcForStartCheck >= start.Value) && (!end.HasValue || nowUtcForStartCheck <= end.Value))
                        {
                            withinDuration = true;
                        }
                    }
                }
                else
                {
                    var start = exam.StartTime;
                    var duration = exam.DurationMinutes ?? 60;
                    if (start.HasValue && nowUtcForStartCheck >= start.Value && nowUtcForStartCheck <= start.Value.AddMinutes(duration))
                    {
                        withinDuration = true;
                    }
                }

                // Kỳ thi luyện tập cho phép làm lại không giới hạn số lần, bất kể thời gian - bỏ
                // qua hẳn khối kiểm tra "đã hết hạn/đã nộp bài, không được thi lại" bên dưới.
                if (!withinDuration && !isPracticeMode)
                {
                    if (startDto.ExamCampaignId.HasValue)
                    {
                        var completedSessionInCampaign = studentSessions.Any(b => b.ExamCampaignId == startDto.ExamCampaignId.Value
                            && b.Status != "InProgress" && b.Status != "Paused");
                        if (completedSessionInCampaign)
                        {
                            errors.Add("Kỳ thi đã hết hạn hoặc bạn đã nộp bài thi cho kỳ thi này và không được phép thi lại.");
                            return ValidationResultDto.Failure(errors, "EXAM_ALREADY_TAKEN");
                        }
                    }

                    var completedSessionForExamPaper = studentSessions.Any(b => b.ExamPaperId == exam.Id
                        && b.Status != "InProgress" && b.Status != "Paused");
                    if (completedSessionForExamPaper)
                    {
                        errors.Add("Đề thi đã hết hạn hoặc bạn đã nộp đề thi này và không được phép thi lại.");
                        return ValidationResultDto.Failure(errors, "EXAM_ALREADY_TAKEN");
                    }
                }

                // Check if user has an active session for this exam (concurrency check)
                var existingSession = await _examSubmissionRepository.GetActiveExamSessionAsync(userId, exam.Id);

                // OWASP A04: Validate concurrent session limits
                var activeSessions = await _examSubmissionRepository.GetActiveSessionsCountAsync(userId);
                if (activeSessions >= 3) // Max 3 concurrent exams
                {
                    errors.Add("Too many active exam sessions");
                    return ValidationResultDto.Failure(errors, "TOO_MANY_SESSIONS");
                }

                return ValidationResultDto.Success();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error validating exam start for user {UserId}", userId);
                return ValidationResultDto.Failure("Validation error occurred", "INTERNAL_ERROR");
            }
        }

        public async Task<ValidationResultDto> ValidateExamPermissionAsync(int examId, int userId, string operation, CancellationToken cancellationToken = default)
        {
            try
            {
                // OWASP A01: Broken Access Control - Implement proper authorization
                if (userId <= 0)
                {
                    return ValidationResultDto.Failure("Invalid user", "INVALID_USER");
                }

                // For CREATE operations, no examId check needed
                if (operation.ToUpper() == "CREATE")
                {
                    return ValidationResultDto.Success();
                }

                var exam = await _examPaperRepository.GetByIdAsync(examId);
                if (exam == null)
                {
                    return ValidationResultDto.Failure("Exam not found", "EXAM_NOT_FOUND");
                }

                var user = await _context.Users.FindAsync(new object[] { userId }, cancellationToken);
                if (user == null)
                {
                    return ValidationResultDto.Failure("User not found", "USER_NOT_FOUND");
                }

                // Basic permission check (should be enhanced with role-based access)
                switch (operation.ToUpper())
                {
                    case "UPDATE":
                    case "DELETE":
                        // Admin can modify any exam
                        if (user.RoleId == 1)
                        {
                            break;
                        }

                        // DeptManager (RoleId == 5) can modify exams of their department
                        if (user.RoleId == 5 && !string.IsNullOrEmpty(user.Department) && exam.Department == user.Department)
                        {
                            break;
                        }

                        // Creator can modify their own exam
                        if (exam.CreatedBy == userId)
                        {
                            break;
                        }

                        _logger.LogWarning("Unauthorized {Operation} attempt on exam {ExamId} by user {UserId}", operation, examId, userId);
                        return ValidationResultDto.Failure("Access denied", "ACCESS_DENIED");

                    case "VIEW":
                    case "TAKE":
                        // All authenticated users can view/take active exams
                        if (exam.Status != "Active" && operation == "TAKE")
                        {
                            return ValidationResultDto.Failure("Exam is not available for taking", "EXAM_INACTIVE");
                        }
                        break;

                    default:
                        return ValidationResultDto.Failure("Invalid operation", "INVALID_OPERATION");
                }

                return ValidationResultDto.Success();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error validating exam permission for user {UserId}", userId);
                return ValidationResultDto.Failure("Permission validation error", "INTERNAL_ERROR");
            }
        }

        /// <summary>
        /// OWASP A03: Injection Prevention - Check for SQL injection patterns
        /// </summary>
        private static bool ContainsSqlInjection(string input)
        {
            if (string.IsNullOrEmpty(input))
                return false;

            return SqlInjectionPattern.IsMatch(input);
        }
    }
}
