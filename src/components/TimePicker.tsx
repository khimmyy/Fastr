import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing } from '../lib/theme';
import { createStyles, useTheme } from '../state/ThemeContext';
import { formatClock, minutesOfDay } from '../lib/time';
import { Stepper } from './ui';

type Props = {
  /** Minutes after midnight. */
  value: number;
  onChange: (minutes: number) => void;
  color?: string;
};

const toDate = (minutes: number) => {
  const d = new Date();
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d;
};

/** A time-of-day field: native picker on iOS/Android, a 15-minute stepper on web. */
export function TimePicker({ value, onChange, color: colorProp }: Props) {
  const { colors } = useTheme();
  const color = colorProp ?? colors.primary;
  const styles = useStyles();
  const [iosOpen, setIosOpen] = useState(false);
  const label = formatClock(toDate(value));

  if (Platform.OS === 'web') {
    const step = (delta: number) => onChange((value + delta + 24 * 60) % (24 * 60));
    return <Stepper value={label} color={color} onDecrement={() => step(-15)} onIncrement={() => step(15)} />;
  }

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: toDate(value),
        mode: 'time',
        onChange: (event, date) => {
          if (event.type === 'set' && date) onChange(minutesOfDay(date));
        },
      });
    } else {
      setIosOpen((o) => !o);
    }
  };

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Time, ${label}. Tap to change`}
        onPress={open}
        style={[styles.field, { borderColor: color }]}
      >
        <Ionicons name="time-outline" size={18} color={color} />
        <Text style={[styles.text, { color }]}>{label}</Text>
      </Pressable>
      {Platform.OS === 'ios' && iosOpen && (
        <DateTimePicker
          value={toDate(value)}
          mode="time"
          display="spinner"
          onChange={(_, date) => date && onChange(minutesOfDay(date))}
        />
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(2),
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingVertical: spacing(2),
    paddingHorizontal: spacing(4),
  },
  text: { fontSize: 16, fontWeight: '700' },
}));
