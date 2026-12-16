import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TimePicker } from '../components/TimePicker';
import { Button, Card, Chip, SectionTitle } from '../components/ui';
import {
  eatingWindowHours,
  Experience,
  EXPERIENCE_OPTIONS,
  Goal,
  GOAL_OPTIONS,
  recommendPlan,
} from '../lib/plans';
import { radius, spacing } from '../lib/theme';
import { createStyles, useTheme } from '../state/ThemeContext';
import { atMinutes, formatDayAndClock, HOUR } from '../lib/time';
import { useFasting } from '../state/FastingContext';

export default function PersonalizeScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { profile, saveProfile } = useFasting();
  const [experience, setExperience] = useState<Experience>(profile?.experience ?? 'beginner');
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? 'health');
  const [lastMealMinutes, setLastMealMinutes] = useState(profile?.lastMealMinutes ?? 20 * 60);

  const plan = recommendPlan(experience, goal);
  const start = atMinutes(lastMealMinutes);
  const end = start + plan.fastHours * HOUR;
  const eating = eatingWindowHours(plan.fastHours);

  const apply = () => {
    saveProfile({ experience, goal, lastMealMinutes }, plan.id);
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <SectionTitle>How experienced are you with fasting?</SectionTitle>
        <View style={{ gap: spacing(2) }}>
          {EXPERIENCE_OPTIONS.map((o) => (
            <Option
              key={o.id}
              label={o.label}
              hint={o.hint}
              selected={experience === o.id}
              onPress={() => setExperience(o.id)}
            />
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle>What's your main goal?</SectionTitle>
        <View style={styles.wrap}>
          {GOAL_OPTIONS.map((o) => (
            <Chip key={o.id} label={o.label} selected={goal === o.id} onPress={() => setGoal(o.id)} />
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle>When do you usually finish your last meal?</SectionTitle>
        <Text style={styles.help}>Your fast will start from this time.</Text>
        <TimePicker value={lastMealMinutes} onChange={setLastMealMinutes} />
      </Card>

      <Card style={styles.result}>
        <Text style={styles.resultLabel}>Recommended for you</Text>
        <Text style={styles.resultPlan}>{plan.label}</Text>
        <Text style={styles.resultDesc}>
          {plan.fastHours}h fast{eating ? ` · ${eating}h eating window` : ''}
        </Text>
        <View style={styles.resultTimes}>
          <Ionicons name="moon-outline" size={16} color={colors.primary} />
          <Text style={styles.resultTime}>Start fasting: {formatDayAndClock(start, start)}</Text>
        </View>
        <View style={styles.resultTimes}>
          <Ionicons name="restaurant-outline" size={16} color={colors.primary} />
          <Text style={styles.resultTime}>Eat again: {formatDayAndClock(end, start)}</Text>
        </View>
        <Button label="Use this plan" icon="checkmark" onPress={apply} style={{ marginTop: spacing(4), alignSelf: 'stretch' }} />
      </Card>

      <Text style={styles.disclaimer}>
        Fasting is not right for everyone. If you are pregnant, breastfeeding, diabetic, have a history of eating
        disorders, or take medication, talk to a healthcare professional first.
      </Text>
    </ScrollView>
  );
}

function Option({ label, hint, selected, onPress }: { label: string; hint: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <Ionicons
        name={selected ? 'radio-button-on' : 'radio-button-off'}
        size={22}
        color={selected ? colors.primary : colors.muted}
      />
      <View>
        <Text style={styles.optionLabel}>{label}</Text>
        <Text style={styles.optionHint}>{hint}</Text>
      </View>
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  content: { padding: spacing(5), gap: spacing(4), paddingBottom: spacing(12) },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) },
  help: { fontSize: 13, color: colors.muted, marginTop: -spacing(2), marginBottom: spacing(3) },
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
  result: { alignItems: 'center', backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  resultLabel: { fontSize: 13, fontWeight: '700', color: colors.primary, textTransform: 'uppercase' },
  resultPlan: { fontSize: 44, fontWeight: '800', color: colors.text, marginVertical: spacing(1) },
  resultDesc: { fontSize: 15, color: colors.muted, marginBottom: spacing(3) },
  resultTimes: { flexDirection: 'row', alignItems: 'center', gap: spacing(2), marginTop: spacing(1) },
  resultTime: { fontSize: 15, fontWeight: '600', color: colors.text },
  disclaimer: { fontSize: 12, color: colors.muted, textAlign: 'center', lineHeight: 18 },
}));
