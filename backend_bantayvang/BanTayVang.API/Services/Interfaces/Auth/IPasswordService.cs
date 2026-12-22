namespace BanTayVang.API.Services.Interfaces.Auth
{
    public interface IPasswordService
    {
        string HashPassword(string password);

        bool VerifyPassword(string password, string hashedPassword);

        PasswordValidationResult ValidatePasswordStrength(string password);
    }

    public class PasswordValidationResult
    {
        public bool IsValid { get; set; }
        public List<string> Errors { get; set; } = new();
        public int StrengthScore { get; set; }
    }
}