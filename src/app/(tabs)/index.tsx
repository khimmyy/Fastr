import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExactAlarmNotice } from '../../components/ExactAlarmNotice';
import { ProgressRing } from '../../components/ProgressRing';
import { TimePicker } from '../../components/TimePicker';
import { Button, Card, Chip, SectionTitle, Stepper } from '../../components/ui';
import {
  CUSTOM_MAX_HOURS,
  CUSTOM_MIN_HOURS,
  CUSTOM_PLAN_ID,
  eatingWindowHours,
  PLANS,
} from '../../lib/plans';
import { notificationsSupported } from '../../lib/notifications';
import { stageAt } from '../../lib/stages';
import { radius, spacing } from '../../lib/theme';
import { createStyles, useTheme } from '../../state/ThemeContext';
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
  const { colors } = useTheme();
  const styles = useStyles();
  const now = useNow();
  const fasting = useFasting();
  const { active, goalHours, profile, reminders } = fasting;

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
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Personalize your fast"
              onPress={() => router.push('/personalize')}
              style={styles.personalizeBtn}
            >
              <Ionicons name="sparkles" size={16} color={colors.primary} />
              <Text style={styles.personalizeText}>Personalize</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={() => router.push('/settings')}
              hitSlop={8}
              style={styles.settingsBtn}
            >
              <Ionicons name="settings-outline" size={20} color={colors.muted} />
            </Pressable>
          </View>
        </View>

        <TimerCard now={now} />
        {!active && <CheckInPrompt />}
        <ExactAlarmNotice remindersOn={reminders.beforeFastEnds || reminders.beforeWindowCloses} />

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
        <FastReminders />
        <History />
      </ScrollView>
    </SafeAreaView>
  );
}

function TimerCard({ now }: { now: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { active, goalHours, endFast, startFast, eatingWindow } = useFasting();

  if (!active && eatingWindow && now < eatingWindow.endAt) {
    const length = eatingWindow.endAt - eatingWindow.startAt;
    const left = eatingWindow.endAt - now;
    return (
      <Card style={styles.timerCard}>
        <ProgressRing progress={(now - eatingWindow.startAt) / length} color={colors.accent}>
          <Text style={styles.ringLabel}>Eating window</Text>
          <Text style={styles.ringBig}>{formatDuration(left)}</Text>
          <Text style={styles.ringSub}>closes {formatDayAndClock(eatingWindow.endAt, now).replace('Tomorrow', 'tomorrow')}</Text>
        </ProgressRing>
        <Text style={styles.ready}>
          {left <= 60 * 60 * 1000 ? 'Time for your last meal soon' : 'Enjoy nourishing meals'}
        </Text>
        <MealIdeasLink />
      </Card>
    );
  }

  if (!active) {
    const eating = eatingWindowHours(goalHours);
    const closed = eatingWindow !== null && now >= eatingWindow.endAt;
    return (
      <Card style={styles.timerCard}>
        <ProgressRing progress={0}>
          <Text style={styles.ringLabel}>Fasting goal</Text>
          <Text style={styles.ringBig}>{goalHours}h</Text>
          <Text style={styles.ringSub}>{eating ? `${eating}h eating window` : 'Extended fast'}</Text>
        </ProgressRing>
        <Text style={styles.ready}>
          {closed ? 'Eating window closed. Time to start your fast' : 'Ready when you are'}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/learn')}
          hitSlop={8}
          style={styles.learnLink}
        >
          <Ionicons name="book-outline" size={16} color={colors.primary} />
          <Text style={styles.learnLinkText}>What happens during a fast?</Text>
        </Pressable>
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
            onPress={() => startFast(Date.now())}
          />
          <Button style={{ flex: 1 }} variant="secondary" color={colors.danger} label="Cancel" onPress={endFast} />
        </View>
      </Card>
    );
  }

  const elapsed = now - active.startAt;
  const reached = elapsed >= goalMs;
  const stage = stageAt(elapsed / HOUR);
  const percent = Math.min(100, Math.floor((elapsed / goalMs) * 100));

  // Ending a fast opens the post-fast check-in.
  const finish = () => {
    const id = endFast();
    if (id) router.push({ pathname: '/check-in', params: { id } });
  };
  const onEnd = () => {
    if (reached) {
      finish();
    } else {
      confirm('End fast early?', `You're ${percent}% of the way to your ${active.goalHours}h goal.`, finish);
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${stage.title}: ${stage.summary} Learn more`}
        onPress={() => router.push({ pathname: '/learn', params: { stage: stage.id, current: stage.id } })}
        style={({ pressed }) => [styles.phase, pressed && { opacity: 0.6 }]}
      >
        <View style={styles.phaseTitleRow}>
          <Ionicons name={stage.icon} size={18} color={colors.primary} />
          <Text style={styles.phaseTitle}>{stage.title}</Text>
        </View>
        <Text style={styles.phaseDetail}>{stage.summary}</Text>
        <Text style={styles.learnMore}>Learn more ›</Text>
      </Pressable>
      <TimesRow startAt={active.startAt} endAt={endAt} now={now} />
      <Button
        label={reached ? 'Finish fast' : 'End fast'}
        icon={reached ? 'checkmark' : 'stop'}
        color={reached ? colors.accent : colors.primary}
        variant={reached ? 'primary' : 'secondary'}
        onPress={onEnd}
        style={{ alignSelf: 'stretch' }}
      />
      {endAt - now < HOUR && (
        <MealIdeasLink hours={Math.max(elapsed, goalMs) / HOUR} label="Plan your first meal" />
      )}
    </Card>
  );
}

function TimesRow({ startAt, endAt, now }: { startAt: number; endAt: number; now: number }) {
  const styles = useStyles();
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
  const styles = useStyles();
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

const LEAD_OPTIONS = [15, 30, 60];

function FastReminders() {
  const styles = useStyles();
  const { reminders, updateReminders, goalHours } = useFasting();
  const hasWindow = eatingWindowHours(goalHours) !== null;

  return (
    <Card>
      <SectionTitle>Reminders</SectionTitle>
      {!notificationsSupported ? (
        <Text style={styles.reminderHint}>Reminders are available in the iOS and Android app.</Text>
      ) : (
        <>
          <ReminderRow
            title="Before my fast ends"
            hint="A heads-up that your eating window is about to open"
            value={reminders.beforeFastEnds}
            onChange={(beforeFastEnds) => updateReminders({ beforeFastEnds })}
          />
          <ReminderRow
            title="Before my eating window closes"
            hint={
              hasWindow
                ? 'A reminder to finish your last meal, and a nudge to start fasting'
                : 'Plans of 24 hours or more have no eating window'
            }
            value={reminders.beforeWindowCloses}
            onChange={(beforeWindowCloses) => updateReminders({ beforeWindowCloses })}
          />
          <Text style={[styles.reminderHint, { marginTop: spacing(4), marginBottom: spacing(2) }]}>
            Remind me this long before
          </Text>
          <View style={styles.row}>
            {LEAD_OPTIONS.map((min) => (
              <Chip
                key={min}
                label={formatShortDuration(min * 60 * 1000)}
                selected={reminders.leadMin === min}
                onPress={() => updateReminders({ leadMin: min })}
              />
            ))}
          </View>
        </>
      )}
    </Card>
  );
}

function ReminderRow({
  title,
  hint,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.reminderRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.reminderTitle}>{title}</Text>
        <Text style={styles.reminderHint}>{hint}</Text>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.track }}
      />
    </View>
  );
}

/** Asks about the last fast if it ended in the last day and has no check-in yet. */
function CheckInPrompt() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { pendingCheckIn, skipCheckIn } = useFasting();
  if (!pendingCheckIn) return null;
  return (
    <Card>
      <View style={styles.checkInRow}>
        <View style={styles.checkInIcon}>
          <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.checkInTitle}>How did your last fast go?</Text>
          <Text style={styles.historySub}>3 quick taps to get a plan suggestion</Text>
        </View>
      </View>
      <View style={[styles.row, { marginTop: spacing(3) }]}>
        <Button
          style={{ flex: 2 }}
          label="Check in"
          onPress={() => router.push({ pathname: '/check-in', params: { id: pendingCheckIn.id } })}
        />
        <Button style={{ flex: 1 }} variant="secondary" label="Skip" onPress={() => skipCheckIn(pendingCheckIn.id)} />
      </View>
    </Card>
  );
}

const FEELING_ICON = { easy: 'happy-outline', right: 'thumbs-up-outline', tough: 'sad-outline' } as const;

/** Opens breaking-fast meal ideas, matched to the fast given (or the latest one). */
function MealIdeasLink({ hours, label = 'What to eat to break your fast' }: { hours?: number; label?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/meals', params: hours ? { hours: hours.toFixed(2) } : {} })}
      hitSlop={8}
      style={styles.learnLink}
    >
      <Ionicons name="restaurant-outline" size={16} color={colors.primary} />
      <Text style={styles.learnLinkText}>{label}</Text>
    </Pressable>
  );
}

function History() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { history } = useFasting();
  if (history.length === 0) return null;
  return (
    <Card>
      <SectionTitle right={<Text style={styles.historyHint}>Tap to add a note</Text>}>Recent fasts</SectionTitle>
      {history.slice(0, 5).map((f) => {
        const duration = f.endAt - f.startAt;
        const done = duration >= f.goalHours * HOUR;
        return (
          <Pressable
            key={f.id}
            accessibilityRole="button"
            accessibilityHint={f.note ? 'Edit note' : 'Add a note'}
            onPress={() => router.push({ pathname: '/fast-note', params: { id: f.id } })}
            style={({ pressed }) => [styles.historyRow, pressed && { opacity: 0.6 }]}
          >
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
              {f.note ? (
                <Text style={styles.historyNote} numberOfLines={1}>
                  {f.note}
                </Text>
              ) : null}
            </View>
            {f.checkIn && (
              <Ionicons
                accessibilityLabel={`Felt ${f.checkIn.feeling === 'right' ? 'just right' : f.checkIn.feeling}`}
                name={FEELING_ICON[f.checkIn.feeling]}
                size={20}
                color={f.checkIn.feeling === 'tough' ? colors.accent : colors.primary}
              />
            )}
            <Ionicons name={f.note ? 'document-text-outline' : 'create-outline'} size={18} color={colors.muted} />
          </Pressable>
        );
      })}
    </Card>
  );
}

const useStyles = createStyles((colors) => ({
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
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  settingsBtn: { padding: spacing(2), marginLeft: spacing(1) },
  personalizeText: { color: colors.primary, fontWeight: '700' },
  timerCard: { alignItems: 'center', gap: spacing(4) },
  ringLabel: { fontSize: 14, color: colors.muted, fontWeight: '600' },
  ringBig: { fontSize: 40, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  ringSub: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  ready: { fontSize: 15, color: colors.muted },
  phase: { alignItems: 'center', paddingVertical: spacing(1), paddingHorizontal: spacing(3) },
  phaseTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(1.5) },
  learnMore: { fontSize: 13, fontWeight: '700', color: colors.primary, marginTop: spacing(1) },
  learnLink: { flexDirection: 'row', alignItems: 'center', gap: spacing(1.5) },
  learnLinkText: { fontSize: 14, fontWeight: '600', color: colors.primary },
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
  reminderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(3), paddingVertical: spacing(2) },
  reminderTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  reminderHint: { fontSize: 13, color: colors.muted, marginTop: 2 },
  checkInRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(3) },
  checkInIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkInTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  historyHint: { fontSize: 12, color: colors.muted },
  historyNote: { fontSize: 13, color: colors.text, fontStyle: 'italic', marginTop: 2 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(3), paddingVertical: spacing(2) },
  historyMain: { fontSize: 15, fontWeight: '700', color: colors.text },
  historyGoal: { fontWeight: '400', color: colors.muted },
  historySub: { fontSize: 12, color: colors.muted, marginTop: 2 },
}));
