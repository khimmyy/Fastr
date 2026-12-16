import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FastingProvider } from '../state/FastingContext';
import { ThemeProvider, useTheme } from '../state/ThemeContext';
import { WaterProvider } from '../state/WaterContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <FastingProvider>
          <WaterProvider>
            <Navigator />
          </WaterProvider>
        </FastingProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/** The screens, styled with the active light or dark theme. */
function Navigator() {
  const { colors, scheme } = useTheme();
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);
  const modal = (title: string) => ({ presentation: 'modal' as const, title });

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.card },
          headerTitleStyle: { color: colors.text },
          headerTintColor: colors.primary,
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="personalize" options={modal('Personalize your fast')} />
        <Stack.Screen name="check-in" options={modal('How did your fast go?')} />
        <Stack.Screen name="fast-note" options={modal('Fast note')} />
        <Stack.Screen name="meals" options={modal('Breaking your fast')} />
        <Stack.Screen name="learn" options={modal('Fasting stages')} />
        <Stack.Screen name="settings" options={modal('Settings')} />
      </Stack>
    </>
  );
}
