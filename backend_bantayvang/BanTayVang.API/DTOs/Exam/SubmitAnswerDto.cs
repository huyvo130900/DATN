using System.ComponentModel.DataAnnotations;

namespace BanTayVang.API.DTOs.Exam
{
    public class SubmitAnswerDto
    {
        [Required]
        public int ExamSubmissionId { get; set; }
        
        [Required]
        public int QuestionId { get; set; }
        
        public int? SelectedOptionId { get; set; }
        public string? EssayAnswer { get; set; }
        public string? EssayImageUrl { get; set; }
        public bool IsSaved { get; set; } = true;
    }
}