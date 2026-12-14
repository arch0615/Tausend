CREATE PROCEDURE [dbo].[RefreshAccessToken]
	@RefreshToken NVARCHAR(100)
AS BEGIN
	SET NOCOUNT ON
	DECLARE
		@AccountID BIGINT,
		@OldRefreshTokenId BIGINT,
		@NewRefreshTokenId BIGINT,
		@CurrentUTCDateTime DATETIME,
		@NewAccessToken UNIQUEIDENTIFIER,
		@NewRefreshToken UNIQUEIDENTIFIER,
		-- TRY_CAST: a malformed (non-GUID) token must not throw, just fail to match
		@TokenGuid UNIQUEIDENTIFIER = TRY_CAST(@RefreshToken AS UNIQUEIDENTIFIER)

	SELECT @CurrentUTCDateTime = GETUTCDATE()

	SELECT @AccountID = AccountID, @OldRefreshTokenId = RefreshTokenId FROM RefreshTokens
		WHERE RefreshToken = @TokenGuid
			AND RevokedDateTime IS NULL
			AND ExpirationDateTime > @CurrentUTCDateTime

	IF ISNULL(@AccountID, 0) < 1 BEGIN
		SELECT CAST(-1 AS BIGINT) AS AccountID, CAST(NULL AS CHAR(36)) AS AccessToken, CAST(NULL AS CHAR(36)) AS RefreshToken
		RETURN 0
	END

	-- Rotate: the used refresh token is single-use
	UPDATE RefreshTokens SET RevokedDateTime = @CurrentUTCDateTime WHERE RefreshToken = @TokenGuid

	-- Delete only this session's access token so other devices keep theirs
	DELETE FROM AccessTokens WHERE RefreshTokenId = @OldRefreshTokenId

	SELECT @NewRefreshToken = NEWID()
	INSERT INTO RefreshTokens(RefreshToken, AccountID, CreatedDateTime, ExpirationDateTime)
		VALUES (@NewRefreshToken, @AccountID, @CurrentUTCDateTime, DATEADD(DAY, 90, @CurrentUTCDateTime))

	SET @NewRefreshTokenId = SCOPE_IDENTITY()

	SELECT @NewAccessToken = NEWID()
	INSERT INTO AccessTokens(AccessToken, AccountID, CreatedDateTime, ExpirationDateTime, RefreshTokenId)
		VALUES (@NewAccessToken, @AccountID, @CurrentUTCDateTime, DATEADD(DAY, 7, @CurrentUTCDateTime), @NewRefreshTokenId)

	SELECT @AccountID AS AccountID, CAST(@NewAccessToken AS CHAR(36)) AS AccessToken, CAST(@NewRefreshToken AS CHAR(36)) AS RefreshToken
END
