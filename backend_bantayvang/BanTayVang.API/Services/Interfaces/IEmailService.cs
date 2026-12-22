namespace BanTayVang.API.Services.Interfaces
{
    public interface IEmailService
    {
        Task<bool> SendEmailAsync(string toEmail, string subject, string body, bool isHtml = true);

        Task<bool> SendVerificationCodeEmailAsync(string toEmail, string code, string purpose);
    }
}