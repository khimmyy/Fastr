import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { radius, spacing } from '../lib/theme';
import { createStyles, useTheme } from '../state/ThemeContext';
import { FastingStage, stageById, stageRange, STAGES } from '../lib/stages';

/**
 * Learn cards for each fasting stage. Opened from the timer with
 * `?stage=<id>` (the card to open) and `?current=<id>` (the stage the
 * person's fast is in now, marked "You are here").
 */
export default function LearnScreen() {
  const styles = useStyles();
  const params = useLocalSearchParams<{ stage?: string; current?: string }>();
  const current = stageById(params.current)?.id;
  const [openId, setOpenId] = useState(stageById(params.stage)?.id ?? current ?? STAGES[0].id);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.intro}>
        What tends to happen in your body as a fast goes on. Tap a stage to read more.
      </Text>

      {STAGES.map((stage, i) => (
        <StageCard
          key={stage.id}
          stage={stage}
          isOpen={openId === stage.id}
          isCurrent={current === stage.id}
          isLast={i === STAGES.length - 1}
          onPress={() => setOpenId(stage.id)}
        />
      ))}

      <Text style={styles.disclaimer}>
        This is general information, not medical advice. Timing varies from person to person, depending on your last
        meal, activity and health. If you feel unwell, end your fast.
      </Text>
    </ScrollView>
  );
}

type CardProps = {
  stage: FastingStage;
  isOpen: boolean;
  isCurrent: boolean;
  isLast: boolean;
  onPress: () => void;
};

function StageCard({ stage, isOpen, isCurrent, isLast, onPress }: CardProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {/* Timeline: a dot per stage joined by a line. */}
      <View style={styles.rail}>
        <View style={[styles.dot, isCurrent && styles.dotCurrent]}>
          <Ionicons name={stage.icon} size={16} color={isCurrent ? colors.onPrimary : colors.primary} />
        </View>
        {!isLast && <View style={styles.line} />}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        accessibilityLabel={`${stage.title}, ${stageRange(stage)}${isCurrent ? ', you are here' : ''}`}
        onPress={onPress}
        style={[styles.card, isOpen && styles.cardOpen]}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.range}>{stageRange(stage)}</Text>
            <Text style={styles.title}>{stage.title}</Text>
          </View>
          {isCurrent && (
            <View style={styles.hereBadge}>
              <Text style={styles.hereText}>You are here</Text>
            </View>
          )}
          <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
        </View>
        <Text style={styles.summary}>{stage.summary}</Text>

        {isOpen && (
          <View style={styles.details}>
            <Section title="What's happening" text={stage.whatHappens} />
            <Section title="How you may feel" text={stage.howYouMayFeel} />
            <Text style={styles.sectionTitle}>Tips</Text>
            {stage.tips.map((tip) => (
              <View key={tip} style={styles.tip}>
                <Ionicons name="checkmark-circle" size={16} color={colors.primary} style={{ marginTop: 1 }} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        )}
      </Pressable>
    </View>
  );
}

function Section({ title, text }: { title: string; text: string }) {
  const styles = useStyles();
  return (
    <View style={{ marginBottom: spacing(3) }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.body}>{text}</Text>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  content: { padding: spacing(5), paddingBottom: spacing(12) },
  intro: { fontSize: 14, color: colors.muted, marginBottom: spacing(4) },
  row: { flexDirection: 'row', gap: spacing(3) },
  rail: { alignItems: 'center', width: 32 },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing(3),
  },
  dotCurrent: { backgroundColor: colors.primary },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: spacing(1) },
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing(4),
    marginBottom: spacing(3),
  },
  cardOpen: { borderColor: colors.primary },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing(2) },
  range: { fontSize: 12, fontWeight: '700', color: colors.primary, textTransform: 'uppercase' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 2 },
  hereBadge: {
    backgroundColor: colors.primarySoft,
    paddingVertical: 2,
    paddingHorizontal: spacing(2),
    borderRadius: radius.pill,
  },
  hereText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  summary: { fontSize: 13, color: colors.muted, marginTop: spacing(1) },
  details: { marginTop: spacing(4), paddingTop: spacing(4), borderTopWidth: 1, borderTopColor: colors.border },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: spacing(1) },
  body: { fontSize: 14, color: colors.text, lineHeight: 20 },
  tip: { flexDirection: 'row', gap: spacing(2), marginBottom: spacing(2) },
  tipText: { flex: 1, fontSize: 14, color: colors.text, lineHeight: 20 },
  disclaimer: { fontSize: 12, color: colors.muted, textAlign: 'center', lineHeight: 18, marginTop: spacing(3) },
}));
