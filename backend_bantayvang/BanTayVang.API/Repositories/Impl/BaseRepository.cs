using BanTayVang.API.DTOs.Common;
using BanTayVang.API.Models;
using BanTayVang.API.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace BanTayVang.API.Repositories.Impl
{
    public class BaseRepository<T> : IBaseRepository<T> where T : class
    {
        protected readonly BanTayVangDbContext _context;
        protected readonly DbSet<T> _dbSet;

        public BaseRepository(BanTayVangDbContext context)
        {
            _context = context;
            _dbSet = context.Set<T>();
        }

        public virtual async Task<T?> GetByIdAsync(int id)
        {
            return await _dbSet.FindAsync(id);
        }

        public virtual async Task<IEnumerable<T>> GetAllAsync()
        {
            return await _dbSet.ToListAsync();
        }

        public virtual async Task<PagedResultDto<T>> GetPagedAsync(int pageNumber, int pageSize)
        {
            var totalRecords = await _dbSet.CountAsync();
            var items = await _dbSet
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return new PagedResultDto<T>
            {
                Items = items,
                Pagination = new PaginationDto
                {
                    PageNumber = pageNumber,
                    PageSize = pageSize,
                    TotalRecords = totalRecords,
                    TotalPages = (int)Math.Ceiling((double)totalRecords / pageSize)
                }
            };
        }

        public virtual async Task<T> AddAsync(T entity)
        {
            await _dbSet.AddAsync(entity);
            await _context.SaveChangesAsync();
            return entity;
        }

        /// <summary>
        /// Chèn cả lô trong 1 lần SaveChanges. AddAsync ở trên commit ngay sau mỗi dòng, nên
        /// gọi nó trong vòng lặp sẽ tạo N round-trip + N transaction (đề 40 câu = 40 lần đi
        /// về DB khi bắt đầu thi, import 500 câu x 4 đáp án = 2000+ lần). Dùng hàm này thay thế.
        /// </summary>
        public virtual async Task<IReadOnlyList<T>> AddRangeAsync(IEnumerable<T> entities)
        {
            var list = entities as IList<T> ?? entities.ToList();
            if (list.Count == 0) return Array.Empty<T>();

            await _dbSet.AddRangeAsync(list);
            await _context.SaveChangesAsync();
            return list.ToList();
        }

        public virtual async Task<T> UpdateAsync(T entity)
        {
            _dbSet.Update(entity);
            await _context.SaveChangesAsync();
            return entity;
        }

        public virtual async Task<bool> DeleteAsync(int id)
        {
            var entity = await GetByIdAsync(id);
            if (entity == null)
                return false;

            _dbSet.Remove(entity);
            await _context.SaveChangesAsync();
            return true;
        }

        public virtual async Task<bool> ExistsAsync(int id)
        {
            var entity = await GetByIdAsync(id);
            return entity != null;
        }
    }
}