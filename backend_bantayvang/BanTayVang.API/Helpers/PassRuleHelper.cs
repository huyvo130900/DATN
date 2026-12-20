namespace BanTayVang.API.Helpers
{
    /// <summary>
    /// Quy tắc "Đạt/Không đạt" dùng chung cho mọi nơi tính Pass trong ứng dụng (trước đây copy-paste
    /// độc lập ở GradingService.cs x3, ExamService.cs, ExamAssignmentService.cs - dễ lệch nhau khi
    /// sửa 1 chỗ mà quên chỗ khác, đúng kiểu lỗi "Đạt ở trang này, Không đạt ở trang kia" đã gặp).
    /// Ưu tiên ngưỡng của ExamCampaign; nếu kỳ thi không cấu hình mới dùng ngưỡng của ExamPaper.
    ///
    /// BUG FIX: khi CẢ HAI ngưỡng đều NULL, hàm này trả về true ("không có ngưỡng nào để so sánh
    /// thì coi là Đạt"), nên một bài 0/20 câu đúng vẫn in ra "Đạt" ở bảng chấm điểm (grading) và ở
    /// cả hai bản xuất Excel. Trang kết quả của học viên và dashboard theo kỳ thi thì không bị -
    /// hai nơi đó tự kiểm minPassQuestions != null trước khi hiện gì, đúng cách.
    /// Đáng chú ý: đợt sửa trước đã bỏ `?? 0` vì nó "sụp thành CorrectAnswers >= 0,
    /// luôn đúng" (xem comment ở ExamService.GetMyResultsAsync), nhưng nhánh cả-hai-NULL vẫn cho
    /// ra đúng kết quả đó. Mà cả 33/33 ExamPaper trong DB đều để NULL, nên nhánh này không phải
    /// ca biên - nó là ca thường, chỉ cần một kỳ thi quên điền ngưỡng là cả phòng "Đạt".
    ///
    /// Nay trả về null = "chưa xác định". MỌI nơi hiển thị phải hiện "chưa xác định" chứ không
    /// được ép về Đạt/Không đạt, và mọi nơi ĐẾM phải loại các bài null ra khỏi cả hai phía.
    /// </summary>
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
