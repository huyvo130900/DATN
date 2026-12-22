using BanTayVang.API.Models;

namespace BanTayVang.API.Repositories.Interfaces
{
    public interface IUserSessionRepository : IBaseRepository<UserSession>
    {
        Task<int> EndAllUserSessionsAsync(int userId, string endReason);
    }
}