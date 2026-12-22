using System;

namespace BanTayVang.API.Models
{
    public partial class EmailVerificationCode
    {
        public int Id { get; set; }

        public string Email { get; set; } = string.Empty;

        public string CodeHash { get; set; } = string.Empty;

        public string Purpose { get; set; } = string.Empty;

        public DateTime ExpiresAt { get; set; }

        public bool IsVerified { get; set; } = false;

        public DateTime? VerifiedAt { get; set; }

        public bool IsUsed { get; set; } = false;

        public int FailedAttempts { get; set; } = 0;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow.AddHours(7);

        public string? IpAddress { get; set; }
    }
}

