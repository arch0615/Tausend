# Push notifications

The client is wired to the Firebase project `alarmas-tausend-app` (package / bundle
`com.alarmastausend.tausend`).

What the app does:
- `src/notifications/messaging.ts` registers the FCM token with
  `AccountService/CreateAccountDeviceToken` after login, refreshes it, and routes a notification
  tap to Home. Foreground alarms are shown with Notifee.
- Android reads `android/app/google-services.json`. iOS reads `ios/GoogleService-Info.plist` and
  `FirebaseApp.configure()` in `AppDelegate.swift`. Both files are gitignored. Debug uses
  `aps-environment` development; Release uses production.
- iOS calls `registerDeviceForRemoteMessages` before `getToken`. An Apple Silicon simulator cannot
  complete that step (APNs does not answer), so a simulator run proves Firebase is configured but
  cannot prove remote delivery. A physical iPhone can.

Still required outside this repo before a phone actually receives an alarm:
- An APNs authentication key uploaded to Firebase Cloud Messaging for `alarmas-tausend-app`.
- The backend service account at `Firebase:CredentialsPath` (`firebase-adminsdk.json`). That file
  is not in the repo, so the server cannot send yet.
