using BanTayVang.API.Models;

namespace BanTayVang.API.Repositories.Interfaces
{
    /// <summary>
    /// Repository interface for user session operations
    /// OWASP A09: Security Logging and Monitoring
    /// </summary>
    public interface IUserSessionRepository : IBaseRepository<UserSession>
    {
        /// <summary>
        /// End all sessions for a user
        /// </summary>
        /// <param name="userId">User ID</param>
        /// <param name="endReason">Reason for ending sessions</param>
        /// <returns>Number of sessions ended</returns>
        Task<int> EndAllUserSessionsAsync(int userId, string endReason);
    }
}