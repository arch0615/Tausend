namespace TausendBackend.Api.Enums
{
    /// <summary>Bits stored in MutedPanelNotifications.MuteMask. The mobile screen mutes one of
    /// these four groups at a time, and only for the phone that asked.</summary>
    public static class NotificationMuteCategory
    {
        public const int ArmDisarm = 1;
        public const int Robbery = 2;
        public const int Assault = 4;
        public const int Other = 8;
        public const int All = ArmDisarm | Robbery | Assault | Other;

        public static int For(NotificationTypes type) => type switch
        {
            NotificationTypes.UserArmDisarm
                or NotificationTypes.AutoArm
                or NotificationTypes.AutoArmCanceled
                or NotificationTypes.BellDisarm
                or NotificationTypes.FastArm
                or NotificationTypes.KeyArmDisarm
                or NotificationTypes.AutoArmFail
                or NotificationTypes.PartArm
                or NotificationTypes.MemoryDisarmed => ArmDisarm,
            NotificationTypes.Stole => Robbery,
            NotificationTypes.Assault
                or NotificationTypes.KeypadAssault
                or NotificationTypes.SilentPanic => Assault,
            _ => Other,
        };

        /// <summary>The category name the app sends. Empty means the original mute-everything
        /// call. An unrecognised name is 0 and the caller rejects it.</summary>
        public static int Parse(string? category) => category switch
        {
            null or "" => 0,
            "ArmDisarm" => ArmDisarm,
            "Robbery" => Robbery,
            "Assault" => Assault,
            "Other" => Other,
            _ => -1,
        };
    }
}
