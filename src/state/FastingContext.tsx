import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { CheckIn } from '../lib/checkIn';
import { cancelNotification, onRescheduleNotifications, scheduleAt } from '../lib/notifications';
import { CUSTOM_PLAN_ID, eatingWindowHours, Plan, PLANS, Profile } from '../lib/plans';
import { usePersistentState } from '../lib/storage';
import { formatClock, formatShortDuration, HOUR, MINUTE } from '../lib/time';

export type ActiveFast = { startAt: number; goalHours: number };
export type FastRecord = {
  id: string;
  startAt: number;
  endAt: number;
  goalHours: number;
  /** How the fast felt, answered after it ended. */
  checkIn?: CheckIn;
  /** The person chose not to answer the check-in for this fast. */
  checkInSkipped?: boolean;
  /** Free-text note about the fast. */
  note?: string;
};

export const NOTE_MAX_LENGTH = 500;
/** The eating window that opened when the last fast ended. */
export type EatingWindow = { startAt: number; endAt: number };

export type FastReminderSettings = {
  /** Heads-up before the fasting goal is reached. */
  beforeFastEnds: boolean;
  /** Heads-up before the eating window closes, plus a nudge when it closes. */
  beforeWindowCloses: boolean;
  /** How long before each event to remind, in minutes. */
  leadMin: number;
};

type FastingData = {
  planId: string;
  customHours: number;
  active: ActiveFast | null;
  eatingWindow: EatingWindow | null;
  history: FastRecord[];
  profile: Profile | null;
  reminders: FastReminderSettings;
};

const DEFAULTS: FastingData = {
  planId: '16:8',
  customHours: 16,
  active: null,
  eatingWindow: null,
  history: [],
  profile: null,
  reminders: { beforeFastEnds: true, beforeWindowCloses: true, leadMin: 30 },
};

const IDS = {
  start: 'fast-start',
  end: 'fast-end',
  endingSoon: 'fast-ending-soon',
  windowClosingSoon: 'eat-closing-soon',
  windowClosed: 'eat-closed',
};

/** Enough for a year of daily fasts, for streaks and stats. */
const HISTORY_LIMIT = 400;

type FastingContextValue = FastingData & {
  hydrated: boolean;
  /** Fasting goal in hours for the currently selected plan. */
  goalHours: number;
  selectedPlan: Plan | null;
  selectPlan: (planId: string) => void;
  setCustomHours: (hours: number) => void;
  /** Start now, back-date, or schedule a fast for later. */
  startFast: (startAt: number) => void;
  /** End (or cancel, if it has not started yet) the active fast. Returns the saved fast's id, or null if cancelled. */
  endFast: () => string | null;
  /** Saves the post-fast check-in for a fast in history. */
  saveCheckIn: (fastId: string, checkIn: CheckIn) => void;
  /** Marks a fast's check-in as skipped so it is not asked again. */
  skipCheckIn: (fastId: string) => void;
  /** Sets a fast's note; an empty note removes it. */
  saveNote: (fastId: string, note: string) => void;
  /** The latest fast, if it ended in the last 24 hours and has no check-in yet. */
  pendingCheckIn: FastRecord | null;
  saveProfile: (profile: Profile, planId: string) => void;
  updateReminders: (patch: Partial<FastReminderSettings>) => void;
};

const FastingContext = createContext<FastingContextValue | null>(null);

/**
 * Brings every fasting notification in line with the current state: each one is
 * cancelled, then scheduled again only if it applies and is still in the future.
 */
async function syncNotifications({ active, eatingWindow, reminders }: FastingData) {
  await Promise.all(Object.values(IDS).map(cancelNotification));
  const lead = reminders.leadMin * MINUTE;
  const leadText = formatShortDuration(lead);

  if (active) {
    const goalAt = active.startAt + active.goalHours * HOUR;
    await scheduleAt(IDS.start, active.startAt, 'Your fast has started', `Goal: ${active.goalHours} hours. You've got this!`);
    if (reminders.beforeFastEnds) {
      await scheduleAt(
        IDS.endingSoon,
        goalAt - lead,
        `${leadText} left in your fast`,
        `Your eating window opens at ${formatClock(goalAt)}. Almost there!`,
      );
    }
    await scheduleAt(IDS.end, goalAt, 'Fasting goal reached 🎉', `You completed your ${active.goalHours}-hour fast.`);
  } else if (eatingWindow && reminders.beforeWindowCloses) {
    await scheduleAt(
      IDS.windowClosingSoon,
      eatingWindow.endAt - lead,
      `Eating window closes in ${leadText}`,
      `Finish your last meal by ${formatClock(eatingWindow.endAt)}.`,
    );
    await scheduleAt(
      IDS.windowClosed,
      eatingWindow.endAt,
      'Eating window closed',
      'Time to start your next fast. Open Fastr to start the timer.',
    );
  }
}

export function FastingProvider({ children }: { children: ReactNode }) {
  const [data, setData, hydrated] = usePersistentState<FastingData>('fasting:v1', DEFAULTS);
  // Bumped when notifications must be scheduled again (e.g. exact alarms were just allowed).
  const [syncKey, setSyncKey] = useState(0);
  useEffect(() => onRescheduleNotifications(() => setSyncKey((k) => k + 1)), []);

  const selectedPlan = PLANS.find((p) => p.id === data.planId) ?? null;
  const goalHours = data.planId === CUSTOM_PLAN_ID ? data.customHours : selectedPlan?.fastHours ?? 16;

  // Keep scheduled notifications in step with the fast, eating window and settings.
  useEffect(() => {
    if (!hydrated) return;
    syncNotifications(data).catch(() => {});
    // Only the fast, eating window and reminder settings affect notifications.
  }, [hydrated, data.active, data.eatingWindow, data.reminders, syncKey]);

  const selectPlan = useCallback(
    (planId: string) => setData((d) => ({ ...d, planId })),
    [setData],
  );

  const setCustomHours = useCallback(
    (customHours: number) => setData((d) => ({ ...d, customHours })),
    [setData],
  );

  const startFast = useCallback(
    (startAt: number) => setData((d) => ({ ...d, active: { startAt, goalHours }, eatingWindow: null })),
    [goalHours, setData],
  );

  const endFast = useCallback(() => {
    const now = Date.now();
    const id = data.active && data.active.startAt <= now ? String(now) : null;
    setData((d) => {
      if (!d.active) return d;
      const started = d.active.startAt <= now;
      if (!started) return { ...d, active: null };
      const history = [
        { id: id ?? String(now), startAt: d.active.startAt, endAt: now, goalHours: d.active.goalHours },
        ...d.history,
      ].slice(0, HISTORY_LIMIT);
      // The eating window opens now and lasts what the day has left (24h minus the goal).
      const windowHours = eatingWindowHours(d.active.goalHours);
      const eatingWindow = windowHours ? { startAt: now, endAt: now + windowHours * HOUR } : null;
      return { ...d, active: null, history, eatingWindow };
    });
    return id;
  }, [data.active, setData]);

  const updateFast = useCallback(
    (fastId: string, patch: Partial<FastRecord>) =>
      setData((d) => ({ ...d, history: d.history.map((f) => (f.id === fastId ? { ...f, ...patch } : f)) })),
    [setData],
  );
  const saveCheckIn = useCallback(
    (fastId: string, checkIn: CheckIn) => updateFast(fastId, { checkIn, checkInSkipped: false }),
    [updateFast],
  );
  const skipCheckIn = useCallback((fastId: string) => updateFast(fastId, { checkInSkipped: true }), [updateFast]);
  const saveNote = useCallback(
    (fastId: string, note: string) => {
      const text = note.trim().slice(0, NOTE_MAX_LENGTH);
      updateFast(fastId, { note: text || undefined });
    },
    [updateFast],
  );

  const latest = data.history[0];
  const pendingCheckIn =
    latest && !latest.checkIn && !latest.checkInSkipped && Date.now() - latest.endAt < 24 * HOUR ? latest : null;

  const saveProfile = useCallback(
    (profile: Profile, planId: string) => setData((d) => ({ ...d, profile, planId })),
    [setData],
  );

  const updateReminders = useCallback(
    (patch: Partial<FastReminderSettings>) => setData((d) => ({ ...d, reminders: { ...d.reminders, ...patch } })),
    [setData],
  );

  const value = useMemo<FastingContextValue>(
    () => ({
      ...data,
      hydrated,
      goalHours,
      selectedPlan,
      selectPlan,
      setCustomHours,
      startFast,
      endFast,
      saveCheckIn,
      skipCheckIn,
      saveNote,
      pendingCheckIn,
      saveProfile,
      updateReminders,
    }),
    [data, hydrated, goalHours, selectedPlan, selectPlan, setCustomHours, startFast, endFast, saveCheckIn, skipCheckIn, saveNote, pendingCheckIn, saveProfile, updateReminders],
  );

  return <FastingContext.Provider value={value}>{children}</FastingContext.Provider>;
}

export function useFasting() {
  const ctx = useContext(FastingContext);
  if (!ctx) throw new Error('useFasting must be used inside FastingProvider');
  return ctx;
}
