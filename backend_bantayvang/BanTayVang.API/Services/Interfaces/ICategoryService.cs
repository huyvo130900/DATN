using BanTayVang.API.DTOs.Category;
using BanTayVang.API.DTOs.Common;

namespace BanTayVang.API.Services.Interfaces
{
    public interface ICategoryService
    {
        Task<BaseResponseDto<List<QuestionCategoryDto>>> GetAllQuestionTypesAsync();
        Task<BaseResponseDto<QuestionCategoryDto>> GetQuestionTypeByIdAsync(int id);
        Task<BaseResponseDto<QuestionCategoryDto>> CreateQuestionTypeAsync(CreateQuestionCategoryDto createDto);
        Task<BaseResponseDto<QuestionCategoryDto>> UpdateQuestionTypeAsync(int id, CreateQuestionCategoryDto updateDto);
        Task<BaseResponseDto> DeleteQuestionTypeAsync(int id);
    }
}
