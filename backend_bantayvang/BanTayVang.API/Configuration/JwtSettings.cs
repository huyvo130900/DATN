namespace BanTayVang.API.Configuration
{
    public class JwtSettings
    {
        public const string SectionName = "JwtSettings";

        public string SecretKey { get; set; } = string.Empty;

        public string Issuer { get; set; } = "BanTayVang.API";

        public string Audience { get; set; } = "BanTayVang.Client";

        public int AccessTokenExpirationMinutes { get; set; } = 60;

        public int RefreshTokenExpirationDays { get; set; } = 30;

        public int RememberMeExpirationDays { get; set; } = 90;

        public bool RequireHttps { get; set; } = true;

        public bool ValidateAudience { get; set; } = true;

        public bool ValidateIssuer { get; set; } = true;

        public bool ValidateLifetime { get; set; } = true;

        public int ClockSkewMinutes { get; set; } = 5;
    }
}