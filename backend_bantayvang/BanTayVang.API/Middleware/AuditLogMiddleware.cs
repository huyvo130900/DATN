using BanTayVang.API.Services.Interfaces;
using System.Security.Claims;

namespace BanTayVang.API.Middleware
{
    public class AuditLogMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<AuditLogMiddleware> _logger;

        // PERF: "GET" từng nằm trong danh sách này, nghĩa là MỖI request đọc dữ liệu cũng ghi
        // thêm một dòng AuditLogs, chờ đồng bộ ngay trong request. Đo trên DB thật: 18.867 dòng
        // AuditLogs, trong đó 16.493 (87%) là GET - lớn gấp hơn chục lần toàn bộ dữ liệu nghiệp
        // vụ cộng lại (257 câu hỏi, 46 user, 39 bài thi). Ba hậu quả: mỗi lần đọc chậm thêm một
        // lượt ghi DB; bảng phình vô hạn vì Phòng chờ thi poll 30 giây và chuông thông báo poll
        // 60 giây cứ chạy là cứ ghi; và trang Nhật ký thao tác bị loãng, hành động thật bị chôn
        // giữa hàng nghìn dòng "GET /api/Notification/unread-count".
        // Nhật ký thao tác chỉ cần ghi các thay đổi - cộng một danh sách trắng nhỏ ở dưới cho
        // những lượt ĐỌC thật sự cần dấu vết.
        private static readonly HashSet<string> AuditedMethods = new(StringComparer.OrdinalIgnoreCase)
        {
            "POST", "PUT", "DELETE", "PATCH"
        };

        /// <summary>
        /// Các request GET vẫn được ghi nhật ký: hành vi mang dữ liệu RA KHỎI hệ thống (xuất
        /// Excel kết quả thi, bảng xếp hạng) - đúng thứ một nhật ký thao tác cần lưu dấu.
        /// Khớp theo đoạn "/export" nên không vơ cả /api/Grading/exam/{id}/results vào.
        /// Riêng các GET tải file template (import-template, import-word-template) thì không
        /// ghi, vì template là file mẫu rỗng, không mang dữ liệu thật ra ngoài.
        /// </summary>
        private static readonly string[] AuditedGetSegments =
        {
            "/export",   // /api/Grading/exam/{id}/export, /ranking/export
        };

        private static readonly string[] SkipPaths =
        {
            "/api/exam/answer",
            "/swagger",
            "/health",
            "/hubs",
            "/api/auth/login"
        };

        public AuditLogMiddleware(RequestDelegate next, ILogger<AuditLogMiddleware> logger)
        {
            _next = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context, IAuditLogService auditLogService)
        {
            await _next(context);

            try
            {
                if (!ShouldLog(context)) return;

                // Extract user info from JWT claims
                var userId = GetUserId(context);
                var username = GetUsername(context);
                var department = context.User?.FindFirst("department_claim")?.Value;

                var ipAddress = GetClientIp(context);
                var userAgent = context.Request.Headers.UserAgent.ToString();
                var path = context.Request.Path.Value ?? "";
                var method = context.Request.Method;
                var statusCode = context.Response.StatusCode;

                // ActionType: short label e.g. "POST /api/Question"
                var actionType = $"{method} {path}";
                if (actionType.Length > 100) actionType = actionType.Substring(0, 100);

                var description = $"{method} {path} → {statusCode}";

                await auditLogService.LogActionAsync(
                    actionType: actionType,
                    description: description,
                    userId: userId,
                    username: username,
                    examSubmissionId: null,
                    ipAddress: ipAddress,
                    userAgent: userAgent,
                    method: method,
                    path: path,
                    statusCode: statusCode,
                    department: department);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in audit log middleware");
            }
        }

        private static int? GetUserId(HttpContext context)
        {
            var val = context.User?.FindFirst("user_id")?.Value
                ?? context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(val, out var id) ? id : null;
        }

        private static string? GetUsername(HttpContext context)
            => context.User?.FindFirst("username")?.Value
            ?? context.User?.FindFirst(ClaimTypes.Name)?.Value;

        private static bool ShouldLog(HttpContext context)
        {
            var method = context.Request.Method;
            var path = context.Request.Path.Value ?? "";

            if (SkipPaths.Any(s => path.StartsWith(s, StringComparison.OrdinalIgnoreCase)))
                return false;

            if (AuditedMethods.Contains(method)) return true;

            // GET chỉ ghi khi nằm trong danh sách trắng (xuất dữ liệu ra ngoài)
            return HttpMethods.IsGet(method)
                && AuditedGetSegments.Any(s => path.Contains(s, StringComparison.OrdinalIgnoreCase));
        }

        private static string GetClientIp(HttpContext context)
        {
            var forwarded = context.Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (!string.IsNullOrEmpty(forwarded)) return forwarded.Split(',')[0].Trim();
            return context.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
        }
    }
}
