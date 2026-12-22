using BanTayVang.API.Models;

namespace BanTayVang.API.Repositories.Interfaces
{
    public interface IRefreshTokenRepository : IBaseRepository<RefreshToken>
    {
        Task<RefreshToken?> GetByTokenAsync(string token);

        Task<int> RevokeAllUserTokensAsync(int userId);

        Task<bool> RevokeTokenAsync(string token);
    }
}