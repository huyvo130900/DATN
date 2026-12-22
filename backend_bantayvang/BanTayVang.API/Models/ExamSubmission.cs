namespace BanTayVang.API.Models;

public partial class ExamSubmission
{
    public int Id { get; set; }
    public int? ExamPaperId { get; set; }
    public int? UserId { get; set; }
    public DateTime? StartTime { get; set; }
    public DateTime? SubmitTime { get; set; }
    public double? TotalScore { get; set; }
    public string? Status { get; set; }
    public int? CorrectAnswers { get; set; }
    public int? TotalQuestions { get; set; }
    public string? DepartmentEvaluation { get; set; }

    public bool IsIndividualResultPublished { get; set; } = false;

    public DateTime? IndividualPublishedAt { get; set; }

    public int? IndividualPublisherId { get; set; }

    public string? ExamPaperCode { get; set; }

    public int? ExamCampaignId { get; set; }
    public virtual ExamCampaign? ExamCampaign { get; set; }

    public int? WarningCount { get; set; }

    public virtual ExamPaper? ExamPaper { get; set; }
    public virtual User? User { get; set; }
    public virtual ICollection<SubmissionDetail> SubmissionDetails { get; set; } = new List<SubmissionDetail>();
    public virtual ICollection<CheatWarning> CheatWarnings { get; set; } = new List<CheatWarning>();
    public virtual ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();
}
