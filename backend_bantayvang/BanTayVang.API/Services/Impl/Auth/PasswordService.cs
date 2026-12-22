using BanTayVang.API.Services.Interfaces.Auth;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace BanTayVang.API.Services.Impl.Auth
{
    public class PasswordService : IPasswordService
    {
        private readonly ILogger<PasswordService> _logger;

        public PasswordService(ILogger<PasswordService> logger)
        {
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        public string HashPassword(string password)
        {
            if (string.IsNullOrEmpty(password))
                throw new ArgumentException("Password cannot be null or empty", nameof(password));

            try
            {
                return BCrypt.Net.BCrypt.HashPassword(password, workFactor: 12);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error hashing password");
                throw new InvalidOperationException("Failed to hash password", ex);
            }
        }

        public bool VerifyPassword(string password, string hashedPassword)
        {
            if (string.IsNullOrEmpty(password) || string.IsNullOrEmpty(hashedPassword))
                return false;

            try
            {
                return BCrypt.Net.BCrypt.Verify(password, hashedPassword.Trim());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error verifying password");
                return false;
            }
        }

        public PasswordValidationResult ValidatePasswordStrength(string password)
        {
            var result = new PasswordValidationResult();

            if (string.IsNullOrEmpty(password))
            {
                result.Errors.Add("Mật khẩu không được để trống");
                return result;
            }

            if (password.Length < 6)
            {
                result.Errors.Add("Mật khẩu phải có ít nhất 6 ký tự");
            }

            result.StrengthScore = password.Length >= 6 ? 100 : 0;
            result.IsValid = result.Errors.Count == 0;

            return result;
        }

        #region Private Helper Methods
        private static bool ContainsCommonPatterns(string password)
        {
            var commonPatterns = new[]
            {
                "123", "abc", "qwerty", "password", "admin", "user",
                "111", "000", "aaa", "zzz", "qwe", "asd", "zxc"
            };

            var lowerPassword = password.ToLowerInvariant();
            return commonPatterns.Any(pattern => lowerPassword.Contains(pattern));
        }

        #endregion
    }
}