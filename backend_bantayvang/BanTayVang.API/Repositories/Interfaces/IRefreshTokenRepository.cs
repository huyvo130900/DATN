using BanTayVang.API.Models;

namespace BanTayVang.API.Repositories.Interfaces
{
    /// <summary>
    /// Repository interface for refresh token operations
    /// Follows Interface Segregation Principle
    /// </summary>
    public interface IRefreshTokenRepository : IBaseRepository<RefreshToken>
    {
        /// <summary>
        /// Get refresh token by token value
        /// </summary>
        /// <param name="token">Token value</param>
        /// <returns>Refresh token if found</returns>
        Task<RefreshToken?> GetByTokenAsync(string token);

        /// <summary>
        /// Revoke all refresh tokens for a user
        /// </summary>
        /// <param name="userId">User ID</param>
        /// <returns>Number of tokens revoked</returns>
        Task<int> RevokeAllUserTokensAsync(int userId);

        /// <summary>
        /// Revoke refresh token by token value
        /// </summary>
        /// <param name="token">Token value</param>
        /// <returns>True if revoked successfully</returns>
        Task<bool> RevokeTokenAsync(string token);
    }
}