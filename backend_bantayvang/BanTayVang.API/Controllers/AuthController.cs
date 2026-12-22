using BanTayVang.API.Attributes;
using BanTayVang.API.DTOs.Auth;
using BanTayVang.API.Services.Interfaces;
using BanTayVang.API.Services.Interfaces.Auth;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace BanTayVang.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("auth")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly IEmailVerificationService _emailVerificationService;
        private readonly IAuditLogService _auditLogService;
        private readonly ILogger<AuthController> _logger;

        public AuthController(
            IAuthService authService,
            IEmailVerificationService emailVerificationService,
            IAuditLogService auditLogService,
            ILogger<AuthController> logger)
        {
            _authService = authService ?? throw new ArgumentNullException(nameof(authService));
            _emailVerificationService = emailVerificationService ?? throw new ArgumentNullException(nameof(emailVerificationService));
            _auditLogService = auditLogService ?? throw new ArgumentNullException(nameof(auditLogService));
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto registerDto, CancellationToken cancellationToken = default)
        {
            try
            {
                var result = await _authService.RegisterAsync(registerDto, cancellationToken);
                
                if (result.Success)
                {
                    return Ok(result);
                }

                return BadRequest(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in register endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra trong quá trình đăng ký" });
            }
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto loginDto, CancellationToken cancellationToken = default)
        {
            try
            {
                loginDto.IpAddress = GetClientIpAddress();
                loginDto.UserAgent = Request.Headers.UserAgent.ToString();

                var result = await _authService.LoginAsync(loginDto, cancellationToken);
                
                if (result.Success)
                {
                    await _auditLogService.LogActionAsync(
                        actionType: "POST /api/auth/login",
                        description: "Đăng nhập hệ thống",
                        userId: result.Data?.User?.Id,
                        username: result.Data?.User?.Username ?? loginDto.Username,
                        examSubmissionId: null,
                        ipAddress: loginDto.IpAddress,
                        userAgent: loginDto.UserAgent,
                        method: "POST",
                        path: "/api/auth/login",
                        statusCode: 200,
                        department: null
                    );
                    return Ok(result);
                }

                await _auditLogService.LogActionAsync(
                    actionType: "POST /api/auth/login",
                    description: $"Đăng nhập thất bại: {result.Message}",
                    userId: null,
                    username: loginDto.Username,
                    examSubmissionId: null,
                    ipAddress: loginDto.IpAddress,
                    userAgent: loginDto.UserAgent,
                    method: "POST",
                    path: "/api/auth/login",
                    statusCode: 400,
                    department: null
                );
                return BadRequest(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in login endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra trong quá trình đăng nhập" });
            }
        }

        [HttpPost("refresh")]
        public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenDto refreshTokenDto, CancellationToken cancellationToken = default)
        {
            try
            {
                refreshTokenDto.IpAddress = GetClientIpAddress();

                var result = await _authService.RefreshTokenAsync(refreshTokenDto, cancellationToken);
                
                if (result.Success)
                {
                    return Ok(result);
                }

                return BadRequest(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in refresh token endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi làm mới token" });
            }
        }

        [HttpPost("logout")]
        [RequireAuth]
        public async Task<IActionResult> Logout([FromBody] LogoutDto logoutDto, CancellationToken cancellationToken = default)
        {
            try
            {
                var userId = GetCurrentUserId();
                var result = await _authService.LogoutAsync(logoutDto, userId, cancellationToken);
                
                if (result.Success)
                {
                    return Ok(result);
                }

                return BadRequest(result);
            }
            catch (UnauthorizedAccessException)
            {
                return Unauthorized(new { success = false, message = "Không tìm thấy thông tin xác thực" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in logout endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi đăng xuất" });
            }
        }

        [HttpPost("change-password")]
        [RequireAuth]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto changePasswordDto, CancellationToken cancellationToken = default)
        {
            try
            {
                var userId = GetCurrentUserId();
                var result = await _authService.ChangePasswordAsync(changePasswordDto, userId, cancellationToken);
                
                if (result.Success)
                {
                    return Ok(result);
                }

                return BadRequest(result);
            }
            catch (UnauthorizedAccessException)
            {
                return Unauthorized(new { success = false, message = "Không tìm thấy thông tin xác thực" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in change password endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi đổi mật khẩu" });
            }
        }

        [HttpGet("validate")]
        public async Task<IActionResult> ValidateToken(CancellationToken cancellationToken = default)
        {
            try
            {
                var token = ExtractTokenFromHeader();
                if (string.IsNullOrEmpty(token))
                {
                    return BadRequest(new { success = false, message = "Token không được cung cấp" });
                }

                var result = await _authService.ValidateTokenAsync(token, cancellationToken);
                
                if (result.Success)
                {
                    return Ok(result);
                }

                return BadRequest(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in validate token endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi xác thực token" });
            }
        }

        [HttpGet("me")]
        [RequireAuth]
        public async Task<IActionResult> GetCurrentUser(CancellationToken cancellationToken = default)
        {
            try
            {
                var userId = GetCurrentUserId();
                var result = await _authService.GetCurrentUserAsync(userId, cancellationToken);
                
                if (result.Success)
                {
                    return Ok(result);
                }

                return BadRequest(result);
            }
            catch (UnauthorizedAccessException)
            {
                return Unauthorized(new { success = false, message = "Không tìm thấy thông tin xác thực" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in get current user endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi lấy thông tin người dùng" });
            }
        }

        [HttpPost("request-reset")]
        public async Task<IActionResult> RequestPasswordReset([FromBody] string email, CancellationToken cancellationToken = default)
        {
            try
            {
                var result = await _authService.RequestPasswordResetAsync(email, cancellationToken);
                
                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in request password reset endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi yêu cầu đặt lại mật khẩu" });
            }
        }

        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] PasswordResetRequest resetRequest, CancellationToken cancellationToken = default)
        {
            try
            {
                var result = await _authService.ResetPasswordAsync(resetRequest.Token, resetRequest.NewPassword, cancellationToken);
                
                if (result.Success)
                {
                    return Ok(result);
                }

                return BadRequest(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in reset password endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi đặt lại mật khẩu" });
            }
        }

        [HttpPost("revoke-sessions/{userId}")]
        [RequireRole(Models.Enums.UserRole.Admin)]
        public async Task<IActionResult> RevokeAllUserSessions(int userId, CancellationToken cancellationToken = default)
        {
            try
            {
                var result = await _authService.RevokeAllUserSessionsAsync(userId, cancellationToken);
                
                if (result.Success)
                {
                    return Ok(result);
                }

                return BadRequest(result);
            }
            catch (UnauthorizedAccessException)
            {
                return Unauthorized(new { success = false, message = "Không tìm thấy thông tin xác thực" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in revoke sessions endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi thu hồi phiên đăng nhập" });
            }
        }

        [HttpPost("send-verification-code")]
        public async Task<IActionResult> SendVerificationCode([FromBody] SendEmailVerificationCodeDto dto, CancellationToken cancellationToken = default)
        {
            try
            {
                var ip = GetClientIpAddress();
                var (success, message) = await _emailVerificationService.SendCodeAsync(dto.Email, "RegisterVerification", ip, cancellationToken);

                if (success)
                {
                    return Ok(new { success = true, message });
                }

                return BadRequest(new { success = false, message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in send-verification-code endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi gửi mã xác nhận" });
            }
        }

        [HttpPost("verify-email-code")]
        public async Task<IActionResult> VerifyEmailCode([FromBody] VerifyEmailCodeDto dto, CancellationToken cancellationToken = default)
        {
            try
            {
                var (success, message) = await _emailVerificationService.VerifyCodeAsync(dto.Email, dto.Code, "RegisterVerification", cancellationToken);

                if (success)
                {
                    return Ok(new { success = true, message });
                }

                return BadRequest(new { success = false, message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in verify-email-code endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi xác thực mã" });
            }
        }

        [HttpPost("verify-reset-code")]
        public async Task<IActionResult> VerifyResetCode([FromBody] VerifyPasswordResetCodeDto dto, CancellationToken cancellationToken = default)
        {
            try
            {
                var result = await _authService.VerifyPasswordResetCodeAsync(dto.Email, dto.Code, cancellationToken);

                if (result.Success)
                {
                    return Ok(result);
                }

                return BadRequest(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in verify-reset-code endpoint");
                return StatusCode(500, new { success = false, message = "Có lỗi xảy ra khi xác thực mã" });
            }
        }

        #region Private Helper Methods

        private int GetCurrentUserId()
        {
            var userId = HttpContext.Items["UserId"] as int?;
            if (!userId.HasValue)
            {
                throw new UnauthorizedAccessException("User ID not found in context");
            }
            return userId.Value;
        }

        private string GetClientIpAddress()
        {
            var forwardedFor = Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
            {
                return forwardedFor.Split(',')[0].Trim();
            }

            var realIp = Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
            {
                return realIp;
            }

            return HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
        }

        private string? ExtractTokenFromHeader()
        {
            var authHeader = Request.Headers.Authorization.FirstOrDefault();
            if (string.IsNullOrEmpty(authHeader) || !authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }

            return authHeader["Bearer ".Length..].Trim();
        }

        #endregion
    }

    public class SendEmailVerificationCodeDto
    {
        [Required(ErrorMessage = "Email là bắt buộc")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public string Email { get; set; } = string.Empty;
    }

    public class VerifyEmailCodeDto
    {
        [Required(ErrorMessage = "Email là bắt buộc")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mã xác nhận là bắt buộc")]
        public string Code { get; set; } = string.Empty;
    }

    public class VerifyPasswordResetCodeDto
    {
        [Required(ErrorMessage = "Email là bắt buộc")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mã xác nhận là bắt buộc")]
        public string Code { get; set; } = string.Empty;
    }

    public class PasswordResetRequest
    {
        public string Token { get; set; } = string.Empty;
        public string NewPassword { get; set; } = string.Empty;
    }
}