import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Card } from '../components/ui';
import { radius, spacing } from '../lib/theme';
import { createStyles, ThemePreference, useTheme } from '../state/ThemeContext';

const APPEARANCE: { id: ThemePreference; label: string; hint: string; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { id: 'system', label: 'System', hint: "Match your phone's setting", icon: 'phone-portrait-outline' },
  { id: 'light', label: 'Light', hint: 'Always light', icon: 'sunny-outline' },
  { id: 'dark', label: 'Dark', hint: 'Always dark, easier at night', icon: 'moon-outline' },
];

/** App settings. For now: appearance (system, light or dark). */
export default function SettingsScreen() {
  const { colors, preference, setPreference } = useTheme();
  const styles = useStyles();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.title}>Appearance</Text>
        <View style={styles.options}>
          {APPEARANCE.map((o) => {
            const selected = preference === o.id;
            return (
              <Pressable
                key={o.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setPreference(o.id)}
                style={[styles.option, selected && styles.optionSelected]}
              >
                <Ionicons name={o.icon} size={22} color={selected ? colors.primary : colors.muted} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionLabel}>{o.label}</Text>
                  <Text style={styles.optionHint}>{o.hint}</Text>
                </View>
                <Ionicons
                  name={selected ? 'radio-button-on' : 'radio-button-off'}
                  size={22}
                  color={selected ? colors.primary : colors.border}
                />
              </Pressable>
            );
          })}
        </View>
      </Card>
    </ScrollView>
  );
}

const useStyles = createStyles((colors) => ({
  content: { padding: spacing(5), gap: spacing(4), paddingBottom: spacing(10) },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  options: { gap: spacing(2), marginTop: spacing(3) },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(3),
    padding: spacing(3),
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  optionHint: { fontSize: 12, color: colors.muted, marginTop: 2 },
}));
