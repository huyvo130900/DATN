namespace BanTayVang.API.Services.Interfaces
{
    /// <summary>
    /// Email service interface
    /// OWASP A02 / A09: Secure email transmission and logging
    /// </summary>
    public interface IEmailService
    {
        /// <summary>
        /// Send a generic email
        /// </summary>
        Task<bool> SendEmailAsync(string toEmail, string subject, string body, bool isHtml = true);

        /// <summary>
        /// Gửi mã OTP xác thực email (dùng cho đăng ký thí sinh ngoại và quên mật khẩu)
        /// purpose: "RegisterVerification" | "PasswordReset"
        /// </summary>
        Task<bool> SendVerificationCodeEmailAsync(string toEmail, string code, string purpose);
    }
}