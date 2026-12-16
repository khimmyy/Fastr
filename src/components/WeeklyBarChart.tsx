import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DayBar } from '../lib/stats';
import { spacing } from '../lib/theme';
import { createStyles, useTheme } from '../state/ThemeContext';
import { formatShortDuration, HOUR } from '../lib/time';

const CHART_HEIGHT = 150;
const BAR_WIDTH = 22;

const weekday = (key: string, style: 'short' | 'long') => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: style });
};

/** Single-series column chart of fasting hours per day, with a goal reference line. Tap a bar for its value. */
export function WeeklyBarChart({ bars, goalHours }: { bars: DayBar[]; goalHours: number }) {
  const styles = useStyles();
  const [selected, setSelected] = useState(bars.length - 1);
  const max = Math.max(goalHours, ...bars.map((b) => b.hours)) * 1.15;
  const goalY = (goalHours / max) * CHART_HEIGHT;
  const sel = bars[selected];

  return (
    <View>
      <Text style={styles.readout}>
        {selected === bars.length - 1 ? 'Today' : weekday(sel.day, 'long')}
        {' · '}
        <Text style={styles.readoutValue}>{sel.hours > 0 ? formatShortDuration(sel.hours * HOUR) : 'No fast'}</Text>
        {sel.completed ? '  ✓ goal met' : ''}
      </Text>

      <View style={[styles.plot, { height: CHART_HEIGHT }]}>
        <View style={[styles.baseline, { bottom: 0 }]} />
        <View style={[styles.goalLine, { bottom: goalY }]} />
        <Text style={[styles.goalLabel, { bottom: goalY + 2 }]}>Goal {goalHours}h</Text>

        <View style={styles.columns}>
          {bars.map((b, i) => (
            <Pressable
              key={b.day}
              accessibilityRole="button"
              accessibilityLabel={`${weekday(b.day, 'long')}: ${b.hours > 0 ? formatShortDuration(b.hours * HOUR) : 'no fast'}${b.completed ? ', goal met' : ''}`}
              onPress={() => setSelected(i)}
              style={styles.slot}
            >
              {b.hours > 0 && (
                <View
                  style={[
                    styles.bar,
                    { height: Math.max(4, (b.hours / max) * CHART_HEIGHT) },
                    i !== selected && { opacity: 0.55 },
                  ]}
                />
              )}
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.labels}>
        {bars.map((b, i) => (
          <Text key={b.day} style={[styles.dayLabel, i === selected && styles.dayLabelSelected]}>
            {weekday(b.day, 'short').slice(0, 3)}
          </Text>
        ))}
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  readout: { fontSize: 14, color: colors.muted, marginBottom: spacing(3) },
  readoutValue: { fontSize: 15, fontWeight: '700', color: colors.text },
  plot: { position: 'relative' },
  baseline: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.border },
  goalLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.muted, opacity: 0.6 },
  goalLabel: { position: 'absolute', right: 0, fontSize: 11, color: colors.muted, fontWeight: '600' },
  columns: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, flexDirection: 'row' },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: {
    width: BAR_WIDTH,
    backgroundColor: colors.primary,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  labels: { flexDirection: 'row', marginTop: spacing(2) },
  dayLabel: { flex: 1, textAlign: 'center', fontSize: 12, color: colors.muted },
  dayLabelSelected: { color: colors.text, fontWeight: '700' },
}));
