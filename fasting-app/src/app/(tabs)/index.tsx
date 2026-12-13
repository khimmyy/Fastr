import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProgressRing } from '../../components/ProgressRing';
import { TimePicker } from '../../components/TimePicker';
import { Button, Card, Chip, SectionTitle, Stepper } from '../../components/ui';
import {
  CUSTOM_MAX_HOURS,
  CUSTOM_MIN_HOURS,
  CUSTOM_PLAN_ID,
  eatingWindowHours,
  fastingPhase,
  PLANS,
} from '../../lib/plans';
import { colors, radius, spacing } from '../../lib/theme';
import {
  atMinutes,
  formatClock,
  formatDayAndClock,
  formatDuration,
  formatShortDuration,
  HOUR,
} from '../../lib/time';
import { useNow } from '../../lib/useNow';
import { useFasting } from '../../state/FastingContext';

type StartMode = 'now' | 'pick';
type StartDay = 'today' | 'yesterday';

function confirm(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Keep going', style: 'cancel' },
    { text: 'End fast', style: 'destructive', onPress: onConfirm },
  ]);
}

export default function FastScreen() {
  const now = useNow();
  const fasting = useFasting();
  const { active, goalHours, profile } = fasting;

  const [startMode, setStartMode] = useState<StartMode>('now');
  const [startDay, setStartDay] = useState<StartDay>('today');
  const [startMinutes, setStartMinutes] = useState(() => profile?.lastMealMinutes ?? 20 * 60);

  // When a personalized profile is saved, default the start time to their usual last meal.
  useEffect(() => {
    if (profile) {
      setStartMinutes(profile.lastMealMinutes);
      setStartMode('pick');
      setStartDay('today');
    }
  }, [profile]);

  const plannedStart =
    startMode === 'now' ? now : atMinutes(startMinutes, startDay === 'yesterday' ? -1 : 0, now);
  const isFutureStart = plannedStart > now + 30 * 1000;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Fasting</Text>
            <Text style={styles.subtitle}>
              {profile ? 'Your personalized plan' : 'Pick a plan or personalize it'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Personalize your fast"
            onPress={() => router.push('/personalize')}
            style={styles.personalizeBtn}
          >
            <Ionicons name="sparkles" size={16} color={colors.primary} />
            <Text style={styles.personalizeText}>Personalize</Text>
          </Pressable>
        </View>

        <TimerCard now={now} />

        {!active && (
          <Card>
            <SectionTitle>When do you start?</SectionTitle>
            <View style={styles.row}>
              <Chip label="Now" selected={startMode === 'now'} onPress={() => setStartMode('now')} />
              <Chip label="Pick a time" selected={startMode === 'pick'} onPress={() => setStartMode('pick')} />
            </View>
            {startMode === 'pick' && (
              <View style={{ marginTop: spacing(4), gap: spacing(3) }}>
                <View style={styles.row}>
                  <Chip label="Today" selected={startDay === 'today'} onPress={() => setStartDay('today')} />
                  <Chip
                    label="Yesterday"
                    selected={startDay === 'yesterday'}
                    onPress={() => setStartDay('yesterday')}
                  />
                </View>
                <TimePicker value={startMinutes} onChange={setStartMinutes} />
              </View>
            )}
            <View style={styles.summary}>
              <Ionicons name="calendar-outline" size={16} color={colors.muted} />
              <Text style={styles.summaryText}>
                {formatDayAndClock(plannedStart, now)} → {formatDayAndClock(plannedStart + goalHours * HOUR, now)}
              </Text>
            </View>
            <Button
              style={{ marginTop: spacing(4) }}
              icon={isFutureStart ? 'alarm-outline' : 'play'}
              label={isFutureStart ? `Schedule for ${formatClock(plannedStart)}` : 'Start fasting'}
              onPress={() => fasting.startFast(startMode === 'now' ? Date.now() : plannedStart)}
            />
          </Card>
        )}

        <PlanPicker />
        <History />
      </ScrollView>
    </SafeAreaView>
  );
}

function TimerCard({ now }: { now: number }) {
  const { active, goalHours, endFast, startFast } = useFasting();

  if (!active) {
    const eating = eatingWindowHours(goalHours);
    return (
      <Card style={styles.timerCard}>
        <ProgressRing progress={0}>
          <Text style={styles.ringLabel}>Fasting goal</Text>
          <Text style={styles.ringBig}>{goalHours}h</Text>
          <Text style={styles.ringSub}>{eating ? `${eating}h eating window` : 'Extended fast'}</Text>
        </ProgressRing>
        <Text style={styles.ready}>Ready when you are</Text>
      </Card>
    );
  }

  const goalMs = active.goalHours * HOUR;
  const endAt = active.startAt + goalMs;

  if (now < active.startAt) {
    return (
      <Card style={styles.timerCard}>
        <ProgressRing progress={0} color={colors.muted}>
          <Text style={styles.ringLabel}>Starts in</Text>
          <Text style={styles.ringBig}>{formatDuration(active.startAt - now)}</Text>
          <Text style={styles.ringSub}>at {formatDayAndClock(active.startAt, now)}</Text>
        </ProgressRing>
        <TimesRow startAt={active.startAt} endAt={endAt} now={now} />
        <View style={styles.row}>
          <Button
            style={{ flex: 1 }}
            label="Start now"
            icon="play"
            onPress={async () => {
              await endFast();
              await startFast(Date.now());
            }}
          />
          <Button style={{ flex: 1 }} variant="secondary" color={colors.danger} label="Cancel" onPress={endFast} />
        </View>
      </Card>
    );
  }

  const elapsed = now - active.startAt;
  const reached = elapsed >= goalMs;
  const phase = fastingPhase(elapsed / HOUR);
  const percent = Math.min(100, Math.floor((elapsed / goalMs) * 100));

  const onEnd = () => {
    if (reached) {
      endFast();
    } else {
      confirm('End fast early?', `You're ${percent}% of the way to your ${active.goalHours}h goal.`, endFast);
    }
  };

  return (
    <Card style={styles.timerCard}>
      <ProgressRing progress={elapsed / goalMs} color={reached ? colors.accent : colors.primary}>
        <Text style={styles.ringLabel}>{reached ? 'Goal reached 🎉' : `Elapsed · ${percent}%`}</Text>
        <Text style={styles.ringBig}>{formatDuration(elapsed)}</Text>
        <Text style={styles.ringSub}>
          {reached ? `+${formatShortDuration(elapsed - goalMs)} past goal` : `${formatShortDuration(endAt - now)} left`}
        </Text>
      </ProgressRing>
      <View style={styles.phase}>
        <Text style={styles.phaseTitle}>{phase.title}</Text>
        <Text style={styles.phaseDetail}>{phase.detail}</Text>
      </View>
      <TimesRow startAt={active.startAt} endAt={endAt} now={now} />
      <Button
        label={reached ? 'Finish fast' : 'End fast'}
        icon={reached ? 'checkmark' : 'stop'}
        color={reached ? colors.accent : colors.primary}
        variant={reached ? 'primary' : 'secondary'}
        onPress={onEnd}
        style={{ alignSelf: 'stretch' }}
      />
    </Card>
  );
}

function TimesRow({ startAt, endAt, now }: { startAt: number; endAt: number; now: number }) {
  return (
    <View style={styles.times}>
      <View style={styles.timeCol}>
        <Text style={styles.timeLabel}>{startAt > now ? 'Starts' : 'Started'}</Text>
        <Text style={styles.timeValue}>{formatDayAndClock(startAt, now)}</Text>
      </View>
      <View style={styles.timeDivider} />
      <View style={styles.timeCol}>
        <Text style={styles.timeLabel}>Goal</Text>
        <Text style={styles.timeValue}>{formatDayAndClock(endAt, now)}</Text>
      </View>
    </View>
  );
}

function PlanPicker() {
  const { planId, customHours, selectPlan, setCustomHours, active } = useFasting();
  const locked = active !== null;

  return (
    <Card>
      <SectionTitle right={locked ? <Text style={styles.lockedText}>End fast to change</Text> : undefined}>
        Fasting plan
      </SectionTitle>
      <View style={styles.planGrid}>
        {PLANS.map((p) => (
          <Chip
            key={p.id}
            label={p.label}
            sublabel={`${p.fastHours}h · ${p.description}`}
            selected={planId === p.id}
            disabled={locked}
            onPress={() => selectPlan(p.id)}
          />
        ))}
        <Chip
          label="Custom"
          sublabel={`${customHours}h · Your own`}
          selected={planId === CUSTOM_PLAN_ID}
          disabled={locked}
          onPress={() => selectPlan(CUSTOM_PLAN_ID)}
        />
      </View>
      {planId === CUSTOM_PLAN_ID && !locked && (
        <View style={styles.customRow}>
          <Text style={styles.customLabel}>Fasting hours</Text>
          <Stepper
            value={`${customHours}h`}
            canDecrement={customHours > CUSTOM_MIN_HOURS}
            canIncrement={customHours < CUSTOM_MAX_HOURS}
            onDecrement={() => setCustomHours(Math.max(CUSTOM_MIN_HOURS, customHours - 1))}
            onIncrement={() => setCustomHours(Math.min(CUSTOM_MAX_HOURS, customHours + 1))}
          />
        </View>
      )}
    </Card>
  );
}

function History() {
  const { history } = useFasting();
  if (history.length === 0) return null;
  return (
    <Card>
      <SectionTitle>Recent fasts</SectionTitle>
      {history.slice(0, 5).map((f) => {
        const duration = f.endAt - f.startAt;
        const done = duration >= f.goalHours * HOUR;
        return (
          <View key={f.id} style={styles.historyRow}>
            <Ionicons
              name={done ? 'checkmark-circle' : 'ellipse-outline'}
              size={22}
              color={done ? colors.primary : colors.muted}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.historyMain}>
                {formatShortDuration(duration)} <Text style={styles.historyGoal}>/ {f.goalHours}h goal</Text>
              </Text>
              <Text style={styles.historySub}>
                {new Date(f.startAt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}{' '}
                · {formatClock(f.startAt)} – {formatClock(f.endAt)}
              </Text>
            </View>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing(5), gap: spacing(4), paddingBottom: spacing(10) },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: 2 },
  personalizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    backgroundColor: colors.primarySoft,
    paddingVertical: spacing(2),
    paddingHorizontal: spacing(3),
    borderRadius: radius.pill,
  },
  personalizeText: { color: colors.primary, fontWeight: '700' },
  timerCard: { alignItems: 'center', gap: spacing(4) },
  ringLabel: { fontSize: 14, color: colors.muted, fontWeight: '600' },
  ringBig: { fontSize: 40, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  ringSub: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  ready: { fontSize: 15, color: colors.muted },
  phase: { alignItems: 'center' },
  phaseTitle: { fontSize: 16, fontWeight: '700', color: colors.primary },
  phaseDetail: { fontSize: 13, color: colors.muted, marginTop: 2, textAlign: 'center' },
  times: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing(3),
  },
  timeCol: { flex: 1, alignItems: 'center' },
  timeDivider: { width: 1, backgroundColor: colors.border },
  timeLabel: { fontSize: 12, color: colors.muted, fontWeight: '600', textTransform: 'uppercase' },
  timeValue: { fontSize: 15, color: colors.text, fontWeight: '700', marginTop: 2 },
  row: { flexDirection: 'row', gap: spacing(2), alignSelf: 'stretch' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing(2), marginTop: spacing(4) },
  summaryText: { fontSize: 14, color: colors.text, fontWeight: '600' },
  planGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) },
  lockedText: { fontSize: 12, color: colors.muted },
  customRow: {
    marginTop: spacing(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  customLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(3), paddingVertical: spacing(2) },
  historyMain: { fontSize: 15, fontWeight: '700', color: colors.text },
  historyGoal: { fontWeight: '400', color: colors.muted },
  historySub: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
