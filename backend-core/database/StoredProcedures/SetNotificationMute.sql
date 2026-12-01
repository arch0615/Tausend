CREATE PROCEDURE [dbo].[SetNotificationMute]
	@DeviceToken NVARCHAR(500),
	@Identifier NVARCHAR(20),
	@Muted BIT,
	@Category INT = 0
AS BEGIN
	-- Category 0 is the original all-or-nothing toggle.
	IF @Category = 0 BEGIN
		IF @Muted = 1 BEGIN
			IF NOT EXISTS (SELECT 1 FROM MutedPanelNotifications WHERE DeviceToken = @DeviceToken AND Identifier = @Identifier)
				INSERT INTO MutedPanelNotifications(DeviceToken, Identifier, MuteMask) VALUES (@DeviceToken, @Identifier, 15)
			ELSE
				UPDATE MutedPanelNotifications SET MuteMask = 15 WHERE DeviceToken = @DeviceToken AND Identifier = @Identifier
		END ELSE BEGIN
			DELETE FROM MutedPanelNotifications WHERE DeviceToken = @DeviceToken AND Identifier = @Identifier
		END
		SELECT 1
		RETURN
	END
	IF NOT EXISTS (SELECT 1 FROM MutedPanelNotifications WHERE DeviceToken = @DeviceToken AND Identifier = @Identifier) BEGIN
		IF @Muted = 1
			INSERT INTO MutedPanelNotifications(DeviceToken, Identifier, MuteMask) VALUES (@DeviceToken, @Identifier, @Category)
	END ELSE BEGIN
		UPDATE MutedPanelNotifications
		SET MuteMask = CAST(CASE WHEN @Muted = 1 THEN MuteMask | @Category ELSE MuteMask & ~@Category END AS TINYINT)
		WHERE DeviceToken = @DeviceToken AND Identifier = @Identifier
		DELETE FROM MutedPanelNotifications
		WHERE DeviceToken = @DeviceToken AND Identifier = @Identifier AND MuteMask = 0
	END
	SELECT 1
END
