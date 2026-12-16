import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExactAlarmNotice } from '../../components/ExactAlarmNotice';
import { ProgressRing } from '../../components/ProgressRing';
import { Button, Card, Chip, SectionTitle, Stepper } from '../../components/ui';
import { notificationsSupported, waterReminderSlots } from '../../lib/notifications';
import { radius, spacing } from '../../lib/theme';
import { createStyles, useTheme } from '../../state/ThemeContext';
import { formatClock, formatDayAndClock, formatHour, formatShortDuration, MINUTE } from '../../lib/time';
import { useNow } from '../../lib/useNow';
import { fastingIntervalMin, planWaterReminders, suggestedGoalMl } from '../../lib/waterReminders';
import { useWater } from '../../state/WaterContext';

const CUP_SIZES = [150, 200, 250, 350, 500];
const INTERVALS = [30, 60, 90, 120, 180];
const MAX_CUP_ICONS = 16;

export default function WaterScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const water = useWater();
  const { goalMl, cupMl, todayMl, todayLogs, reminders } = water;
  const now = useNow(60 * 1000);

  const cupsDrunk = todayLogs.length;
  const cupsGoal = Math.ceil(goalMl / cupMl);
  const reached = todayMl >= goalMl;
  const iconCount = Math.min(MAX_CUP_ICONS, Math.max(cupsGoal, cupsDrunk));

  const setReminders = async (patch: Parameters<typeof water.updateReminders>[0]) => {
    const ok = await water.updateReminders(patch);
    if (!ok) {
      const msg = 'Notifications are turned off for this app. Enable them in your phone settings to get water reminders.';
      if (Platform.OS === 'web') globalThis.alert?.(msg);
      else Alert.alert('Reminders are off', msg);
    }
  };

  const slots = waterReminderSlots(reminders.intervalMin, reminders.startHour, reminders.endHour);
  const plan = planWaterReminders({ now, settings: reminders, todayMl, goalMl, fast: water.fast, budget: 1 });
  const next = plan[0];
  const pausedToday = reminders.enabled && reminders.pauseWhenGoalMet && reached;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Text style={styles.title}>Water</Text>
          <Text style={styles.subtitle}>Staying hydrated makes fasting easier</Text>
        </View>

        <ExactAlarmNotice remindersOn={reminders.enabled} color={colors.water} />

        <Card style={styles.center}>
          <ProgressRing progress={todayMl / goalMl} color={reached ?colors.primary : colors.water} trackColor={colors.waterSoft}>
            <Ionicons name="water" size={28} color={colors.water} />
            <Text style={styles.big}>{todayMl.toLocaleString()} ml</Text>
            <Text style={styles.sub}>of {goalMl.toLocaleString()} ml</Text>
            <Text style={styles.cups}>
              {cupsDrunk} / {cupsGoal} cups
            </Text>
          </ProgressRing>
          {reached && <Text style={styles.reached}>Daily goal reached 🎉</Text>}

          <View style={styles.cupGrid}>
            {Array.from({ length: iconCount }, (_, i) => {
              const filled = i < cupsDrunk;
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={filled ? `Cup ${i + 1}, logged` : `Log cup ${i + 1}`}
                  onPress={() => !filled && water.addCup()}
                  style={[styles.cupIcon, filled && { backgroundColor: colors.waterSoft }]}
                >
                  <Ionicons name={filled ? 'water' : 'water-outline'} size={22} color={filled ? colors.water : colors.muted} />
                </Pressable>
              );
            })}
          </View>

          <View style={styles.row}>
            <Button
              style={{ flex: 2 }}
              color={colors.water}
              icon="add"
              label={`${cupMl} ml cup`}
              onPress={() => water.addCup()}
            />
            <Button
              style={{ flex: 1 }}
              variant="secondary"
              color={colors.water}
              icon="arrow-undo"
              label="Undo"
              disabled={cupsDrunk === 0}
              onPress={water.undoLast}
            />
          </View>
        </Card>

        <Card>
          <SectionTitle>Cup size</SectionTitle>
          <View style={styles.wrap}>
            {CUP_SIZES.map((ml) => (
              <Chip key={ml} label={`${ml} ml`} color={colors.water} selected={cupMl === ml} onPress={() => water.setCupMl(ml)} />
            ))}
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Daily goal</Text>
            <Stepper
              color={colors.water}
              value={`${(goalMl / 1000).toFixed(goalMl % 1000 === 0 ? 0 : 2)} L`}
              canDecrement={goalMl > 500}
              canIncrement={goalMl < 5000}
              onDecrement={() => water.setGoalMl(Math.max(500, goalMl - 250))}
              onIncrement={() => water.setGoalMl(Math.min(5000, goalMl + 250))}
            />
          </View>
          <WeightGoal />
        </Card>

        <Card>
          <SectionTitle
            right={
              <Switch
                value={reminders.enabled}
                disabled={!notificationsSupported}
                onValueChange={(enabled) => setReminders({ enabled })}
                trackColor={{ true: colors.water, false: colors.track }}
              />
            }
          >
            Water reminders
          </SectionTitle>
          {!notificationsSupported ? (
            <Text style={styles.help}>Reminders are available in the iOS and Android app.</Text>
          ) : (
            <>
              <Text style={styles.help}>Remind me every</Text>
              <View style={styles.wrap}>
                {INTERVALS.map((min) => (
                  <Chip
                    key={min}
                    label={formatShortDuration(min * MINUTE)}
                    color={colors.water}
                    selected={reminders.intervalMin === min}
                    onPress={() => setReminders({ intervalMin: min })}
                  />
                ))}
              </View>
              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>From</Text>
                <Stepper
                  color={colors.water}
                  value={formatHour(reminders.startHour)}
                  canDecrement={reminders.startHour > 0}
                  canIncrement={reminders.startHour < reminders.endHour - 1}
                  onDecrement={() => setReminders({ startHour: reminders.startHour - 1 })}
                  onIncrement={() => setReminders({ startHour: reminders.startHour + 1 })}
                />
              </View>
              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>Until</Text>
                <Stepper
                  color={colors.water}
                  value={formatHour(reminders.endHour)}
                  canDecrement={reminders.endHour > reminders.startHour + 1}
                  canIncrement={reminders.endHour < 23}
                  onDecrement={() => setReminders({ endHour: reminders.endHour - 1 })}
                  onIncrement={() => setReminders({ endHour: reminders.endHour + 1 })}
                />
              </View>
              <SwitchRow
                title="Pause after I reach my goal"
                hint="No more reminders today once you've drunk enough"
                value={reminders.pauseWhenGoalMet}
                onChange={(pauseWhenGoalMet) => setReminders({ pauseWhenGoalMet })}
              />
              <SwitchRow
                title="Remind more often while fasting"
                hint={`Every ${formatShortDuration(fastingIntervalMin(reminders.intervalMin) * MINUTE)} during a fast, to help with hunger`}
                value={reminders.moreWhileFasting}
                onChange={(moreWhileFasting) => setReminders({ moreWhileFasting })}
              />
              <Text style={[styles.help, { marginTop: spacing(3) }]}>
                {reminders.enabled ? `${slots.length} reminders a day` : 'Off'} · {formatHour(reminders.startHour)} to{' '}
                {formatHour(reminders.endHour)}
              </Text>
              {reminders.enabled && (
                <View style={styles.status}>
                  <Ionicons
                    name={pausedToday ? 'checkmark-circle' : 'notifications-outline'}
                    size={16}
                    color={colors.water}
                  />
                  <Text style={styles.statusText}>
                    {pausedToday ? 'Goal reached: reminders paused for today. ' : ''}
                    {next
                      ? `Next reminder ${formatDayAndClock(next.at, now).replace('Tomorrow', 'tomorrow')}${next.fasting ? ' (fasting)' : ''}`
                      : 'No reminders coming up'}
                  </Text>
                </View>
              )}
            </>
          )}
        </Card>

        <Card>
          <SectionTitle>Today's log</SectionTitle>
          {todayLogs.length === 0 ? (
            <Text style={styles.help}>No water logged yet today. Tap "1 cup" to add one.</Text>
          ) : (
            [...todayLogs].reverse().map((log) => (
              <View key={log.id} style={styles.logRow}>
                <Ionicons name="water" size={18} color={colors.water} />
                <Text style={styles.logText}>{log.ml} ml</Text>
                <Text style={styles.logTime}>{formatClock(log.at)}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${log.ml} ml at ${formatClock(log.at)}`}
                  hitSlop={10}
                  onPress={() => water.removeLog(log.id)}
                >
                  <Ionicons name="close" size={18} color={colors.muted} />
                </Pressable>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function SwitchRow({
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
    <View style={styles.switchRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingLabel}>{title}</Text>
        <Text style={styles.switchHint}>{hint}</Text>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.water, false: colors.track }}
      />
    </View>
  );
}

/** Body weight field with a suggested daily goal (about 33 ml per kg). */
function WeightGoal() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { weightKg, setWeightKg, goalMl, setGoalMl } = useWater();
  const [text, setText] = useState(weightKg ? String(weightKg) : '');
  const suggested = weightKg ? suggestedGoalMl(weightKg) : null;

  const onChangeText = (value: string) => {
    const clean = value.replace(/[^0-9.]/g, '');
    setText(clean);
    const kg = parseFloat(clean);
    setWeightKg(kg >= 30 && kg <= 300 ? kg : null);
  };

  return (
    <View style={{ marginTop: spacing(4) }}>
      <View style={styles.settingRow}>
        <Text style={styles.settingLabel}>Your weight</Text>
        <View style={styles.weightField}>
          <TextInput
            accessibilityLabel="Your weight in kilograms"
            value={text}
            onChangeText={onChangeText}
            keyboardType="decimal-pad"
            placeholder="e.g. 65"
            placeholderTextColor={colors.muted}
            maxLength={5}
            style={styles.weightInput}
          />
          <Text style={styles.weightUnit}>kg</Text>
        </View>
      </View>
      {suggested != null && (
        <View style={styles.suggestion}>
          <Text style={styles.suggestionText}>
            Suggested goal: <Text style={styles.suggestionValue}>{(suggested / 1000).toFixed(2).replace(/\.?0+$/, '')} L</Text>
            {'\n'}About 33 ml per kg. Drink more in hot weather or when active.
          </Text>
          {suggested !== goalMl ? (
            <Button label="Use" color={colors.water} onPress={() => setGoalMl(suggested)} style={styles.useBtn} />
          ) : (
            <Ionicons name="checkmark-circle" size={22} color={colors.water} />
          )}
        </View>
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(3), marginTop: spacing(4) },
  switchHint: { fontSize: 12, color: colors.muted, marginTop: 2 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(2),
    backgroundColor: colors.waterSoft,
    borderRadius: radius.md,
    padding: spacing(3),
  },
  statusText: { flex: 1, fontSize: 13, color: colors.text },
  weightField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing(3),
  },
  weightInput: { width: 64, paddingVertical: spacing(2), fontSize: 16, fontWeight: '700', color: colors.text, textAlign: 'right' },
  weightUnit: { fontSize: 14, color: colors.muted, marginLeft: spacing(1) },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(3),
    marginTop: spacing(3),
    backgroundColor: colors.waterSoft,
    borderRadius: radius.md,
    padding: spacing(3),
  },
  suggestionText: { flex: 1, fontSize: 12, color: colors.muted, lineHeight: 18 },
  suggestionValue: { fontSize: 14, fontWeight: '700', color: colors.text },
  useBtn: { paddingVertical: spacing(2), paddingHorizontal: spacing(4) },
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing(5), gap: spacing(4), paddingBottom: spacing(10) },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: 2 },
  center: { alignItems: 'center', gap: spacing(4) },
  big: { fontSize: 34, fontWeight: '800', color: colors.text, marginTop: spacing(1) },
  sub: { fontSize: 14, color: colors.muted },
  cups: { fontSize: 15, fontWeight: '700', color: colors.water, marginTop: spacing(2) },
  reached: { fontSize: 15, fontWeight: '700', color: colors.primary },
  cupGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing(2) },
  cupIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', gap: spacing(2), alignSelf: 'stretch' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing(4),
  },
  settingLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  help: { fontSize: 13, color: colors.muted, marginBottom: spacing(2) },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(3), paddingVertical: spacing(2) },
  logText: { fontSize: 15, fontWeight: '600', color: colors.text, flex: 1 },
  logTime: { fontSize: 13, color: colors.muted },
}));
