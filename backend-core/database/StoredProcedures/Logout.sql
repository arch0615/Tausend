CREATE PROCEDURE [dbo].[Logout]
	@AccessToken NVARCHAR(100),
	@DeviceToken NVARCHAR(500)
AS BEGIN
	DECLARE @AccountId BIGINT, @RefTokenId BIGINT
	-- TRY_CAST: a malformed (non-GUID) token must not throw, just fail to match
	DECLARE @TokenGuid UNIQUEIDENTIFIER = TRY_CAST(@AccessToken AS UNIQUEIDENTIFIER)

	SELECT @AccountId = AccountId, @RefTokenId = RefreshTokenId
	FROM AccessTokens WHERE AccessToken = @TokenGuid

	IF ISNULL(@AccountId, 0) = 0 BEGIN
		RETURN;
	END

	DELETE FROM AccountDeviceTokens WHERE AccountId = @AccountId AND DeviceToken = @DeviceToken

	-- Revoke only this session's refresh token so other devices stay logged in.
	-- Pre-migration tokens (RefreshTokenId NULL) fall back to revoking all, which
	-- matches the old behavior for sessions that were already sharing tokens anyway.
	IF @RefTokenId IS NOT NULL
		UPDATE RefreshTokens SET RevokedDateTime = GETUTCDATE()
			WHERE RefreshTokenId = @RefTokenId AND RevokedDateTime IS NULL
	ELSE
		UPDATE RefreshTokens SET RevokedDateTime = GETUTCDATE()
			WHERE AccountId = @AccountId AND RevokedDateTime IS NULL

	DELETE FROM AccessTokens WHERE AccessToken = @TokenGuid
END