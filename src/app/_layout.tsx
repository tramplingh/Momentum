import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initNotifications, requestReschedule } from '../lib/notifications';
import { useStore } from '../lib/store';
import { colors } from '../lib/theme';

function useHydrated() {
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useStore.persist.hasHydrated());
    return unsub;
  }, []);
  return hydrated;
}

export default function RootLayout() {
  const hydrated = useHydrated();

  useEffect(() => {
    if (!hydrated) return;
    initNotifications()
      .then(() => requestReschedule())
      .catch((e) => console.warn('notifications init failed', e));

    // Rebuild reminders whenever something that affects them changes.
    const unsub = useStore.subscribe((s, prev) => {
      if (
        s.habits !== prev.habits ||
        s.completions !== prev.completions ||
        s.settings !== prev.settings ||
        s.reflections !== prev.reflections
      ) {
        requestReschedule();
      }
    });
    const appState = AppState.addEventListener('change', (st) => {
      if (st === 'active') requestReschedule();
    });
    return () => {
      unsub();
      appState.remove();
    };
  }, [hydrated]);

  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="habit/[id]" options={{ presentation: 'modal', title: 'Habit' }} />
        <Stack.Screen name="task/[id]" options={{ title: 'Task' }} />
        <Stack.Screen name="settings" options={{ title: 'Reminders & settings' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
