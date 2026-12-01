-- Per-phone, per-panel push mute. A row never affects another phone or account that has the
-- same panel linked. MuteMask bits: 1 arm/disarm, 2 robbery, 4 assault, 8 every other type.
-- There is no unique index on (DeviceToken, Identifier): AccountDeviceTokens.DeviceToken is
-- NVARCHAR(500), and a unique index over a pair including it would exceed SQL Server's 900-byte
-- nonclustered index key limit. The procedures check existence themselves before inserting.
CREATE TABLE [dbo].[MutedPanelNotifications]
(
	[MutedPanelNotificationId] BIGINT NOT NULL PRIMARY KEY IDENTITY(1,1),
	DeviceToken NVARCHAR(500) NOT NULL,
	[Identifier] NVARCHAR(20) NOT NULL,
	MuteMask TINYINT NOT NULL CONSTRAINT DF_MutedPanelNotifications_MuteMask DEFAULT 15
)
