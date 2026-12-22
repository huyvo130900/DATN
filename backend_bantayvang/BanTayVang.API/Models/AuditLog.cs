using System;
using System.ComponentModel.DataAnnotations.Schema;

namespace BanTayVang.API.Models;

public partial class AuditLog
{
    public int Id { get; set; }

    public int? UserId { get; set; }

    public string? Username { get; set; }

    public int? ExamSubmissionId { get; set; }

    public string? HttpMethod { get; set; }

    public string? ApiPath { get; set; }

    public string? ActionType { get; set; }

    public string? Detail { get; set; }

    public DateTime? ActionTime { get; set; }

    public string? IpAddress { get; set; }

    public string? UserAgent { get; set; }

    public int? HttpStatusCode { get; set; }

    public string? Department { get; set; }

    public virtual ExamSubmission? ExamSubmission { get; set; }
    public virtual User? User { get; set; }
}
