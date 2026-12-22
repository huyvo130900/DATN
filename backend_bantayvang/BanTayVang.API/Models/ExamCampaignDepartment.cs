using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BanTayVang.API.Models
{
    public class ExamCampaignDepartment
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int ExamCampaignId { get; set; }

        [Required]
        public int DepartmentId { get; set; }

        [ForeignKey("ExamCampaignId")]
        public virtual ExamCampaign? ExamCampaign { get; set; }

        [ForeignKey("DepartmentId")]
        public virtual Department? Department { get; set; }
    }
}
