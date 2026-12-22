using BanTayVang.API.DTOs.Common;
using BanTayVang.API.DTOs.Exam;
using BanTayVang.API.Helpers;
using BanTayVang.API.Models;
using BanTayVang.API.Services.Interfaces;
using BanTayVang.API.Attributes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BanTayVang.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [RequireAuth]
    public class ExamAssignmentController : ControllerBase
    {
        private readonly IExamAssignmentService _assignmentService;
        private readonly BanTayVangDbContext _context;

        public ExamAssignmentController(IExamAssignmentService assignmentService, BanTayVangDbContext context)
        {
            _assignmentService = assignmentService;
            _context = context;
        }

        [HttpGet("exam/{examId}")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<ActionResult<BaseResponseDto<List<ExamAssignmentDto>>>> GetByExam(int examId)
        {
            if (DepartmentAuthHelper.IsDeptManager(User))
            {
                var myDepartment = DepartmentAuthHelper.GetDepartmentClaim(User);
                var exam = await _context.ExamPapers.FindAsync(examId);
                if (exam == null || exam.Department != myDepartment)
                {
                    return Forbid();
                }
            }

            var result = await _assignmentService.GetAssignmentsByExamAsync(examId);
            return Ok(result);
        }

        [HttpGet("user/{userId}")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<ActionResult<BaseResponseDto<List<ExamAssignmentDto>>>> GetByUser(int userId)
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

            var result = await _assignmentService.GetAssignmentsByUserAsync(userId);
            return Ok(result);
        }

        [HttpGet("my-exams")]
        public async Task<ActionResult<BaseResponseDto<List<ExamAssignmentDto>>>> GetMyExams()
        {
            var userId = HttpContext.Items["UserId"] as int?;
            if (userId == null) return Unauthorized(new BaseResponseDto { Success = false, Message = "Không xác định được người dùng" });
            var result = await _assignmentService.GetAssignmentsByUserAsync(userId.Value);
            return Ok(result);
        }

        [HttpPost("assign")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<ActionResult<BaseResponseDto<int>>> AssignUsers([FromBody] CreateExamAssignmentDto dto)
        {
            if (DepartmentAuthHelper.IsDeptManager(User))
            {
                var myDepartment = DepartmentAuthHelper.GetDepartmentClaim(User);
                if (string.IsNullOrEmpty(myDepartment))
                {
                    return Forbid();
                }

                var exam = await _context.ExamPapers.FindAsync(dto.ExamId);
                if (exam == null || exam.Department != myDepartment)
                {
                    return Forbid();
                }

                if (dto.UserIds != null && dto.UserIds.Any())
                {
                    var usersCount = await _context.Users
                        .CountAsync(u => dto.UserIds.Contains(u.Id) && u.Department == myDepartment);
                    if (usersCount != dto.UserIds.Count)
                    {
                        return BadRequest(BaseResponseDto<int>.FailureResult("Chỉ được phép phân công thí sinh thuộc khoa của mình."));
                    }
                }
            }

            var result = await _assignmentService.AssignUsersToExamAsync(dto);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("{assignmentId}")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<ActionResult<BaseResponseDto>> Remove(int assignmentId)
        {
            if (DepartmentAuthHelper.IsDeptManager(User))
            {
                var myDepartment = DepartmentAuthHelper.GetDepartmentClaim(User);
                var assignment = await _context.ExamAssignments
                    .Include(a => a.Exam)
                    .FirstOrDefaultAsync(a => a.Id == assignmentId);
                if (assignment == null || assignment.Exam?.Department != myDepartment)
                {
                    return Forbid();
                }
            }

            var result = await _assignmentService.RemoveAssignmentAsync(assignmentId);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("check/{examId}/{userId}")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<ActionResult<BaseResponseDto<bool>>> CheckAssignment(int examId, int userId)
        {
            if (DepartmentAuthHelper.IsDeptManager(User))
            {
                var myDepartment = DepartmentAuthHelper.GetDepartmentClaim(User);
                var exam = await _context.ExamPapers.FindAsync(examId);
                if (exam == null || exam.Department != myDepartment)
                {
                    return Forbid();
                }
            }

            var result = await _assignmentService.IsUserAssignedAsync(examId, userId);
            return Ok(result);
        }

        [HttpPost("extend-time")]
        [Authorize(Policy = "ManagementOnly")]
        public async Task<ActionResult<BaseResponseDto>> ExtendTime([FromBody] ExtendExamTimeDto dto)
        {
            if (DepartmentAuthHelper.IsDeptManager(User))
            {
                var myDepartment = DepartmentAuthHelper.GetDepartmentClaim(User);
                var examSubmission = await _context.ExamSubmissions
                    .Include(b => b.User)
                    .FirstOrDefaultAsync(b => b.Id == dto.ExamSubmissionId);
                if (examSubmission == null || examSubmission.User?.Department != myDepartment)
                {
                    return Forbid();
                }
            }

            var result = await _assignmentService.ExtendExamTimeAsync(dto);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }
}