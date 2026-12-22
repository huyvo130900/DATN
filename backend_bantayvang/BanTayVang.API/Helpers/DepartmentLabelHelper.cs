using System.Collections.Generic;
using System.Linq;
using BanTayVang.API.Models;

namespace BanTayVang.API.Helpers
{
    public static class DepartmentLabelHelper
    {
        public static string? BuildDepartmentLabel(ExamCampaign examCampaign)
        {
            return BuildDepartmentLabel(examCampaign.ExamCampaignDepartments?.Select(kd => kd.Department?.DepartmentName));
        }

        public static string? BuildDepartmentLabel(IEnumerable<string?>? departmentNames)
        {
            var names = (departmentNames ?? Enumerable.Empty<string?>())
                .Where(n => !string.IsNullOrEmpty(n))
                .Select(n => n!)
                .ToList();
            return names.Count == 1 ? names[0] : null;
        }
    }
}
