namespace BanTayVang.API.Models.Enums
{
    public enum UserRole
    {
        Admin = 1,

        [System.Obsolete("Teacher role is no longer used. Use DeptManager instead.")]
        Teacher = 2,

        Student = 3,

        [System.Obsolete("Supervisor role is no longer used. Use DeptManager instead.")]
        Supervisor = 4,

        DeptManager = 5,

        ThiSinhNgoai = 6
    }
}
