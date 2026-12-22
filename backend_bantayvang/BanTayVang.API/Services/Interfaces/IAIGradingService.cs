namespace BanTayVang.API.Services.Interfaces
{
    public interface IAIGradingService
    {
        Task<(double Score, string Comment)> GradeEssayAsync(
            string questionContent,
            string? suggestedAnswer,
            string? essayAnswer,
            string? essayImageUrl,
            CancellationToken ct = default);
    }
}
