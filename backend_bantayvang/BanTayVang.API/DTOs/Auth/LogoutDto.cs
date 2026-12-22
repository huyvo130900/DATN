namespace BanTayVang.API.DTOs.Auth
{
    public class LogoutDto
    {
        public string? RefreshToken { get; set; }

        public bool LogoutFromAllDevices { get; set; } = false;
    }
}