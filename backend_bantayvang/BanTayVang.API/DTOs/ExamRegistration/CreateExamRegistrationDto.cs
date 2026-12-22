using System;
using System.ComponentModel.DataAnnotations;

namespace BanTayVang.API.DTOs.ExamRegistration
{
    public class CreateExamRegistrationDto
    {
        [Required(ErrorMessage = "Họ tên là bắt buộc")]
        public string FullName { get; set; } = null!;

        [Required(ErrorMessage = "Số CCCD là bắt buộc")]
        public string IdCardNumber { get; set; } = null!;

        [Required(ErrorMessage = "Số điện thoại là bắt buộc")]
        public string PhoneNumber { get; set; } = null!;

        [Required(ErrorMessage = "Email là bắt buộc")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public string Email { get; set; } = null!;

        [Required(ErrorMessage = "Mật khẩu là bắt buộc")]
        [StringLength(100, MinimumLength = 6, ErrorMessage = "Mật khẩu phải từ 6-100 ký tự")]
        public string Password { get; set; } = null!;

        public string? WorkUnit { get; set; }

        public string? Major { get; set; }

        [Required(ErrorMessage = "Vui lòng chọn khoa/phòng ban")]
        public int? DepartmentId { get; set; }

        public string? ExamPurpose { get; set; }
    }
}
