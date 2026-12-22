using BanTayVang.API.Models;
using BanTayVang.API.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace BanTayVang.API.Repositories.Impl
{
    /// <summary>
    /// User session repository implementation
    /// OWASP A09: Security Logging and Monitoring
    /// </summary>
    public class UserSessionRepository : BaseRepository<UserSession>, IUserSessionRepository
    {
        public UserSessionRepository(BanTayVangDbContext context) : base(context)
        {
        }

        public async Task<int> EndAllUserSessionsAsync(int userId, string endReason)
        {
            var sessions = await _dbSet
                .Where(s => s.UserId == userId && s.IsActive)
                .ToListAsync();

            foreach (var session in sessions)
            {
                session.IsActive = false;
                session.EndReason = endReason;
                session.LastActivityAt = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();
            return sessions.Count;
        }
    }
}