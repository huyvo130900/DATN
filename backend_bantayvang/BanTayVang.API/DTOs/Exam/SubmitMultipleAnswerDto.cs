namespace BanTayVang.API.DTOs.Exam
{
    public class SubmitMultipleAnswerDto
    {
        public int ExamSubmissionId { get; set; }
        public int QuestionId { get; set; }
        public List<int> SelectedOptionId { get; set; } = new();
        public string? EssayAnswer { get; set; }
        public string? EssayImageUrl { get; set; }
        public bool IsSaved { get; set; }
    }
}