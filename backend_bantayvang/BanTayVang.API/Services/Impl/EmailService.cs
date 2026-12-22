using BanTayVang.API.Configuration;
using BanTayVang.API.Services.Interfaces;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace BanTayVang.API.Services.Impl
{
    /// <summary>
    /// Email service using MailKit with SMTP
    /// OWASP A02: Cryptographic Failures - Use TLS
    /// OWASP A09: Security Logging - Log email events
    /// </summary>
    public class EmailService : IEmailService
    {
        private readonly EmailSettings _settings;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IOptions<EmailSettings> settings, ILogger<EmailService> logger)
        {
            _settings = settings.Value;
            _logger = logger;
        }

        public async Task<bool> SendEmailAsync(string toEmail, string subject, string body, bool isHtml = true)
        {
            try
            {
                if (!_settings.EnableEmailSending)
                {
                    // Dev mode: just log instead of sending
                    _logger.LogInformation("EMAIL [DEV MODE - NOT SENT]: To={ToEmail}, Subject={Subject}", toEmail, subject);
                    return true;
                }

                if (string.IsNullOrWhiteSpace(toEmail))
                {
                    _logger.LogWarning("Email recipient is empty");
                    return false;
                }

                var message = new MimeMessage();
                message.From.Add(new MailboxAddress(_settings.FromName, _settings.FromEmail));
                message.To.Add(MailboxAddress.Parse(toEmail));
                message.Subject = subject;

                var bodyBuilder = new BodyBuilder();
                if (isHtml)
                    bodyBuilder.HtmlBody = body;
                else
                    bodyBuilder.TextBody = body;

                message.Body = bodyBuilder.ToMessageBody();

                using var client = new SmtpClient();
                
                // OWASP A02: Use TLS
                var secureSocketOption = _settings.UseSsl 
                    ? SecureSocketOptions.StartTls 
                    : SecureSocketOptions.None;

                await client.ConnectAsync(_settings.SmtpHost, _settings.SmtpPort, secureSocketOption);
                
                if (!string.IsNullOrEmpty(_settings.SmtpUsername))
                {
                    await client.AuthenticateAsync(_settings.SmtpUsername, _settings.SmtpPassword);
                }

                await client.SendAsync(message);
                await client.DisconnectAsync(true);

                _logger.LogInformation("Email sent successfully to {ToEmail}", toEmail);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email to {ToEmail}", toEmail);
                return false;
            }
        }

        public async Task<bool> SendVerificationCodeEmailAsync(string toEmail, string code, string purpose)
        {
            var isPasswordReset = purpose == "PasswordReset";
            var subject = isPasswordReset
                ? "[BanTayVang] Mã xác nhận đặt lại mật khẩu"
                : "[BanTayVang] Mã xác nhận email đăng ký";

            var introText = isPasswordReset
                ? "Bạn vừa yêu cầu đặt lại mật khẩu. Vui lòng sử dụng mã xác nhận bên dưới:"
                : "Vui lòng sử dụng mã xác nhận bên dưới để xác thực địa chỉ email của bạn:";

            var body = $@"
<html>
<body style='font-family: Arial, sans-serif; line-height: 1.6; color: #333;'>
    <div style='max-width: 600px; margin: 0 auto; padding: 20px;'>
        <h2 style='color: #2c5aa0;'>Mã xác nhận</h2>
        <p>{introText}</p>
        <p style='text-align: center; margin: 30px 0;'>
            <span style='display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2c5aa0; background-color: #f0f4fa; padding: 15px 30px; border-radius: 8px;'>
                {code}
            </span>
        </p>
        <p style='color: #666; font-size: 14px;'>Mã có hiệu lực trong <strong>10 phút</strong>. Không chia sẻ mã này cho bất kỳ ai.</p>
        <p style='color: #666; font-size: 14px;'>Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.</p>
        <hr style='border: none; border-top: 1px solid #eee; margin: 20px 0;' />
        <p style='color: #999; font-size: 12px;'>Hệ thống kiểm tra năng lực - Bệnh viện Nhi Đồng 2</p>
    </div>
</body>
</html>";

            // Dev mode: log mã OTP ra console để dễ test mà không cần SMTP thật
            if (!_settings.EnableEmailSending)
            {
                _logger.LogInformation("OTP [DEV MODE - NOT SENT]: To={ToEmail}, Purpose={Purpose}, Code={Code}", toEmail, purpose, code);
                return true;
            }

            return await SendEmailAsync(toEmail, subject, body, isHtml: true);
        }
    }
}