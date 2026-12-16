import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CalendarDay, firstFastMonth, isCompleted, monthCalendar } from '../lib/stats';
import { radius, spacing } from '../lib/theme';
import { createStyles, useTheme } from '../state/ThemeContext';
import { formatClock, formatShortDuration, HOUR } from '../lib/time';
import type { FastRecord } from '../state/FastingContext';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const FEELING_ICON = { easy: 'happy-outline', right: 'thumbs-up-outline', tough: 'sad-outline' } as const;

/**
 * Month view of fasts. Green day = a fast was completed that day; ring = fasted
 * but no fast reached its goal. Tap a day to see its fasts.
 */
export function FastingCalendar({ history, now }: { history: FastRecord[]; now: number }) {
  const styles = useStyles();
  const today = new Date(now);
  const [shown, setShown] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selected, setSelected] = useState<string | null>(null);

  const cal = monthCalendar(history, shown.year, shown.month, now);
  const first = firstFastMonth(history, now);
  const index = (m: { year: number; month: number }) => m.year * 12 + m.month;
  const canPrev = index(shown) > index(first);
  const canNext = index(shown) < index({ year: today.getFullYear(), month: today.getMonth() });
  const go = (delta: number) => {
    const d = new Date(shown.year, shown.month + delta, 1);
    setShown({ year: d.getFullYear(), month: d.getMonth() });
    setSelected(null);
  };

  const days = cal.weeks.flat().filter((d): d is CalendarDay => !!d);
  // Default to today in the current month, else the latest day with a fast.
  const selectedDay =
    days.find((d) => d.day === selected) ??
    days.find((d) => d.isToday) ??
    [...days].reverse().find((d) => d.fasts.length > 0) ??
    null;

  const title = new Date(shown.year, shown.month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const { summary } = cal;

  return (
    <View>
      <View style={styles.header}>
        <NavButton icon="chevron-back" label="Previous month" disabled={!canPrev} onPress={() => go(-1)} />
        <Text style={styles.month}>{title}</Text>
        <NavButton icon="chevron-forward" label="Next month" disabled={!canNext} onPress={() => go(1)} />
      </View>

      <View style={styles.week}>
        {WEEKDAYS.map((w, i) => (
          <Text key={i} style={styles.weekday}>
            {w}
          </Text>
        ))}
      </View>
      {cal.weeks.map((week, i) => (
        <View key={i} style={styles.week}>
          {week.map((d, j) =>
            d ? (
              <DayCell key={d.day} day={d} selected={selectedDay?.day === d.day} onPress={() => setSelected(d.day)} />
            ) : (
              <View key={`pad-${j}`} style={styles.cell} />
            ),
          )}
        </View>
      ))}

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, styles.completed]} />
          <Text style={styles.legendText}>Completed</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, styles.partial]} />
          <Text style={styles.legendText}>Fasted, goal not reached</Text>
        </View>
      </View>

      <Text style={styles.summary}>
        {summary.fasts === 0 ? (
          'No fasts this month yet.'
        ) : (
          <>
            <Text style={styles.summaryValue}>{summary.completedDays}</Text> day{summary.completedDays === 1 ? '' : 's'}{' '}
            completed · {summary.fasts} fast{summary.fasts === 1 ? '' : 's'} · {formatShortDuration(summary.totalHours * HOUR)}{' '}
            total
          </>
        )}
      </Text>

      {selectedDay && <DayDetails day={selectedDay} />}
    </View>
  );
}

function NavButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: 'chevron-back' | 'chevron-forward';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={[styles.nav, disabled && { opacity: 0.3 }]}
    >
      <Ionicons name={icon} size={20} color={colors.primary} />
    </Pressable>
  );
}

function DayCell({ day, selected, onPress }: { day: CalendarDay; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const fasted = day.fasts.length > 0;
  const label = `${day.day}: ${
    fasted ? `${day.fasts.length} fast${day.fasts.length === 1 ? '' : 's'}, ${formatShortDuration(day.hours * HOUR)}${day.completed ? ', completed' : ''}` : 'no fasts'
  }${day.isToday ? ', today' : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: day.isFuture }}
      disabled={day.isFuture}
      onPress={onPress}
      style={styles.cell}
    >
      <View
        style={[
          styles.dayCircle,
          day.completed ? styles.completed : fasted ? styles.partial : null,
          day.isToday && !day.completed && styles.today,
          selected && styles.selected,
        ]}
      >
        <Text
          style={[
            styles.dayText,
            day.completed && { color: colors.onPrimary },
            day.isFuture && { color: colors.border },
            day.isToday && { fontWeight: '800' },
          ]}
        >
          {day.date}
        </Text>
      </View>
    </Pressable>
  );
}

function DayDetails({ day }: { day: CalendarDay }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [y, m, d] = day.day.split('-').map(Number);
  const title = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  return (
    <View style={styles.details}>
      <Text style={styles.detailsTitle}>
        {title}
        {day.isToday ? ' · Today' : ''}
      </Text>
      {day.fasts.length === 0 ? (
        <Text style={styles.detailsEmpty}>No fasts ended this day.</Text>
      ) : (
        day.fasts.map((f) => {
          const done = isCompleted(f);
          return (
            <Pressable
              key={f.id}
              accessibilityRole="button"
              accessibilityHint={f.note ? 'Edit note' : 'Add a note'}
              onPress={() => router.push({ pathname: '/fast-note', params: { id: f.id } })}
              style={({ pressed }) => [styles.fastRow, pressed && { opacity: 0.6 }]}
            >
              <Ionicons
                name={done ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={done ? colors.primary : colors.muted}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.fastMain}>
                  {formatShortDuration(f.endAt - f.startAt)} <Text style={styles.fastGoal}>/ {f.goalHours}h goal</Text>
                </Text>
                <Text style={styles.fastSub}>
                  {formatClock(f.startAt)} – {formatClock(f.endAt)}
                </Text>
                {f.note ? (
                  <Text style={styles.fastNote} numberOfLines={3}>
                    {f.note}
                  </Text>
                ) : null}
              </View>
              {f.checkIn && (
                <Ionicons
                  name={FEELING_ICON[f.checkIn.feeling]}
                  size={18}
                  color={f.checkIn.feeling === 'tough' ? colors.accent : colors.primary}
                />
              )}
              <Ionicons name={f.note ? 'document-text-outline' : 'create-outline'} size={16} color={colors.muted} />
            </Pressable>
          );
        })
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing(3) },
  month: { fontSize: 16, fontWeight: '700', color: colors.text },
  nav: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: colors.muted, paddingBottom: spacing(1) },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 3 },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  completed: { backgroundColor: colors.primary, borderColor: colors.primary },
  partial: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  today: { borderColor: colors.text },
  selected: { borderColor: colors.accent },
  dayText: { fontSize: 14, fontWeight: '600', color: colors.text },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(4), marginTop: spacing(3) },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing(1) },
  legendDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  legendText: { fontSize: 12, color: colors.muted },
  summary: { fontSize: 13, color: colors.muted, marginTop: spacing(3) },
  summaryValue: { fontSize: 15, fontWeight: '800', color: colors.text },
  details: { marginTop: spacing(4), paddingTop: spacing(3), borderTopWidth: 1, borderTopColor: colors.border },
  detailsTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: spacing(1) },
  detailsEmpty: { fontSize: 13, color: colors.muted },
  fastRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(3), paddingVertical: spacing(2) },
  fastMain: { fontSize: 15, fontWeight: '700', color: colors.text },
  fastGoal: { fontWeight: '400', color: colors.muted },
  fastNote: { fontSize: 13, color: colors.text, fontStyle: 'italic', marginTop: spacing(1), lineHeight: 18 },
  fastSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
}));
