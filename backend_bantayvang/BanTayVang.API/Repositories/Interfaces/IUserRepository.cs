using BanTayVang.API.Models;

namespace BanTayVang.API.Repositories.Interfaces
{
    public interface IUserRepository : IBaseRepository<User>
    {
        Task<User?> GetByUsernameOrEmailAsync(string usernameOrEmail);

        Task<List<User>> GetByRoleAsync(int roleId);
    }
}