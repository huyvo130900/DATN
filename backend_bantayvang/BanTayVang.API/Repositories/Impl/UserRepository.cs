using BanTayVang.API.Models;
using BanTayVang.API.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace BanTayVang.API.Repositories.Impl
{
    /// <summary>
    /// User account repository implementation
    /// OWASP A01: Broken Access Control prevention
    /// </summary>
    public class UserRepository : BaseRepository<User>, IUserRepository
    {
        public UserRepository(BanTayVangDbContext context) : base(context)
        {
        }

        public async Task<User?> GetByUsernameOrEmailAsync(string usernameOrEmail)
        {
            if (string.IsNullOrEmpty(usernameOrEmail))
                return null;

            return await _dbSet
                .Include(u => u.ManagedDepartment)
                .FirstOrDefaultAsync(u => u.Username == usernameOrEmail || u.EmployeeCode == usernameOrEmail || u.Email == usernameOrEmail);
        }

        public async Task<List<User>> GetByRoleAsync(int roleId)
        {
            return await _dbSet
                .Where(u => u.RoleId == roleId && u.Status == true)
                .OrderBy(u => u.FullName)
                .ToListAsync();
        }

        /// <summary>Override to include ManagedDepartment navigation for DeptManager display</summary>
        public override async Task<IEnumerable<User>> GetAllAsync()
        {
            return await _dbSet
                .Include(u => u.ManagedDepartment)
                .ToListAsync();
        }

        /// <summary>Override GetByIdAsync to include ManagedDepartment so DeptManagerDeptName is available in AuthService</summary>
        public override async Task<User?> GetByIdAsync(int id)
        {
            return await _dbSet
                .Include(u => u.ManagedDepartment)
                .FirstOrDefaultAsync(u => u.Id == id);
        }
    }
}