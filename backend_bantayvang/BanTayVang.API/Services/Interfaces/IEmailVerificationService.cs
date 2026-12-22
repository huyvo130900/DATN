namespace BanTayVang.API.Services.Interfaces
{
    public interface IEmailVerificationService
    {
        Task<(bool Success, string Message)> SendCodeAsync(string email, string purpose, string? ipAddress, CancellationToken cancellationToken = default);

        Task<(bool Success, string Message)> VerifyCodeAsync(string email, string code, string purpose, CancellationToken cancellationToken = default);

        Task<bool> ConsumeVerifiedCodeAsync(string email, string purpose, CancellationToken cancellationToken = default);
    }
}
