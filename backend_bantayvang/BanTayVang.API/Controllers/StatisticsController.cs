using BanTayVang.API.DTOs.Common;
using BanTayVang.API.DTOs.Statistics;
using BanTayVang.API.Helpers;
using BanTayVang.API.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BanTayVang.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class StatisticsController : ControllerBase
    {
        private readonly IStatisticsService _statisticsService;
        private readonly BanTayVang.API.Models.BanTayVangDbContext _context;

        public StatisticsController(IStatisticsService statisticsService, BanTayVang.API.Models.BanTayVangDbContext context)
        {
            _statisticsService = statisticsService;
            _context = context;
        }

        [HttpGet("dashboard")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<ActionResult<BaseResponseDto<DashboardDto>>> GetDashboard()
        {
            string? departmentFilter = null;
            if (DepartmentAuthHelper.IsDeptManager(User))
            {
                departmentFilter = DepartmentAuthHelper.GetDepartmentClaim(User);
                if (string.IsNullOrEmpty(departmentFilter)) return Forbid();
            }

            var result = await _statisticsService.GetDashboardAsync(departmentFilter);
            return Ok(result);
        }

        [HttpGet("exam-campaign/{examCampaignId}")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<ActionResult<BaseResponseDto<ExamStatisticsDto>>> GetExamStatistics(int examCampaignId)
        {
            if (DepartmentAuthHelper.IsDeptManager(User))
            {
                var myDepartmentId = DepartmentAuthHelper.GetDeptManagerDepartmentId(User);
                var campaignExists = await _context.ExamCampaigns.AnyAsync(k => k.Id == examCampaignId);
                var isLinkedToMyDept = myDepartmentId != null && await _context.Set<BanTayVang.API.Models.ExamCampaignDepartment>()
                    .AnyAsync(kd => kd.ExamCampaignId == examCampaignId && kd.DepartmentId == myDepartmentId.Value);
                if (!campaignExists || myDepartmentId == null || !isLinkedToMyDept)
                {
                    return Forbid();
                }
            }
            var result = await _statisticsService.GetExamStatisticsAsync(examCampaignId);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpGet("user/{userId}/history")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<ActionResult<BaseResponseDto<List<UserExamHistoryDto>>>> GetUserHistory(int userId)
        {
            if (DepartmentAuthHelper.IsDeptManager(User))
            {
                var myDepartment = DepartmentAuthHelper.GetDepartmentClaim(User);
                var targetUser = await _context.Users.FindAsync(userId);
                if (targetUser == null || targetUser.Department != myDepartment)
                {
                    return Forbid();
                }
            }
            var result = await _statisticsService.GetUserExamHistoryAsync(userId);
            return Ok(result);
        }

        [HttpGet("my-history")]
        public async Task<ActionResult<BaseResponseDto<List<UserExamHistoryDto>>>> GetMyHistory()
        {
            var userId = HttpContext.Items["UserId"] as int?;
            if (userId == null) return Unauthorized(new BaseResponseDto { Success = false, Message = "Không xác định được người dùng" });
            var result = await _statisticsService.GetUserExamHistoryAsync(userId.Value, applyPublishGate: true);
            return Ok(result);
        }

        [HttpGet("top-performers")]
        [Authorize(Policy = "AdminOnly")]
        public async Task<ActionResult<BaseResponseDto<List<TopPerformerDto>>>> GetTopPerformers([FromQuery] int top = 10)
        {
            var result = await _statisticsService.GetTopPerformersAsync(top);
            return Ok(result);
        }
    }
}