namespace TausendBackend.Api.Requests
{
    public class SetNotificationMuteRequest
    {
        public string AccessToken { get; set; } = "";
        public string Identifier { get; set; } = "";
        public string DeviceToken { get; set; } = "";
        public bool Muted { get; set; }
        /// <summary>ArmDisarm, Robbery, Assault, or Other. Empty keeps the original
        /// mute-everything behaviour.</summary>
        public string Category { get; set; } = "";
    }
}
