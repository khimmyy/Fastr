import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { Button, Card } from '../components/ui';
import { isCompleted } from '../lib/stats';
import { radius, spacing } from '../lib/theme';
import { formatClock, formatShortDuration } from '../lib/time';
import { NOTE_MAX_LENGTH, useFasting } from '../state/FastingContext';
import { createStyles, useTheme } from '../state/ThemeContext';

/** Write or edit the note on one fast, opened with `?id=<fast id>`. */
export default function FastNoteScreen() {
  const { colors, scheme } = useTheme();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { history, saveNote } = useFasting();
  const fast = history.find((f) => f.id === id);
  const [text, setText] = useState(fast?.note ?? '');

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!fast) {
    return (
      <View style={styles.empty}>
        <Text style={styles.muted}>This fast is no longer in your history.</Text>
        <Button label="Close" onPress={close} style={{ marginTop: spacing(4) }} />
      </View>
    );
  }

  const done = isCompleted(fast);
  const date = new Date(fast.startAt).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const changed = text.trim() !== (fast.note ?? '');

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.summary}>
        <Ionicons
          name={done ? 'checkmark-circle' : 'ellipse-outline'}
          size={24}
          color={done ? colors.primary : colors.muted}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.summaryTitle}>
            {formatShortDuration(fast.endAt - fast.startAt)} <Text style={styles.muted}>/ {fast.goalHours}h goal</Text>
          </Text>
          <Text style={styles.muted}>
            {date} · {formatClock(fast.startAt)} – {formatClock(fast.endAt)}
          </Text>
        </View>
      </View>

      <Card>
        <Text style={styles.label}>Note</Text>
        <TextInput
          accessibilityLabel="Note about this fast"
          value={text}
          onChangeText={setText}
          placeholder="How did it go? What helped, what made it hard?"
          placeholderTextColor={colors.muted}
          multiline
          maxLength={NOTE_MAX_LENGTH}
          keyboardAppearance={scheme}
          autoFocus={!fast.note}
          style={styles.input}
          textAlignVertical="top"
        />
        <Text style={styles.count}>
          {text.length} / {NOTE_MAX_LENGTH}
        </Text>
      </Card>

      <Button
        label="Save note"
        icon="checkmark"
        disabled={!changed}
        onPress={() => {
          saveNote(fast.id, text);
          close();
        }}
      />
      {fast.note ? (
        <Button
          label="Delete note"
          variant="secondary"
          color={colors.danger}
          icon="trash-outline"
          onPress={() => {
            saveNote(fast.id, '');
            close();
          }}
        />
      ) : null}
    </ScrollView>
  );
}

const useStyles = createStyles((colors) => ({
  content: { padding: spacing(5), gap: spacing(4), paddingBottom: spacing(10) },
  empty: { flex: 1, padding: spacing(5), justifyContent: 'center' },
  summary: { flexDirection: 'row', gap: spacing(3), alignItems: 'center' },
  summaryTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.muted, fontWeight: '400' },
  label: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: spacing(2) },
  input: {
    minHeight: 140,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing(3),
    fontSize: 15,
    lineHeight: 21,
    color: colors.text,
    backgroundColor: colors.background,
  },
  count: { fontSize: 12, color: colors.muted, textAlign: 'right', marginTop: spacing(1) },
}));
