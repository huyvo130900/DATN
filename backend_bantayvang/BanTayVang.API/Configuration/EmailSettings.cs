namespace BanTayVang.API.Configuration
{
    public class EmailSettings
    {
        public const string SectionName = "EmailSettings";

        public string SmtpHost { get; set; } = string.Empty;
        public int SmtpPort { get; set; } = 587;
        public string SmtpUsername { get; set; } = string.Empty;
        public string SmtpPassword { get; set; } = string.Empty;
        public string FromEmail { get; set; } = string.Empty;
        public string FromName { get; set; } = "Hệ thống Kiểm tra nội bộ";
        public bool UseSsl { get; set; } = true;
        public bool EnableEmailSending { get; set; } = false;
    }
}