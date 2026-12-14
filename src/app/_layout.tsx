import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '../lib/theme';
import { FastingProvider } from '../state/FastingContext';
import { WaterProvider } from '../state/WaterContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <FastingProvider>
        <WaterProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background } }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="personalize"
              options={{ presentation: 'modal', title: 'Personalize your fast', headerTintColor: colors.primary }}
            />
            <Stack.Screen
              name="check-in"
              options={{ presentation: 'modal', title: 'How did your fast go?', headerTintColor: colors.primary }}
            />
            <Stack.Screen
              name="learn"
              options={{ presentation: 'modal', title: 'Fasting stages', headerTintColor: colors.primary }}
            />
          </Stack>
        </WaterProvider>
      </FastingProvider>
    </SafeAreaProvider>
  );
}
