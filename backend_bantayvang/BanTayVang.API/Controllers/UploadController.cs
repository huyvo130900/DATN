using BanTayVang.API.DTOs.Common;
using BanTayVang.API.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BanTayVang.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class UploadController : ControllerBase
    {
        private readonly IFileUploadService _uploadService;

        public UploadController(IFileUploadService uploadService)
        {
            _uploadService = uploadService;
        }

        [HttpPost("image")]
        [Authorize(Policy = "ManagementOnly")]
        [RequestSizeLimit(10_485_760)]
        public async Task<ActionResult<BaseResponseDto<FileUploadResult>>> UploadImage(IFormFile file, [FromQuery] string folder = "questions")
        {
            if (file == null || file.Length == 0)
                return BadRequest(new BaseResponseDto<FileUploadResult> { Success = false, Message = "Không có file" });

            var result = await _uploadService.UploadImageAsync(file, folder);
            
            if (!result.Success)
                return BadRequest(new BaseResponseDto<FileUploadResult> { Success = false, Message = result.Message });

            return Ok(new BaseResponseDto<FileUploadResult>
            {
                Success = true,
                Message = result.Message ?? "Upload thành công",
                Data = result
            });
        }

        [HttpPost("essay-image")]
        [RequestSizeLimit(10_485_760)]
        public async Task<ActionResult<BaseResponseDto<FileUploadResult>>> UploadEssayImage(IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest(new BaseResponseDto<FileUploadResult> { Success = false, Message = "Không có file" });

            var allowedTypes = new[] { "image/jpeg", "image/png", "image/gif", "image/bmp", "image/webp" };
            if (!allowedTypes.Contains(file.ContentType.ToLowerInvariant()))
                return BadRequest(new BaseResponseDto<FileUploadResult> { Success = false, Message = "Chỉ chấp nhận file ảnh (JPG, PNG, GIF, BMP, WebP)" });

            var result = await _uploadService.UploadImageAsync(file, "essays");
            
            if (!result.Success)
                return BadRequest(new BaseResponseDto<FileUploadResult> { Success = false, Message = result.Message });

            return Ok(new BaseResponseDto<FileUploadResult>
            {
                Success = true,
                Message = result.Message ?? "Upload thành công",
                Data = result
            });
        }

        [HttpDelete]
        [Authorize(Policy = "AdminOnly")]
        public async Task<ActionResult<BaseResponseDto>> DeleteFile([FromQuery] string fileUrl)
        {
            if (string.IsNullOrEmpty(fileUrl))
                return BadRequest(new BaseResponseDto { Success = false, Message = "Thiếu fileUrl" });

            var deleted = await _uploadService.DeleteFileAsync(fileUrl);
            
            return Ok(new BaseResponseDto
            {
                Success = deleted,
                Message = deleted ? "Đã xóa file" : "Không tìm thấy file hoặc lỗi xóa"
            });
        }
    }
}