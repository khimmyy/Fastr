import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FastingCalendar } from '../../components/FastingCalendar';
import { Card, SectionTitle } from '../../components/ui';
import { WeeklyBarChart } from '../../components/WeeklyBarChart';
import { fastingStreaks, fastingTotals, milestones, weeklyFasting, weeklyWater } from '../../lib/stats';
import { radius, spacing } from '../../lib/theme';
import { createStyles, useTheme } from '../../state/ThemeContext';
import { formatShortDuration, HOUR } from '../../lib/time';
import { useNow } from '../../lib/useNow';
import { useFasting } from '../../state/FastingContext';
import { useWater } from '../../state/WaterContext';

type IconName = ComponentProps<typeof Ionicons>['name'];

const hours = (h: number) => (h > 0 ? formatShortDuration(h * HOUR) : '0h');

export default function ProgressScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  // Refresh once a minute so "today" rolls over at midnight.
  const now = useNow(60 * 1000);
  const { history, goalHours } = useFasting();
  const { dailyTotals } = useWater();

  const streaks = fastingStreaks(history, now);
  const totals = fastingTotals(history);
  const week = weeklyFasting(history, now);
  const water = weeklyWater(dailyTotals, now);
  const badges = milestones(history, streaks.longest, totals.totalHours, water.totalGoalDays);
  const earned = badges.filter((b) => b.earned).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Text style={styles.title}>Progress</Text>
          <Text style={styles.subtitle}>Your fasting and hydration over time</Text>
        </View>

        <Card style={styles.streakCard}>
          <View style={styles.streakIcon}>
            <Ionicons name="flame" size={32} color={streaks.current > 0 ? colors.accent : colors.muted} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.streakValue}>
              {streaks.current} day{streaks.current === 1 ? '' : 's'}
            </Text>
            <Text style={styles.streakLabel}>Current fasting streak</Text>
            <Text style={styles.streakHint}>
              {streaks.current === 0
                ? 'Complete a fast to start a streak.'
                : streaks.completedToday
                  ? 'Done for today. Keep it going tomorrow!'
                  : 'Complete a fast today to keep it going.'}
            </Text>
          </View>
          <View style={styles.streakBest}>
            <Text style={styles.bestValue}>{streaks.longest}</Text>
            <Text style={styles.bestLabel}>Best</Text>
          </View>
        </Card>

        <Card>
          <SectionTitle>Fasting this week</SectionTitle>
          <WeeklyBarChart bars={week} goalHours={goalHours} />
        </Card>

        <Card>
          <SectionTitle>Fasting calendar</SectionTitle>
          <FastingCalendar history={history} now={now} />
        </Card>

        <View style={styles.tiles}>
          <StatTile icon="checkmark-circle" label="Fasts completed" value={`${totals.completed}`} sub={`of ${totals.count}`} />
          <StatTile icon="hourglass" label="Total fasted" value={hours(totals.totalHours)} />
          <StatTile icon="analytics" label="Average fast" value={hours(totals.averageHours)} />
          <StatTile icon="trophy" label="Longest fast" value={hours(totals.longestHours)} />
        </View>

        <Card>
          <SectionTitle>Water this week</SectionTitle>
          <Text style={styles.waterHeadline}>
            <Text style={styles.waterValue}>{water.daysReached} of 7</Text> days reached your goal
          </Text>
          <View style={styles.waterDays}>
            {water.days.map((d, i) => {
              const [y, m, dd] = d.day.split('-').map(Number);
              const label = new Date(y, m - 1, dd).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
              return (
                <View
                  key={d.day}
                  style={styles.waterDay}
                  accessible
                  accessibilityLabel={`${label}: ${d.ml} ml${d.reached ? ', goal reached' : ''}`}
                >
                  <View style={[styles.waterDot, d.reached && { backgroundColor: colors.waterSoft, borderColor: colors.water }]}>
                    <Ionicons
                      name={d.reached ? 'water' : 'water-outline'}
                      size={18}
                      color={d.reached ? colors.water : colors.muted}
                    />
                  </View>
                  <Text style={[styles.waterDayLabel, i === 6 && { color: colors.text, fontWeight: '700' }]}>
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.waterAvg}>Average {Math.round(water.averageMl).toLocaleString()} ml a day</Text>
        </Card>

        <Card>
          <SectionTitle right={<Text style={styles.earnedCount}>{earned} of {badges.length}</Text>}>
            Milestones
          </SectionTitle>
          <View style={styles.badges}>
            {badges.map((b) => (
              <View
                key={b.id}
                style={[styles.badge, b.earned && styles.badgeEarned]}
                accessible
                accessibilityLabel={`${b.title}: ${b.earned ? 'earned' : `not yet. ${b.detail}`}`}
              >
                <Ionicons
                  name={(b.earned ? b.icon : `${b.icon}-outline`) as IconName}
                  size={24}
                  color={b.earned ? colors.primary : colors.muted}
                />
                <Text style={[styles.badgeTitle, !b.earned && { color: colors.muted }]}>{b.title}</Text>
                <Text style={styles.badgeDetail}>{b.earned ? 'Earned' : b.detail}</Text>
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatTile({ icon, label, value, sub }: { icon: IconName; label: string; value: string; sub?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Card style={styles.tile}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={styles.tileValue}>
        {value}
        {sub ? <Text style={styles.tileSub}> {sub}</Text> : null}
      </Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </Card>
  );
}

const useStyles = createStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing(5), gap: spacing(4), paddingBottom: spacing(10) },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: 2 },
  streakCard: { flexDirection: 'row', alignItems: 'center', gap: spacing(4) },
  streakIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakValue: { fontSize: 26, fontWeight: '800', color: colors.text },
  streakLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  streakHint: { fontSize: 12, color: colors.muted, marginTop: 2 },
  streakBest: { alignItems: 'center', paddingLeft: spacing(3), borderLeftWidth: 1, borderLeftColor: colors.border },
  bestValue: { fontSize: 22, fontWeight: '800', color: colors.text },
  bestLabel: { fontSize: 12, color: colors.muted },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(3) },
  tile: { flexBasis: '47%', flexGrow: 1, padding: spacing(4), gap: spacing(1) },
  tileValue: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: spacing(1) },
  tileSub: { fontSize: 13, fontWeight: '400', color: colors.muted },
  tileLabel: { fontSize: 13, color: colors.muted },
  waterHeadline: { fontSize: 14, color: colors.muted, marginBottom: spacing(4) },
  waterValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  waterDays: { flexDirection: 'row', justifyContent: 'space-between' },
  waterDay: { alignItems: 'center', gap: spacing(1) },
  waterDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterDayLabel: { fontSize: 12, color: colors.muted },
  waterAvg: { fontSize: 13, color: colors.muted, marginTop: spacing(4) },
  earnedCount: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) },
  badge: {
    flexBasis: '47%',
    flexGrow: 1,
    alignItems: 'center',
    padding: spacing(3),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing(1),
  },
  badgeEarned: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  badgeTitle: { fontSize: 13, fontWeight: '700', color: colors.text, textAlign: 'center' },
  badgeDetail: { fontSize: 11, color: colors.muted, textAlign: 'center' },
}));
