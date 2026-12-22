using System.Text.Json.Serialization;

namespace BanTayVang.API.DTOs.Grading
{
    public class ExamResultDetailDto
    {
        [JsonPropertyName("examSubmissionId")]
        public int ExamSubmissionId { get; set; }
        public int? UserId { get; set; }
        public string? Username { get; set; }
        public string? FullName { get; set; }
        public string? EmployeeCode { get; set; }
        public string? Department { get; set; }
        public int ExamId { get; set; }
        public int? ExamPaperId { get; set; }
        public string? ExamPaperCode { get; set; }
        public string? ExamPaperName { get; set; }
        public DateTime? StartTime { get; set; }
        public DateTime? SubmitTime { get; set; }
        public int? DurationMinutes { get; set; }
        public int? DurationSeconds { get; set; }
        public double? TotalScore { get; set; }
        public int? CorrectAnswers { get; set; }
        public int? TotalQuestions { get; set; }
        public string? Status { get; set; }
        public bool? Pass { get; set; }
        public int? MinPassQuestions { get; set; }
        public int? WarningCount { get; set; }
        public int QuestionsGraded { get; set; } = 0;
        public int AttemptCount { get; set; } = 1;
        public int CheatingCount { get; set; } = 0;
        public int RetakeCount { get; set; } = 0;
        public bool IsResultPublished { get; set; } = false;
        public string? DepartmentEvaluation { get; set; }
        public int TotalMultipleChoiceQuestions { get; set; } = 0;
        public int MultipleChoiceQuestionsGraded { get; set; } = 0;
        public int TotalEssayQuestions { get; set; } = 0;
        public int EssayQuestionsGraded { get; set; } = 0;
        public List<AnswerDetailDto> Answers { get; set; } = new();
    }

    public class AnswerDetailDto
    {
        public int QuestionId { get; set; }
        public string? QuestionContent { get; set; }
        public string? QuestionCategory { get; set; }
        public int? SelectedOptionId { get; set; }
        public string? AnswerContent { get; set; }
        public string? EssayAnswer { get; set; }
        public string? EssayImageUrl { get; set; }
        public string? SuggestedAnswer { get; set; }
        public string? TeacherComment { get; set; }
        public bool IsCorrect { get; set; }
        public double? ScoreObtained { get; set; }
        public int? CorrectOptionId { get; set; }
        public string? CorrectAnswerContent { get; set; }
        public int? SubmissionDetailId { get; set; }
        public double? AiScore { get; set; }
        public string? AiComment { get; set; }
        public string? AiGradingStatus { get; set; }
    }

    public class ManualGradingDto
    {
        public int SubmissionDetailId { get; set; }
        public double? Score { get; set; }
        public string? Comment { get; set; }
    }

    public class DanhGiaThiSinhDto
    {
        public int ExamSubmissionId { get; set; }
        public string Evaluation { get; set; } = string.Empty;
    }

    public class SelectedExportItemDto
    {
        public int ExamSubmissionId { get; set; }
        public int AttemptNumber { get; set; }
    }

    public class AiGradeBatchDto
    {
        public List<int> SubmissionDetailIds { get; set; } = new();

        public bool AutoFinalize { get; set; } = true;
    }
}
