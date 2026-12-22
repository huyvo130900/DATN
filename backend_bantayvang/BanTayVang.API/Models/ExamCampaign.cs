using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BanTayVang.API.Models
{
    public class ExamCampaign
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [StringLength(50)]
        public string CampaignCode { get; set; } = string.Empty;

        [Required]
        [StringLength(255)]
        public string CampaignName { get; set; } = string.Empty;

        [StringLength(1000)]
        public string? Description { get; set; }

        [Obsolete("Use ExamCampaignDepartments instead - a campaign can now be scoped to 1-n departments.")]
        public int? DepartmentId { get; set; }

        [ForeignKey("DepartmentId")]
        public virtual Department? Department { get; set; }

        public virtual ICollection<ExamCampaignDepartment> ExamCampaignDepartments { get; set; } = new List<ExamCampaignDepartment>();

        [StringLength(20)]
        public string AccessMode { get; set; } = "Department";

        [StringLength(50)]
        public string Status { get; set; } = "DangChuanBi";

        public DateTime? StartTime { get; set; }
        public DateTime? EndTime { get; set; }

        public int? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow.AddHours(7);
        public DateTime? UpdatedAt { get; set; }

        [StringLength(100)]
        public string? OrganizedBy { get; set; }

        public int? MinPassQuestions { get; set; }

        public int? TotalQuestions { get; set; }

        public int? DurationMinutes { get; set; }

        public bool IsPracticeMode { get; set; } = false;
    }
}
