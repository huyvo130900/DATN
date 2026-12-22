using BanTayVang.API.Models;

namespace BanTayVang.API.Helpers
{
    public static class EssayQuestionHelper
    {
        public static readonly string[] EssayCategoryNamesArray = new[]
        {
            "Tự luận",
            "TuLuan",
            "TL",
            "Tu luan",
            "tu_luan",
            "Essay"
        };

        private static readonly HashSet<string> EssayCategoryNames = new(EssayCategoryNamesArray, StringComparer.OrdinalIgnoreCase);

        public static bool IsEssay(Question? question)
        {
            if (question == null) return false;

            var categoryName = question.QuestionCategory?.CategoryName;
            if (categoryName != null && EssayCategoryNames.Contains(categoryName))
                return true;

            return question.QuestionOptions == null || question.QuestionOptions.Count == 0;
        }

        public static bool IsEssayCategory(string? categoryName)
            => categoryName != null && EssayCategoryNames.Contains(categoryName);
    }
}
