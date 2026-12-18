import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useNativeBridge } from '@/native/bridge';
import { useCloudSync } from '@/sync/useCloudSync';
import { useStore } from '@/store/store';
import { useRestNotifications } from '@/ui/rest';
import { useColors } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const c = useColors();
  const hydrated = useStore((s) => s.hydrated);
  useRestNotifications();
  useCloudSync();
  useNativeBridge();

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync().catch(() => {});
  }, [hydrated]);

  if (!hydrated) return null;

  const base = DarkTheme;
  const theme = { ...base, colors: { ...base.colors, primary: c.tint, background: c.bg, card: c.bg, text: c.text, border: c.separator } };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={theme}>
        <Stack screenOptions={{ headerTintColor: c.tint, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: c.bg }, headerStyle: { backgroundColor: c.bg }, headerShadowVisible: false, headerTitleStyle: { fontWeight: '700', color: c.text }, headerLargeTitleStyle: { fontWeight: '700' } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="workout" options={{ presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="picker" options={{ presentation: 'modal', title: 'Add exercise' }} />
          <Stack.Screen name="custom-exercise" options={{ presentation: 'modal', title: 'New exercise' }} />
          <Stack.Screen name="exercise/[id]" options={{ title: '' }} />
          <Stack.Screen name="session/[id]" options={{ title: 'Workout' }} />
          <Stack.Screen name="program/index" options={{ title: 'Program' }} />
          <Stack.Screen name="program/new" options={{ presentation: 'modal', title: 'Build a program' }} />
          <Stack.Screen name="tools" options={{ title: 'Gym tools' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="bodyweight" options={{ title: 'Bodyweight' }} />
          <Stack.Screen name="library" options={{ title: 'Exercises' }} />
          <Stack.Screen name="cloud" options={{ title: 'Cloud & friends' }} />
          <Stack.Screen name="auth" options={{ presentation: 'modal', title: 'Account' }} />
          <Stack.Screen name="user/[id]" options={{ title: '' }} />
          <Stack.Screen name="challenge/new" options={{ presentation: 'modal', title: 'New challenge' }} />
          <Stack.Screen name="challenge/[id]" options={{ title: 'Challenge' }} />
          <Stack.Screen name="ranks-info" options={{ presentation: 'modal', title: 'How ranks work' }} />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
