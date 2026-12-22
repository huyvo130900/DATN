using System.ComponentModel.DataAnnotations;

namespace BanTayVang.API.DTOs.AntiCheat
{
    public class CheatingWarningDto
    {
        [Required]
        public int ExamSubmissionId { get; set; }
        
        [Required]
        public string WarningType { get; set; } = string.Empty;
        
        public string? Description { get; set; }
        public DateTime ActionTime { get; set; } = DateTime.UtcNow.AddHours(7);
    }
}
