namespace BanTayVang.API.Configuration
{
    public class AiGradingSettings
    {
        public const string SectionName = "AiGrading";

        public string Provider { get; set; } = "Gemini";

        public string ApiKey { get; set; } = "";

        public string Model { get; set; } = "gemini-2.0-flash";

        public int MaxRetries { get; set; } = 3;

        public int TimeoutSeconds { get; set; } = 30;
    }
}
