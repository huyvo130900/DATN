using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BanTayVang.API.DTOs.ExamCampaign
{
    public class ExamGenerationConfigDto
    {
        [Required]
        [Range(1, 100, ErrorMessage = "Số lượng đề cần tạo từ 1 đến 100")]
        public int NumberOfExams { get; set; } = 1;

        [Required]
        [Range(1, 200, ErrorMessage = "Số câu hỏi mỗi đề từ 1 đến 200")]
        public int TotalQuestions { get; set; }

        [Required]
        public int MultipleChoiceQuestions { get; set; }

        [Required]
        public int EssayQuestions { get; set; }

        [Required]
        public int EasyQuestions { get; set; }

        [Required]
        public int MediumQuestions { get; set; }

        [Required]
        public int HardQuestions { get; set; }

        public string? Department { get; set; }

        public List<string>? DepartmentNames { get; set; }
    }

    public class ExamCheckResultDto
    {
        public bool CanGenerate { get; set; } = true;
        public List<string> Warnings { get; set; } = new();
    }
}
