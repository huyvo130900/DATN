using BanTayVang.API.DTOs.Auth;
using BanTayVang.API.DTOs.Common;

namespace BanTayVang.API.Services.Interfaces.Auth
{
    public interface IAuthService
    {
        Task<BaseResponseDto<AuthResponseDto>> LoginAsync(LoginDto loginDto, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<AuthResponseDto>> RegisterAsync(RegisterDto registerDto, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<AuthResponseDto>> RefreshTokenAsync(RefreshTokenDto refreshTokenDto, CancellationToken cancellationToken = default);

        Task<BaseResponseDto> LogoutAsync(LogoutDto logoutDto, int userId, CancellationToken cancellationToken = default);

        Task<BaseResponseDto> ChangePasswordAsync(ChangePasswordDto changePasswordDto, int userId, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<UserInfoDto>> ValidateTokenAsync(string token, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<UserInfoDto>> GetCurrentUserAsync(int userId, CancellationToken cancellationToken = default);

        Task<BaseResponseDto> RevokeAllUserSessionsAsync(int userId, CancellationToken cancellationToken = default);

        Task<BaseResponseDto> RequestPasswordResetAsync(string email, CancellationToken cancellationToken = default);

        Task<BaseResponseDto> ResetPasswordAsync(string token, string newPassword, CancellationToken cancellationToken = default);

        Task<BaseResponseDto<string>> VerifyPasswordResetCodeAsync(string email, string code, CancellationToken cancellationToken = default);
    }
}