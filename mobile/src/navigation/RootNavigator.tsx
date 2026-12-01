import { useEffect } from 'react';
import { View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme, type Theme } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeProvider';
import { useAuth } from '../auth/AuthContext';
import { handleInitialNotification, subscribeToNotificationOpen } from '../notifications/messaging';
import { navigationRef } from './navigationRef';
import { AuthStack } from './AuthStack';
import { MainStack } from './MainStack';

function navigationTheme(colors: ReturnType<typeof useTheme>['colors'], dark: boolean): Theme {
  const base = dark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    dark,
    colors: {
      ...base.colors,
      primary: colors.accent,
      background: colors.bg,
      card: colors.headerBg,
      text: colors.headerInk,
      border: colors.line,
    },
  };
}

export function RootNavigator() {
  const theme = useTheme();
  const { session, isLoading } = useAuth();

  // isLoading covers the keychain lookup and refresh-token round trip in AuthContext.
  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: theme.colors.bg }} />;
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme(theme.colors, theme.dark)}
      onReady={() => {
        // Covers the "app was killed, opened by tapping a notification" case -- the
        // foreground/background tap case is handled by NotificationOpenSubscription below,
        // which only needs to exist once the container (and this callback) has already run.
        handleInitialNotification();
      }}
    >
      <NotificationOpenSubscription />
      {session ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
}

function NotificationOpenSubscription() {
  useEffect(() => subscribeToNotificationOpen(), []);
  return null;
}
