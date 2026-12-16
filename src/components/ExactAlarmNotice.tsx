import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';

import {
  canScheduleExactAlarms,
  requestExactAlarms,
  rescheduleAllNotifications,
} from '../lib/notifications';
import { radius, spacing } from '../lib/theme';
import { createStyles, useTheme } from '../state/ThemeContext';
import { Button } from './ui';

/**
 * Android only. Shown while reminders are on but Android only lets Fastr schedule
 * approximate alarms, which can arrive late or only once the app is opened.
 * "Allow" opens the "Alarms & reminders" settings screen.
 */
export function ExactAlarmNotice({ remindersOn, color: colorProp }: { remindersOn: boolean; color?: string }) {
  const { colors } = useTheme();
  const color = colorProp ?? colors.primary;
  const styles = useStyles();
  const [allowed, setAllowed] = useState(true);

  const check = useCallback(async () => {
    const ok = await canScheduleExactAlarms();
    setAllowed((was) => {
      // Notifications scheduled before the permission stay approximate: schedule them again.
      if (ok && !was) rescheduleAllNotifications();
      return ok;
    });
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    check();
    // The user may change the setting outside the app, so check again on return.
    const sub = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => sub.remove();
  }, [check]);

  if (Platform.OS !== 'android' || allowed || !remindersOn) return null;

  const allow = async () => {
    await requestExactAlarms();
    await check();
  };

  return (
    <View style={[styles.box, { borderColor: color }]}>
      <View style={styles.header}>
        <Ionicons name="alarm-outline" size={20} color={color} />
        <Text style={styles.title}>Reminders may arrive late</Text>
      </View>
      <Text style={styles.body}>
        Allow Fastr to set alarms and reminders so notifications arrive on time, even when the app is closed.
      </Text>
      <Button label="Allow alarms & reminders" color={color} onPress={allow} style={{ marginTop: spacing(3) }} />
      <Text style={styles.hint}>
        Still late? In your phone's settings, set Fastr's battery usage to Unrestricted.
      </Text>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  box: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: spacing(4),
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing(2) },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  body: { fontSize: 14, color: colors.text, marginTop: spacing(2), lineHeight: 20 },
  hint: { fontSize: 12, color: colors.muted, marginTop: spacing(3), textAlign: 'center' },
}));
