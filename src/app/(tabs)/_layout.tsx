import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/tabs';

import { createStyles, useTheme } from '../../state/ThemeContext';

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarInactiveTintColor: colors.muted,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Fast',
          tabBarActiveTintColor: colors.primary,
          tabBarIcon: ({ color, size }) => <Ionicons name="timer-outline" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="water"
        options={{
          title: 'Water',
          tabBarActiveTintColor: colors.water,
          tabBarIcon: ({ color, size }) => <Ionicons name="water-outline" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarActiveTintColor: colors.primary,
          tabBarIcon: ({ color, size }) => <Ionicons name="stats-chart-outline" size={size} color={color as string} />,
        }}
      />
    </Tabs>
  );
}
