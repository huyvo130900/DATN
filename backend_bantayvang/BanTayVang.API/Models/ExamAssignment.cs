using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BanTayVang.API.Models
{
    public class ExamAssignment
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int ExamId { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

        public int? AssignedBy { get; set; }

        public DateTime? CustomStartTime { get; set; }

        public int? ExtraMinutes { get; set; }

        public bool IsActive { get; set; } = true;

        public string? Note { get; set; }

        [ForeignKey("ExamId")]
        public virtual ExamPaper? Exam { get; set; }

        [ForeignKey("UserId")]
        public virtual User? User { get; set; }
    }
}