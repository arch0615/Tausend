CREATE PROCEDURE [dbo].[GetNotificationMute]
	@DeviceToken NVARCHAR(500),
	@Identifier NVARCHAR(20)
AS BEGIN
	SELECT ISNULL((
		SELECT TOP 1 MuteMask FROM MutedPanelNotifications
		WHERE DeviceToken = @DeviceToken AND Identifier = @Identifier
	), 0)
END
