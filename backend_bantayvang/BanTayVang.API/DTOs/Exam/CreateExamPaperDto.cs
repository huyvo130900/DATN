using System.ComponentModel.DataAnnotations;

namespace BanTayVang.API.DTOs.Exam
{
    public class CreateExamPaperDto
    {
        [Required]
        [StringLength(50)]
        public string ExamPaperCode { get; set; } = string.Empty;

        [StringLength(255)]
        public string? ExamPaperName { get; set; }

        [Range(1, 1008000)]
        public int? DurationMinutes { get; set; }

        public DateTime? StartTime { get; set; }
        public string? Status { get; set; } = "Active";

        public string? Department { get; set; }

        public int? RandomQuestionCount { get; set; }

        public List<int> QuestionIds { get; set; } = new();

        public int? ExamCampaignId { get; set; }

        public int? MinPassQuestions { get; set; }
    }
}
