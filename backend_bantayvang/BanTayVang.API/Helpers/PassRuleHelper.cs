namespace BanTayVang.API.Helpers
{
    public static class PassRuleHelper
    {
        public static bool? ComputePass(int? correctAnswers, int? campaignMinPassQuestions, int? paperMinPassQuestions)
        {
            var minPassQuestions = campaignMinPassQuestions ?? paperMinPassQuestions;
            if (minPassQuestions == null) return null;
            return (correctAnswers ?? 0) >= minPassQuestions.Value;
        }
    }
}
