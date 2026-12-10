import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppLockGate } from '@/components/app-lock';
import { VaultErrorScreen } from '@/components/vault-error';
import { useScoreTracker } from '@/engine/hooks';
import { useNotificationSync } from '@/services/notifications';
import { useSentinel } from '@/store';
import { SentinelThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const hydrated = useSentinel((s) => s.hydrated);
  const themePref = useSentinel((s) => s.preferences.theme);

  useEffect(() => {
    void useSentinel.getState().hydrate();
  }, []);

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync().catch(() => {});
  }, [hydrated]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SentinelThemeProvider preference={themePref}>{hydrated ? <App /> : <View style={{ flex: 1 }} />}</SentinelThemeProvider>
    </GestureHandlerRootView>
  );
}

function App() {
  const { scheme, colors } = useTheme();
  const vaultError = useSentinel((s) => s.vaultError);
  const onboarded = useSentinel((s) => Boolean(s.profile.onboardedAt));
  useScoreTracker();
  useNotificationSync();

  const navTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...navTheme,
    colors: { ...navTheme.colors, background: colors.background, card: colors.background, primary: colors.accent, text: colors.text, border: colors.separator },
  };

  if (vaultError) return <VaultErrorScreen />;

  const modal = { presentation: 'modal' as const, headerShown: true };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <AppLockGate>
        <Stack
          screenOptions={{
            headerTintColor: colors.accent,
            headerTitleStyle: { color: colors.text },
            headerStyle: { backgroundColor: colors.background },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.background },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Protected guard={onboarded}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="account-form" options={{ ...modal, title: 'Account' }} />
            <Stack.Screen name="device-form" options={{ ...modal, title: 'Device' }} />
            <Stack.Screen name="assistant" options={{ ...modal, title: 'Sentinel Intelligence' }} />
            <Stack.Screen name="recommendation/[id]" options={{ title: 'Recommendation' }} />
            <Stack.Screen name="checklist/[id]" options={{ title: 'Checklist' }} />
            <Stack.Screen name="tools/index" options={{ title: 'Security Tools', headerLargeTitleEnabled: true }} />
            <Stack.Screen name="tools/passphrase" options={{ title: 'Passphrase Generator' }} />
            <Stack.Screen name="tools/password" options={{ title: 'Password Strength' }} />
            <Stack.Screen name="tools/two-factor" options={{ title: 'Two-Step Planner' }} />
            <Stack.Screen name="tools/phishing" options={{ title: 'Message Analyzer' }} />
            <Stack.Screen name="tools/plan" options={{ title: 'Action Plan' }} />
            <Stack.Screen name="tools/email-domain" options={{ title: 'Email Domain Check' }} />
            <Stack.Screen name="settings/index" options={{ title: 'Settings', headerLargeTitleEnabled: true }} />
            <Stack.Screen name="settings/methodology" options={{ title: 'How Scoring Works' }} />
            <Stack.Screen name="settings/integrations" options={{ title: 'Data Sources' }} />
          </Stack.Protected>
          <Stack.Protected guard={!onboarded}>
            <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
          </Stack.Protected>
        </Stack>
      </AppLockGate>
    </ThemeProvider>
  );
}
