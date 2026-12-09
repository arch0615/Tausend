import { getApps } from '@react-native-firebase/app';
import {
  AuthorizationStatus,
  getInitialNotification,
  getMessaging,
  getToken,
  isDeviceRegisteredForRemoteMessages,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
  requestPermission,
  setBackgroundMessageHandler,
  type Messaging,
} from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { Alert, Platform, Vibration } from 'react-native';
import { registerDeviceToken } from '../api/notifications';
import { requestNotificationPermission } from './permissions';
import { navigationRef } from '../navigation/navigationRef';

const PLATFORM_OS: 'Android' | 'iOS' = Platform.OS === 'ios' ? 'iOS' : 'Android';

// The default app is created natively from the gitignored GoogleService-Info.plist /
// google-services.json for alarmas-tausend-app. A checkout without those files has no app.
// getMessaging() throws in that case and, because registerBackgroundHandler runs before the
// first render, takes the whole JS runtime down. Push stays off until the config files are present.
function messagingIfConfigured(): Messaging | null {
  try {
    if (getApps().length === 0) return null;
    return getMessaging();
  } catch {
    return null;
  }
}

async function registerCurrentToken(): Promise<void> {
  const messaging = messagingIfConfigured();
  if (!messaging) return;
  try {
    if (Platform.OS === 'ios' && !isDeviceRegisteredForRemoteMessages(messaging)) {
      await registerDeviceForRemoteMessages(messaging);
    }
    const token = await getToken(messaging);
    await registerDeviceToken(token, PLATFORM_OS);
  } catch {
    // Best-effort -- see registerDeviceToken's own comment: this is safe to just retry on the
    // next login or the next onTokenRefresh firing, not worth surfacing to the user.
  }
}

// Call once a session exists -- right after login, and again once a stored session is restored
// at launch (see AuthContext). Requests the platform's notification permission first; does
// nothing further if the user declines.
export async function initPushNotifications(): Promise<void> {
  const messaging = messagingIfConfigured();
  if (!messaging) return;
  try {
    if (Platform.OS === 'ios') {
      const authStatus = await requestPermission(messaging);
      const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED || authStatus === AuthorizationStatus.PROVISIONAL;
      if (!enabled) return;
    } else {
      const granted = await requestNotificationPermission();
      if (!granted) return;
    }
    await registerCurrentToken();
  } catch {
    // Best-effort at startup -- a permission dialog failing or the native module not being
    // ready yet shouldn't block login/app launch.
  }
}

/** Call from a top-level effect (see AuthContext) -- returns the unsubscribe function. */
export function subscribeToTokenRefresh(): () => void {
  const messaging = messagingIfConfigured();
  if (!messaging) return () => {};
  return onTokenRefresh(messaging, () => {
    registerCurrentToken();
  });
}

// Used on logout to tell the backend which push token to drop (see Logout.sql) -- without this,
// AccountService/Logout has nothing to delete, and the device keeps receiving this account's
// notifications until some other account re-registers the same token.
export async function getCurrentDeviceToken(): Promise<string | null> {
  const messaging = messagingIfConfigured();
  if (!messaging) return null;
  try {
    return await getToken(messaging);
  } catch {
    return null;
  }
}

// data.type is the one field the backend's FCM payload actually includes (see backend-core's
// FirebasePushNotificationBusiness.CreatePayload) -- there's no DeviceId/AlarmIdentifier in it,
// so a tap can only route to a general screen, not a specific panel. Deep-linking to the exact
// panel/event would need that added to the payload server-side first (see notifications/README.md).
function openFromNotification(): void {
  if (!navigationRef.isReady()) return;
  navigationRef.navigate('Home' as never);
}

/** Foreground -> tapped a system notification while the app was backgrounded. */
export function subscribeToNotificationOpen(): () => void {
  const messaging = messagingIfConfigured();
  if (!messaging) return () => {};
  return onNotificationOpenedApp(messaging, () => {
    openFromNotification();
  });
}

/** App was launched (from killed state) by tapping a notification -- call once, after the
 * navigation container is ready (see RootNavigator's onReady). */
export async function handleInitialNotification(): Promise<void> {
  const messaging = messagingIfConfigured();
  if (!messaging) return;
  const initial = await getInitialNotification(messaging);
  if (initial) openFromNotification();
}

// Matches backend-core's Enums/NotificationTypes.cs -- data.type is that enum's .ToString(), the
// only field FirebasePushNotificationBusiness.CreatePayload sends besides title/body. Used only
// to pick an urgent vs routine presentation for the foreground alert below.
const URGENT_NOTIFICATION_TYPES = new Set([
  'Medical',
  'PersonalMedical',
  'Fire',
  'Panic',
  'Assault',
  'SilentPanic',
  'KeypadAssault',
  'Stole',
  'Sabotage',
  'Gas',
  'SilentAlarm',
]);

// FCM never shows a system notification banner for a message that arrives while the app is
// actively in the foreground on either platform -- that's standard OS behavior, not a bug in the
// backend's send. Without this handler, a foreground message was received and silently dropped;
// nothing else in this file ever processed it.
export function subscribeToForegroundMessages(): () => void {
  const messaging = messagingIfConfigured();
  if (!messaging) return () => {};
  return onMessage(messaging, async (message) => {
    const title = message.notification?.title ?? '';
    const body = message.notification?.body ?? '';
    if (!title && !body) return;
    const urgent = URGENT_NOTIFICATION_TYPES.has(message.data?.type as string);
    if (urgent) {
      // Raise a real notification on the alarm channel, which is what actually plays the siren.
      //
      // Neither platform shows a system notification for a push that lands while the app is
      // already open, so an alarm arriving in the foreground was silent -- the client's "el pánico
      // no hace nada si la app está abierta". The siren lives on the my_channel_id channel
      // (res/raw/alert.mp3, created in MainApplication.kt), so posting through that same channel
      // gets the sound, the heads-up banner and the vibration pattern the OS would normally give
      // us, instead of trying to play the audio separately and drifting from what a backgrounded
      // alarm sounds like.
      notifee
        .displayNotification({
          title: title || undefined,
          body: body || undefined,
          android: {
            channelId: 'my_channel_id',
            importance: AndroidImportance.HIGH,
            smallIcon: 'ic_notification',
            pressAction: { id: 'default' },
          },
          ios: {
            sound: 'alert.caf',
          },
        })
        .catch(() => {
          // Best-effort: the dialog and vibration below still fire, so a failure here degrades
          // rather than losing the alert entirely.
        });
      // Alert.alert on its own is silent, and it can also end up behind whatever modal is
      // already on screen -- after a panic/emergency trigger that is the location share sheet,
      // opened a moment earlier by the same action (see HomeScreen's runTrigger). So an alarm
      // arriving while the app was open produced nothing the user could notice, which is the
      // client's issue #17. Vibration is built into React Native, needs no extra native module,
      // and fires regardless of what is covering the screen.
      //
      // This is NOT the full fix. The siren sound the client expects comes from the Android
      // notification channel (my_channel_id + res/raw/alert.mp3, see MainApplication.kt), and
      // the OS deliberately does not raise a channel notification while the app is foregrounded.
      // Playing alert.mp3 from JS needs an audio library this project does not depend on yet.
      Vibration.vibrate([0, 600, 300, 600, 300, 600]);
    }
    Alert.alert(urgent ? `🚨 ${title}` : title, body);
  });
}

// Registered from index.js, outside the React tree, per Firebase's own setup requirement -- it
// must be set before the app component renders, not from inside a React effect, or messages
// received while the app is fully killed won't be handled. Data-only handling: the payload's
// "notification" block (not "data") is what makes Android/iOS show a system notification while
// backgrounded, and that happens natively without this handler running at all.
export function registerBackgroundHandler(): void {
  const messaging = messagingIfConfigured();
  if (!messaging) return;
  setBackgroundMessageHandler(messaging, async () => {});
}
