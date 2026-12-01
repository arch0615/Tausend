namespace TausendBackend.Api.Responses
{
    public class NotificationMuteResponse : BaseResponse
    {
        public bool Muted { get; set; }
        public bool MuteArmDisarm { get; set; }
        public bool MuteRobbery { get; set; }
        public bool MuteAssault { get; set; }
        public bool MuteOther { get; set; }
    }
}
