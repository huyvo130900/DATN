using System.ComponentModel.DataAnnotations;

namespace BanTayVang.API.DTOs.ExamCampaign
{
    public class ExamCampaignDto
    {
        public int Id { get; set; }
        public string? CampaignCode { get; set; }
        public string? CampaignName { get; set; }
        public string? Description { get; set; }
        public List<int> DepartmentIds { get; set; } = new();
        public List<string> DepartmentNames { get; set; } = new();
        public string AccessMode { get; set; } = "Department";
        public bool IsPracticeMode { get; set; }
        public string? Status { get; set; }
        public DateTime? StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public string? OrganizedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public int TotalExamPapers { get; set; }
        public int TotalCandidates { get; set; }
        public List<string> ExamPaperCodes { get; set; } = new();
        public string? ExamPaperCode { get; set; }
        public int? MinPassQuestions { get; set; }
        public int? TotalQuestions { get; set; }
        public int? DurationMinutes { get; set; }
    }

    public class CreateExamCampaignDto
    {
        [Required(ErrorMessage = "Mã kỳ thi là bắt buộc")]
        [StringLength(50)]
        public string CampaignCode { get; set; } = string.Empty;

        [Required(ErrorMessage = "Tên kỳ thi là bắt buộc")]
        [StringLength(255)]
        public string CampaignName { get; set; } = string.Empty;

        public string? Description { get; set; }

        public List<int>? DepartmentIds { get; set; }

        [RegularExpression("^(Department|AssignedList)$", ErrorMessage = "AccessMode không hợp lệ")]
        public string AccessMode { get; set; } = "Department";

        public bool IsPracticeMode { get; set; } = false;

        [Required(ErrorMessage = "Thời gian bắt đầu là bắt buộc")]
        public DateTime? StartTime { get; set; }

        [Required(ErrorMessage = "Thời gian kết thúc là bắt buộc")]
        public DateTime? EndTime { get; set; }

        public string? OrganizedBy { get; set; }

        [Range(0, 200, ErrorMessage = "Số câu đúng tối thiểu phải từ 0 đến 200")]
        public int? MinPassQuestions { get; set; }

        [Range(1, 200, ErrorMessage = "Tổng số câu hỏi phải từ 1 đến 200")]
        public int? TotalQuestions { get; set; }

        [Range(1, 1440, ErrorMessage = "Thời gian làm bài phải từ 1 đến 1440 phút")]
        public int? DurationMinutes { get; set; }
    }

    public class UpdateExamCampaignDto : CreateExamCampaignDto
    {
        public string Status { get; set; } = "DangChuanBi";
    }

    public class ExamCampaignEligibilityDto
    {
        public int UserId { get; set; }
        public string? FullName { get; set; }
        public string? EmployeeCode { get; set; }
        public string? Department { get; set; }
        public bool HasSubmitted { get; set; }
        public string? SubmissionStatus { get; set; }
        public double? TotalScore { get; set; }
        public DateTime? SubmitTime { get; set; }
    }

    public class AssignFromExcelResultDto
    {
        public int TotalRows { get; set; }
        public int MatchedUserCount { get; set; }
        public List<string> NotFoundCodes { get; set; } = new();
    }
}
