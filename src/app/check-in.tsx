import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Chip } from '../components/ui';
import {
  CheckIn,
  Energy,
  ENERGY_OPTIONS,
  Feeling,
  FEELING_OPTIONS,
  Hunger,
  HUNGER_OPTIONS,
  reachedGoal,
  suggestPlan,
} from '../lib/checkIn';
import { CUSTOM_PLAN_ID } from '../lib/plans';
import { colors, radius, spacing } from '../lib/theme';
import { formatShortDuration } from '../lib/time';
import { useFasting } from '../state/FastingContext';

/**
 * Post-fast check-in, opened with `?id=<fast id>` when a fast ends or from the
 * Fast screen. Three quick questions, then a plan suggestion from recent check-ins.
 */
export default function CheckInScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const fasting = useFasting();
  const fast = fasting.history.find((f) => f.id === id) ?? fasting.history[0];

  const [hunger, setHunger] = useState<Hunger | null>(fast?.checkIn?.hunger ?? null);
  const [energy, setEnergy] = useState<Energy | null>(fast?.checkIn?.energy ?? null);
  const [feeling, setFeeling] = useState<Feeling | null>(fast?.checkIn?.feeling ?? null);
  const [saved, setSaved] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!fast) {
    return (
      <View style={styles.empty}>
        <Text style={styles.help}>Finish a fast to check in on how it went.</Text>
        <Button label="Close" onPress={close} style={{ marginTop: spacing(4) }} />
      </View>
    );
  }

  const duration = fast.endAt - fast.startAt;
  const reached = reachedGoal(fast);
  const complete = hunger != null && energy != null && feeling != null;

  const save = () => {
    if (!complete) return;
    const checkIn: CheckIn = { hunger, energy, feeling, at: Date.now() };
    fasting.saveCheckIn(fast.id, checkIn);
    setSaved(true);
  };

  const skip = () => {
    fasting.skipCheckIn(fast.id);
    close();
  };

  if (saved) {
    // Include the answers just saved: state updates may not have reached `history` yet.
    const history = fasting.history.map((f) =>
      f.id === fast.id ? { ...f, checkIn: { hunger: hunger!, energy: energy!, feeling: feeling!, at: Date.now() } } : f,
    );
    return <Suggestion history={history} goalHours={fast.goalHours} onDone={close} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.summary}>
        <Ionicons
          name={reached ? 'checkmark-circle' : 'time-outline'}
          size={28}
          color={reached ? colors.primary : colors.accent}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.summaryTitle}>
            {reached ? 'Nice work!' : 'Every fast counts'} You fasted {formatShortDuration(duration)}.
          </Text>
          <Text style={styles.help}>
            Goal: {fast.goalHours}h. A few quick answers help us suggest the right plan for you.
          </Text>
        </View>
      </View>

      <Question title="How hungry were you?">
        {HUNGER_OPTIONS.map((o) => (
          <Chip key={o.value} label={o.label} selected={hunger === o.value} onPress={() => setHunger(o.value)} />
        ))}
      </Question>
      <Question title="How was your energy?">
        {ENERGY_OPTIONS.map((o) => (
          <Chip key={o.value} label={o.label} selected={energy === o.value} onPress={() => setEnergy(o.value)} />
        ))}
      </Question>
      <Question title="Overall, how did it feel?">
        {FEELING_OPTIONS.map((o) => (
          <Chip key={o.value} label={o.label} selected={feeling === o.value} onPress={() => setFeeling(o.value)} />
        ))}
      </Question>

      <Button label="Save check-in" icon="checkmark" disabled={!complete} onPress={save} />
      <Pressable accessibilityRole="button" onPress={skip} style={styles.skip}>
        <Text style={styles.skipText}>Skip this time</Text>
      </Pressable>
    </ScrollView>
  );
}

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <Text style={styles.question}>{title}</Text>
      <View style={styles.options}>{children}</View>
    </Card>
  );
}

function Suggestion({
  history,
  goalHours,
  onDone,
}: {
  history: ReturnType<typeof useFasting>['history'];
  goalHours: number;
  onDone: () => void;
}) {
  const { profile, planId, selectedPlan, selectPlan } = useFasting();
  const suggestion = suggestPlan(history, goalHours, profile?.experience);
  const currentLabel = planId === CUSTOM_PLAN_ID || !selectedPlan ? `${goalHours}h` : selectedPlan.label;

  const icon =
    suggestion?.kind === 'easier' ? 'leaf-outline' : suggestion?.kind === 'harder' ? 'trending-up' : 'thumbs-up-outline';

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.thanks}>
        <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
        <Text style={styles.thanksText}>Check-in saved</Text>
      </View>

      {suggestion && (
        <Card>
          <View style={styles.suggestionHeader}>
            <View style={styles.suggestionIcon}>
              <Ionicons name={icon} size={22} color={colors.primary} />
            </View>
            <Text style={styles.suggestionTitle}>{suggestion.title}</Text>
          </View>
          <Text style={styles.body}>{suggestion.message}</Text>
          <Text style={styles.basedOn}>
            Based on your last {suggestion.basedOn} check-in{suggestion.basedOn === 1 ? '' : 's'} at {goalHours}h.
          </Text>

          {suggestion.plan ? (
            <View style={{ gap: spacing(3), marginTop: spacing(4) }}>
              <Button
                label={`Switch to ${suggestion.plan.label}`}
                icon={suggestion.kind === 'easier' ? 'arrow-down' : 'arrow-up'}
                onPress={() => {
                  selectPlan(suggestion.plan!.id);
                  onDone();
                }}
              />
              <Button variant="secondary" label={`Keep ${currentLabel}`} onPress={onDone} />
            </View>
          ) : (
            <Button label="Done" onPress={onDone} style={{ marginTop: spacing(4) }} />
          )}
        </Card>
      )}

      <Text style={styles.disclaimer}>
        Suggestions are general guidance, not medical advice. If you feel dizzy, faint or unwell while fasting, stop
        and eat.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing(5), gap: spacing(4), paddingBottom: spacing(10) },
  empty: { flex: 1, padding: spacing(5), justifyContent: 'center' },
  summary: { flexDirection: 'row', gap: spacing(3), alignItems: 'flex-start' },
  summaryTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  help: { fontSize: 14, color: colors.muted, marginTop: spacing(1), lineHeight: 20 },
  question: { fontSize: 16, fontWeight: '700', color: colors.text },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2), marginTop: spacing(3) },
  skip: { alignSelf: 'center', padding: spacing(2) },
  skipText: { fontSize: 14, color: colors.muted, fontWeight: '600' },
  thanks: { flexDirection: 'row', alignItems: 'center', gap: spacing(2) },
  thanksText: { fontSize: 16, fontWeight: '700', color: colors.text },
  suggestionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing(3) },
  suggestionIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionTitle: { flex: 1, fontSize: 18, fontWeight: '800', color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 22, marginTop: spacing(3) },
  basedOn: { fontSize: 12, color: colors.muted, marginTop: spacing(2) },
  disclaimer: { fontSize: 12, color: colors.muted, textAlign: 'center', lineHeight: 18 },
});
