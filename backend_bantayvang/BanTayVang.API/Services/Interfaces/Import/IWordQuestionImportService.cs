using BanTayVang.API.Models;
using Microsoft.AspNetCore.Http;

namespace BanTayVang.API.Services.Interfaces.Import
{
    public interface IWordQuestionImportService
    {
        Task<List<Question>> ParseAndValidateAsync(
            IFormFile file,
            int createdBy,
            string department,
            int questionCategoryId,
            List<string> errors);

        byte[] GenerateTemplateDocx();
    }
}
