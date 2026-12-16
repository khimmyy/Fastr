import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { radius, spacing } from '../lib/theme';
import { createStyles, useTheme } from '../state/ThemeContext';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  color?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', color: colorProp, icon, disabled, style }: ButtonProps) {
  const { colors } = useTheme();
  const color = colorProp ?? colors.primary;
  const styles = useStyles();
  const bg = variant === 'primary' ? color : variant === 'danger' ? colors.danger : 'transparent';
  const fg = variant === 'secondary' ? color : colors.onPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: variant === 'secondary' ? color : bg },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={fg} />}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

type ChipProps = {
  label: string;
  sublabel?: string;
  selected: boolean;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
};

export function Chip({ label, sublabel, selected, onPress, color: colorProp, disabled }: ChipProps) {
  const { colors } = useTheme();
  const color = colorProp ?? colors.primary;
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.chip,
        selected && { backgroundColor: color, borderColor: color },
        disabled && !selected && { opacity: 0.45 },
      ]}
    >
      <Text style={[styles.chipLabel, selected && { color: colors.onPrimary }]}>{label}</Text>
      {sublabel ? <Text style={[styles.chipSub, selected && { color: '#ffffffcc' }]}>{sublabel}</Text> : null}
    </Pressable>
  );
}

type StepperProps = {
  value: string;
  onDecrement: () => void;
  onIncrement: () => void;
  canDecrement?: boolean;
  canIncrement?: boolean;
  color?: string;
};

export function Stepper({ value, onDecrement, onIncrement, canDecrement = true, canIncrement = true, color: colorProp }: StepperProps) {
  const { colors } = useTheme();
  const color = colorProp ?? colors.primary;
  const styles = useStyles();
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Decrease"
        onPress={onDecrement}
        disabled={!canDecrement}
        style={[styles.stepBtn, { borderColor: color }, !canDecrement && { opacity: 0.3 }]}
      >
        <Ionicons name="remove" size={20} color={color} />
      </Pressable>
      <Text style={styles.stepValue}>{value}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Increase"
        onPress={onIncrement}
        disabled={!canIncrement}
        style={[styles.stepBtn, { borderColor: color }, !canIncrement && { opacity: 0.3 }]}
      >
        <Ionicons name="add" size={20} color={color} />
      </Pressable>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing(5),
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing(3),
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing(2),
    paddingVertical: spacing(4),
    paddingHorizontal: spacing(5),
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: {
    paddingVertical: spacing(2.5),
    paddingHorizontal: spacing(4),
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    minWidth: 72,
  },
  chipLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  chipSub: { fontSize: 11, color: colors.muted, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing(3) },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { fontSize: 17, fontWeight: '700', color: colors.text, minWidth: 72, textAlign: 'center' },
}));
