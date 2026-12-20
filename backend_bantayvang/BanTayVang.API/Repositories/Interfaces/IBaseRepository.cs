using BanTayVang.API.DTOs.Common;

namespace BanTayVang.API.Repositories.Interfaces
{
    public interface IBaseRepository<T> where T : class
    {
        Task<T?> GetByIdAsync(int id);
        Task<IEnumerable<T>> GetAllAsync();
        Task<PagedResultDto<T>> GetPagedAsync(int pageNumber, int pageSize);
        Task<T> AddAsync(T entity);

        /// <summary>
        /// Chèn nhiều entity trong MỘT lần SaveChanges (1 round-trip thay vì N).
        /// Dùng thay cho việc gọi AddAsync trong vòng lặp - AddAsync commit ngay mỗi dòng,
        /// nên chèn N dòng tạo N transaction riêng (xem BaseRepository.AddAsync).
        /// </summary>
        Task<IReadOnlyList<T>> AddRangeAsync(IEnumerable<T> entities);
        Task<T> UpdateAsync(T entity);
        Task<bool> DeleteAsync(int id);
        Task<bool> ExistsAsync(int id);
    }
}