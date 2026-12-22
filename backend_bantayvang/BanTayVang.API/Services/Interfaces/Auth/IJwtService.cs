using BanTayVang.API.Models;
using System.Security.Claims;

namespace BanTayVang.API.Services.Interfaces.Auth
{
    public interface IJwtService
    {
        string GenerateAccessToken(User user, bool rememberMe = false);

        string GenerateRefreshToken();

        ClaimsPrincipal? ValidateToken(string token);

        int? GetUserIdFromToken(string token);

        DateTime? GetTokenExpiration(string token);

        string GeneratePasswordResetToken(User user);
    }
}