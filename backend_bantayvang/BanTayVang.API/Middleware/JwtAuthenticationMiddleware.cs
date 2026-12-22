using BanTayVang.API.Services.Interfaces.Auth;
using System.Security.Claims;

namespace BanTayVang.API.Middleware
{
    public class JwtAuthenticationMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<JwtAuthenticationMiddleware> _logger;

        public JwtAuthenticationMiddleware(RequestDelegate next, ILogger<JwtAuthenticationMiddleware> logger)
        {
            _next = next ?? throw new ArgumentNullException(nameof(next));
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        public async Task InvokeAsync(HttpContext context, IJwtService jwtService)
        {
            try
            {
                if (ShouldSkipAuthentication(context.Request.Path))
                {
                    await _next(context);
                    return;
                }

                var token = ExtractTokenFromHeader(context.Request);
                if (string.IsNullOrEmpty(token))
                {
                    await _next(context);
                    return;
                }

                var principal = jwtService.ValidateToken(token);
                if (principal == null)
                {
                    _logger.LogWarning("SECURITY: Invalid JWT token from {IpAddress}", GetClientIpAddress(context));
                    await _next(context);
                    return;
                }

                if (principal.FindFirst("purpose")?.Value is string purpose && !string.IsNullOrEmpty(purpose))
                {
                    _logger.LogWarning("SECURITY: Special-purpose token (purpose={Purpose}) rejected for general API access from {IpAddress}",
                        purpose, GetClientIpAddress(context));
                    await _next(context);
                    return;
                }

                context.User = principal;

                var userId = GetUserIdFromPrincipal(principal);
                var username = GetUsernameFromPrincipal(principal);

                context.Items["UserId"] = userId;
                context.Items["Username"] = username;
                context.Items["UserPrincipal"] = principal;

                if (IsSensitiveOperation(context.Request))
                {
                    _logger.LogInformation("SECURITY: User {UserId} authenticated for {Method} {Path}", 
                        userId, context.Request.Method, context.Request.Path);
                }

                await _next(context);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in JWT authentication middleware");
                await _next(context);
            }
        }

        #region Private Helper Methods

        private static bool ShouldSkipAuthentication(PathString path)
        {
            var skipPaths = new[]
            {
                "/api/auth/login",
                "/api/auth/register",
                "/api/auth/refresh",
                "/api/auth/reset-password",
                "/api/auth/request-reset",
                "/api/auth/send-verification-code",
                "/api/auth/verify-email-code",
                "/api/auth/verify-reset-code",
                "/api/seed",
                "/swagger",
                "/health",
                "/favicon.ico"
            };

            return skipPaths.Any(skipPath => path.StartsWithSegments(skipPath, StringComparison.OrdinalIgnoreCase));
        }

        private static string? ExtractTokenFromHeader(HttpRequest request)
        {
            var authHeader = request.Headers.Authorization.FirstOrDefault();
            if (!string.IsNullOrEmpty(authHeader) && authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            {
                return authHeader["Bearer ".Length..].Trim();
            }

            if (request.Query.TryGetValue("access_token", out var tokenValue))
            {
                return tokenValue.ToString();
            }

            return null;
        }

        private static string GetClientIpAddress(HttpContext context)
        {
            var forwardedFor = context.Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwardedFor))
            {
                return forwardedFor.Split(',')[0].Trim();
            }

            var realIp = context.Request.Headers["X-Real-IP"].FirstOrDefault();
            if (!string.IsNullOrEmpty(realIp))
            {
                return realIp;
            }

            return context.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
        }

        private static int? GetUserIdFromPrincipal(ClaimsPrincipal principal)
        {
            var userIdClaim = principal.FindFirst("user_id")?.Value ?? 
                             principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            
            return int.TryParse(userIdClaim, out var userId) ? userId : null;
        }

        private static string? GetUsernameFromPrincipal(ClaimsPrincipal principal)
        {
            return principal.FindFirst("username")?.Value ?? 
                   principal.FindFirst(ClaimTypes.Name)?.Value;
        }

        private static bool IsSensitiveOperation(HttpRequest request)
        {
            var sensitivePaths = new[]
            {
                "/api/exam",
                "/api/question",
                "/api/auth/change-password",
                "/api/auth/logout"
            };

            var sensitiveOperations = new[] { "POST", "PUT", "DELETE" };

            return sensitivePaths.Any(path => request.Path.StartsWithSegments(path, StringComparison.OrdinalIgnoreCase)) ||
                   sensitiveOperations.Contains(request.Method.ToUpperInvariant());
        }

        #endregion
    }
}