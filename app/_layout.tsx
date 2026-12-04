// Import each weight by path: the package index would bundle every weight + italic.
import '@/lib/startup'; // start the cold-start clock first (F23)
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { type ReactNode, useEffect, useMemo } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import { SetPasswordScreen } from '@/features/auth/components/SetPasswordScreen';
import { useAuthListener } from '@/features/auth/hooks/useAuthListener';
import { useNotificationRouting } from '@/features/notifications/hooks/useNotificationRouting';
import { useOnboardingGate } from '@/features/profile/hooks/useOnboardingGate';
import { useSyncWorker } from '@/features/sync/hooks/useSyncWorker';
import { devLog } from '@/lib/devLog';
import { useAppSelector } from '@/store';
import { persistor, store } from '@/store/root';
import { SnackbarProvider, ThemeProvider, useTheme } from '@/ui';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/**
 * On the web Expo Router reports zero safe-area insets, so the website ran
 * under the iPhone status bar and home indicator. The real provider reads the
 * browser's env(safe-area-inset-*) instead. Phones keep Expo Router's own.
 */
function WebSafeArea({ children }: { children: ReactNode }) {
  return Platform.OS === 'web' ? <SafeAreaProvider>{children}</SafeAreaProvider> : children;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  // Fonts are bundled, so this is a few ms; a font error falls back to system fonts.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <WebSafeArea>
        <Provider store={store}>
          <PersistGate persistor={persistor} loading={null}>
            <ThemedRoot />
          </PersistGate>
        </Provider>
      </WebSafeArea>
    </GestureHandlerRootView>
  );
}

function ThemedRoot() {
  const preference = useAppSelector((s) => s.app.themePreference);
  return (
    <ThemeProvider preference={preference}>
      <Navigator />
    </ThemeProvider>
  );
}

function Navigator() {
  const { scheme, colors } = useTheme();
  useAuthListener();
  useSyncWorker();
  const status = useAppSelector((s) => s.auth.status);
  const signedIn = status === 'signedIn';
  const recovery = useAppSelector((s) => s.auth.recovery);
  const gate = useOnboardingGate(signedIn);
  useNotificationRouting(signedIn && gate === 'done');

  const replaced = status === 'restoring' || (signedIn && gate === 'loading');
  useEffect(() => {
    if (replaced) devLog(`whole app hidden (status=${status}, gate=${gate})`);
  }, [replaced, status, gate]);

  // Keep the splash up until fonts are in and the stored session is restored.
  useEffect(() => {
    if (status !== 'restoring') SplashScreen.hideAsync().catch(() => undefined);
  }, [status]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.canvas).catch(() => undefined);
  }, [colors.canvas]);

  const navTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accents.primary.text,
        background: colors.canvas,
        card: colors.raised,
        text: colors.text,
        border: colors.hairline,
      },
    };
  }, [scheme, colors]);

  return (
    <NavThemeProvider value={navTheme}>
      <SnackbarProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        {status === 'restoring' ? null : signedIn && recovery ? (
          <SetPasswordScreen />
        ) : signedIn && gate === 'loading' ? (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.canvas,
            }}
            accessibilityLabel="Loading your profile"
          >
            <ActivityIndicator color={colors.accents.primary.base} />
          </View>
        ) : (
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="auth-callback" />
            <Stack.Protected guard={signedIn && gate === 'done'}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="tour" options={{ gestureEnabled: false }} />
              <Stack.Screen name="settings/index" />
              <Stack.Screen name="settings/profile" />
              <Stack.Screen name="settings/reminders" />
              <Stack.Screen name="settings/screen-time" />
              <Stack.Screen name="settings/integrations" />
              <Stack.Screen name="settings/parser-lab" />
              <Stack.Screen name="routine/index" />
              <Stack.Screen name="routine/[id]" />
              <Stack.Screen name="streaks" />
              <Stack.Screen name="water" />
              <Stack.Screen name="meal/[slot]" />
              <Stack.Screen name="meal-plan" />
              <Stack.Screen name="dish/[id]" />
              <Stack.Screen name="session/[date]" />
              <Stack.Screen name="program" />
              <Stack.Screen name="program-day/[id]" />
              <Stack.Screen name="exercises" />
              <Stack.Screen name="exercise/[id]" />
              <Stack.Screen name="weight" />
              <Stack.Screen name="sleep" />
              <Stack.Screen name="steps" />
              <Stack.Screen name="tasks" />
              <Stack.Screen name="review" />
              <Stack.Screen name="reviews" />
              <Stack.Screen name="money/index" />
              <Stack.Screen name="money/transactions" />
              <Stack.Screen name="money/analytics" />
              <Stack.Screen name="money/budgets" />
              <Stack.Screen name="dev/gallery" />
            </Stack.Protected>
            <Stack.Protected guard={signedIn && gate === 'onboard'}>
              <Stack.Screen name="onboarding/[step]" />
            </Stack.Protected>
            <Stack.Protected guard={!signedIn}>
              <Stack.Screen name="(auth)/sign-in" />
            </Stack.Protected>
          </Stack>
        )}
      </SnackbarProvider>
    </NavThemeProvider>
  );
}
