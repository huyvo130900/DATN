using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;
using BanTayVang.API.DTOs.ExamRegistration;
using BanTayVang.API.Services.Interfaces;
using System;
using System.Security.Claims;
using System.Linq;
using BanTayVang.API.Configuration;
using BanTayVang.API.Models;
using Microsoft.EntityFrameworkCore;

namespace BanTayVang.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ExamRegistrationController : ControllerBase
    {
        private readonly IExamRegistrationService _examRegistrationService;
        private readonly BanTayVangDbContext _context;

        public ExamRegistrationController(
            IExamRegistrationService examRegistrationService,
            BanTayVangDbContext context)
        {
            _examRegistrationService = examRegistrationService;
            _context = context;
        }

        [HttpPost("public")]
        [AllowAnonymous]
        public async Task<IActionResult> Create([FromBody] CreateExamRegistrationDto dto)
        {
            try
            {
                await _examRegistrationService.CreateAsync(dto);
                return Ok(new { Message = "Đăng ký thành công. Vui lòng chờ xét duyệt.", Data = (object?)null });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }

        [HttpGet("pending")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<IActionResult> GetPending()
        {
            int? restrictToDeptId = GetManagedDepartmentId();
            var list = await _examRegistrationService.GetPendingRegistrationsAsync(restrictToDeptId);
            return Ok(list);
        }

        [HttpPost("{id}/approve")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<IActionResult> Approve(int id)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdString, out int userId)) return Unauthorized();

            var reg = await _context.ExamRegistrations.FindAsync(id);
            if (reg == null || reg.Status != "Pending")
                return NotFound(new { Message = "Không tìm thấy đơn đăng ký đang chờ duyệt." });

            var role = User.FindFirst(ClaimTypes.Role)?.Value;
            if (role == "DeptManager")
            {
                int? myDeptId = GetManagedDepartmentId();
                if (myDeptId == null || reg.DepartmentId != myDeptId.Value)
                    return Forbid();
            }

            var success = await _examRegistrationService.ApproveAsync(id, userId);
            if (success)
                return Ok(new { Message = "Phê duyệt thành công. Tài khoản đã được tạo." });

            return BadRequest(new { Message = "Không thể phê duyệt đơn này." });
        }

        [HttpPost("{id}/reject")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<IActionResult> Reject(int id, [FromBody] RejectDto dto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdString, out int userId)) return Unauthorized();

            var reg = await _context.ExamRegistrations.FindAsync(id);
            if (reg == null || reg.Status != "Pending")
                return NotFound(new { Message = "Không tìm thấy đơn đăng ký đang chờ duyệt." });

            var role = User.FindFirst(ClaimTypes.Role)?.Value;
            if (role == "DeptManager")
            {
                int? myDeptId = GetManagedDepartmentId();
                if (myDeptId == null || reg.DepartmentId != myDeptId.Value)
                    return Forbid();
            }

            var success = await _examRegistrationService.RejectAsync(id, dto.Reason, userId);
            if (success)
                return Ok(new { Message = "Đã từ chối đơn đăng ký." });

            return BadRequest(new { Message = "Không thể từ chối đơn này." });
        }

        private int? GetManagedDepartmentId()
        {
            var role = User.FindFirst(ClaimTypes.Role)?.Value;
            if (role != "DeptManager") return null;

            var claim = User.FindFirst("managed_department_id")?.Value;
            return int.TryParse(claim, out int deptId) ? deptId : null;
        }
    }

    public class RejectDto
    {
        public string? Reason { get; set; }
    }
}
