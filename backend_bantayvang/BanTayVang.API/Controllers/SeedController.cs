using BanTayVang.API.Models;
using BanTayVang.API.Repositories.Interfaces;
using BanTayVang.API.Services.Interfaces.Auth;
using Microsoft.AspNetCore.Mvc;

namespace BanTayVang.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Microsoft.AspNetCore.Authorization.Authorize(Policy = "AdminOnly")]
    public class SeedController : ControllerBase
    {
        private readonly IUserRepository _userRepository;
        private readonly IPasswordService _passwordService;
        private readonly ILogger<SeedController> _logger;
        private readonly IWebHostEnvironment _env;

        public SeedController(
            IUserRepository userRepository,
            IPasswordService passwordService,
            ILogger<SeedController> logger,
            IWebHostEnvironment env)
        {
            _userRepository = userRepository;
            _passwordService = passwordService;
            _logger = logger;
            _env = env;
        }

        [HttpPost("reset-admin-password")]
        public async Task<IActionResult> ResetAdminPassword()
        {
            if (!_env.IsDevelopment())
            {
                return BadRequest(new { success = false, message = "This endpoint is only available in Development environment" });
            }

            try
            {
                var admin = await _userRepository.GetByUsernameOrEmailAsync("admin");
                if (admin == null)
                {
                    return NotFound(new { success = false, message = "Admin user not found" });
                }

                var newHash = _passwordService.HashPassword("admin123");
                
                admin.Password = newHash;
                admin.Status = true;
                admin.RoleId = 1;
                if (string.IsNullOrEmpty(admin.FullName))
                    admin.FullName = "Quản trị viên hệ thống";

                await _userRepository.UpdateAsync(admin);

                _logger.LogInformation("Admin password reset successfully");

                return Ok(new 
                { 
                    success = true, 
                    message = "Admin password reset successfully",
                    credentials = new
                    {
                        username = "admin",
                        password = "admin123"
                    },
                    hashGenerated = newHash
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error resetting admin password");
                return StatusCode(500, new { success = false, message = "Error resetting admin password", error = ex.Message });
            }
        }

        [HttpGet("generate-hash/{password}")]
        public IActionResult GenerateHash(string password)
        {
            if (!_env.IsDevelopment())
            {
                return BadRequest(new { success = false, message = "This endpoint is only available in Development environment" });
            }

            var hash = _passwordService.HashPassword(password);
            return Ok(new { success = true, hash = hash });
        }
    }
}