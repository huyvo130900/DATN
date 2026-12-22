namespace BanTayVang.API.Helpers
{
    /// <summary>
    /// Quy tắc "Đạt / Không đạt" dùng chung cho mọi nơi trong ứng dụng, để các màn hình
    /// không bao giờ cho ra kết luận khác nhau trên cùng một bài làm.
    ///
    /// Ngưỡng lấy theo thứ tự ưu tiên: ngưỡng của kỳ thi (ExamCampaign) trước, nếu kỳ thi
    /// không cấu hình thì mới dùng ngưỡng của đề thi (ExamPaper).
    ///
    /// Trả về null nghĩa là "chưa xác định" - khi cả hai ngưỡng đều chưa được điền. Nơi
    /// hiển thị phải ghi rõ "chưa xác định", không được ép về Đạt hay Không đạt; nơi thống
    /// kê phải loại các bài null ra khỏi cả hai phía để số liệu không bị lệch.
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
