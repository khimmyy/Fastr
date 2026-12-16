import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card, Chip } from '../components/ui';
import {
  FAST_LENGTHS,
  FastLength,
  fastLengthFor,
  guideFor,
  MealIdea,
  mealsFor,
  MealTag,
  TAG_LABELS,
} from '../lib/meals';
import { radius, spacing } from '../lib/theme';
import { createStyles, useTheme } from '../state/ThemeContext';
import { formatShortDuration, HOUR } from '../lib/time';
import { useFasting } from '../state/FastingContext';

/**
 * Breaking-fast meal ideas. Opened with `?hours=<fast length>`; without it, uses
 * the latest fast, or the current goal if there is none.
 */
export default function MealsScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const params = useLocalSearchParams<{ hours?: string }>();
  const { history, goalHours } = useFasting();
  const latest = history[0];
  const paramHours = Number(params.hours);
  const hours =
    Number.isFinite(paramHours) && paramHours > 0
      ? paramHours
      : latest
        ? (latest.endAt - latest.startAt) / HOUR
        : goalHours;

  const [length, setLength] = useState<FastLength>(fastLengthFor(hours));
  const [tag, setTag] = useState<MealTag | null>(null);
  const guide = guideFor(length);
  const meals = mealsFor(length, tag);
  const isOwn = length === fastLengthFor(hours);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.wrap}>
        {FAST_LENGTHS.map((g) => (
          <Chip
            key={g.id}
            label={g.label}
            selected={length === g.id}
            onPress={() => {
              setLength(g.id);
              setTag(null);
            }}
          />
        ))}
      </View>

      <Card style={styles.guide}>
        <Text style={styles.guideTitle}>
          {isOwn ? `After your ${formatShortDuration(hours * HOUR)} fast` : `After a ${guide.title}`}
        </Text>
        <View style={styles.firstStep}>
          <Ionicons name="water-outline" size={18} color={colors.primary} />
          <Text style={styles.firstStepText}>{guide.firstStep}</Text>
        </View>
        {guide.tips.map((tip) => (
          <View key={tip} style={styles.tip}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ))}
        {guide.caution && (
          <View style={styles.caution}>
            <Ionicons name="warning-outline" size={18} color={colors.danger} />
            <Text style={styles.cautionText}>{guide.caution}</Text>
          </View>
        )}
      </Card>

      <View>
        <Text style={styles.section}>Meal ideas</Text>
        <View style={styles.wrap}>
          <Chip label="All" selected={tag === null} onPress={() => setTag(null)} />
          {(Object.keys(TAG_LABELS) as MealTag[])
            .filter((t) => mealsFor(length, t).length > 0)
            .map((t) => (
              <Chip key={t} label={TAG_LABELS[t]} selected={tag === t} onPress={() => setTag(tag === t ? null : t)} />
            ))}
        </View>
      </View>

      {meals.map((m) => (
        <MealCard key={m.id} meal={m} />
      ))}

      <Text style={styles.disclaimer}>
        General ideas, not medical or nutrition advice. If you have diabetes, take medication, or have a history of
        eating disorders, ask your doctor how to break a fast safely.
      </Text>
    </ScrollView>
  );
}

function MealCard({ meal }: { meal: MealIdea }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Card>
      <View style={styles.mealHeader}>
        <View style={styles.mealIcon}>
          <Ionicons name={meal.icon} size={20} color={colors.primary} />
        </View>
        <Text style={styles.mealName}>{meal.name}</Text>
      </View>
      <Text style={styles.mealDesc}>{meal.description}</Text>
      <Text style={styles.mealWhy}>
        <Text style={{ fontWeight: '700' }}>Why it helps: </Text>
        {meal.why}
      </Text>
      <View style={styles.tags}>
        {meal.tags.map((t) => (
          <Text key={t} style={styles.tag}>
            {TAG_LABELS[t]}
          </Text>
        ))}
      </View>
    </Card>
  );
}

const useStyles = createStyles((colors) => ({
  content: { padding: spacing(5), gap: spacing(4), paddingBottom: spacing(10) },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) },
  guide: { backgroundColor: colors.primarySoft, gap: spacing(2) },
  guideTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  firstStep: { flexDirection: 'row', gap: spacing(2), alignItems: 'flex-start' },
  firstStepText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text, lineHeight: 21 },
  tip: { flexDirection: 'row', gap: spacing(2) },
  bullet: { fontSize: 14, color: colors.primary, lineHeight: 20 },
  tipText: { flex: 1, fontSize: 14, color: colors.text, lineHeight: 20 },
  caution: {
    flexDirection: 'row',
    gap: spacing(2),
    marginTop: spacing(1),
    padding: spacing(3),
    borderRadius: radius.sm,
    backgroundColor: colors.card,
  },
  cautionText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 19 },
  section: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: spacing(3) },
  mealHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing(3) },
  mealIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealName: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  mealDesc: { fontSize: 14, color: colors.text, lineHeight: 20, marginTop: spacing(3) },
  mealWhy: { fontSize: 13, color: colors.muted, lineHeight: 19, marginTop: spacing(2) },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(1.5), marginTop: spacing(3) },
  tag: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing(2),
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  disclaimer: { fontSize: 12, color: colors.muted, textAlign: 'center', lineHeight: 18 },
}));
