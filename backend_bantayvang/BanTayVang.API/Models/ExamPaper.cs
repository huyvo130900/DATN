using System;
using System.Collections.Generic;

namespace BanTayVang.API.Models;

public partial class ExamPaper
{
    public int Id { get; set; }

    public string? ExamPaperCode { get; set; }

    public string? ExamPaperName { get; set; }

    public int? DurationMinutes { get; set; }

    public double? TotalScore { get; set; }

    public DateTime? StartTime { get; set; }

    public string? LinkTruyCap { get; set; }

    public string? Status { get; set; }

    public int? CreatedBy { get; set; }

    public DateTime? CreatedAt { get; set; }

    public string? ChecksumData { get; set; }
    public string? Department { get; set; }
    public int? UpdatedBy { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public bool IsResultPublished { get; set; } = false;

    public int? NguoiCongBo { get; set; }

    public DateTime? PublishedAt { get; set; }

    public int? ExamCampaignId { get; set; }
    public virtual ExamCampaign? ExamCampaign { get; set; }

    public int? MinPassQuestions { get; set; }

    public virtual ICollection<ExamSubmission> ExamSubmissions { get; set; } = new List<ExamSubmission>();

    public virtual ICollection<ExamPaperQuestion> ExamPaperQuestions { get; set; } = new List<ExamPaperQuestion>();
}
