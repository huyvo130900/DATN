using System.Security.Claims;

namespace BanTayVang.API.Helpers
{
    /// <summary>
    /// Extracts department context from JWT for DeptManager role-based filtering.
    /// </summary>
    public static class DepartmentAuthHelper
    {
        public static bool IsAdmin(ClaimsPrincipal user)
            => user.IsInRole("Admin");

        public static bool IsDeptManager(ClaimsPrincipal user)
            => user.IsInRole("DeptManager");

        /// <summary>
        /// Returns null for Admin (unrestricted), or the DeptManagerDeptId for DeptManager.
        /// </summary>
        public static int? GetDeptManagerDepartmentId(ClaimsPrincipal user)
        {
            if (IsAdmin(user)) return null;
            var claim = user.FindFirst("managed_department_id")?.Value;
            return int.TryParse(claim, out var id) ? id : (int?)null;
        }

        public static string? GetDepartmentClaim(ClaimsPrincipal user)
            => user.FindFirst("department_claim")?.Value;

        public static int? GetUserId(ClaimsPrincipal user)
        {
            var val = user.FindFirst("user_id")?.Value
                ?? user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(val, out var id) ? id : (int?)null;
        }

        /// <summary>
        /// Thong bao dung chung khi tai khoan quan ly khoa chua duoc gan Khoa/Phong.
        /// </summary>
        public const string NoScopeMessage =
            "Tài khoản quản lý khoa chưa được gán Khoa/Phòng để quản lý.";

        /// <summary>
        /// Khoa ma mot DeptManager bi gioi han vao, dung de ghim filter/DTO theo khoa do.
        /// Tra ve false khi claim thieu hoac rong - khi do caller BAT BUOC phai tu choi request,
        /// khong duoc di tiep ma khong gioi han pham vi.
        /// </summary>
        public static bool TryGetScopedDepartment(ClaimsPrincipal user, out string department)
        {
            department = GetDepartmentClaim(user) ?? string.Empty;
            return !string.IsNullOrWhiteSpace(department);
        }

        // BUG FIX: claim "department_claim" RONG truoc day duoc coi la "khong gioi han" -
        // JwtService phat claim bang `user.Department ?? string.Empty`, nen mot tai khoan
        // DeptManager co Department = NULL (Department tren DTO tao user la `string?`, khong
        // [Required], nen chi can admin bo trong mot o) se nhan claim rong va vuot qua MOI
        // so sanh khoa: xem/sua/xoa user va cau hoi cua moi khoa khac. Claim rong phai
        // fail closed, giong cach managed_department_id == null da fail closed o
        // ExamMonitorHub / StatisticsController / ExamCampaignController.
        public static bool CanAccessDepartment(ClaimsPrincipal user, string? department)
        {
            if (IsAdmin(user)) return true;
            if (!IsDeptManager(user)) return false;
            return TryGetScopedDepartment(user, out var myDepartment) && myDepartment == department;
        }
    }
}
