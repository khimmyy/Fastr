import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  ensureNotificationPermission,
  onRescheduleNotifications,
  scheduleWaterReminders,
} from '../lib/notifications';
import { usePersistentState } from '../lib/storage';
import { dayKey, HOUR } from '../lib/time';
import { planWaterReminders, WaterReminderSettings } from '../lib/waterReminders';
import { useFasting } from './FastingContext';

export type WaterLog = { id: string; at: number; ml: number };

export type ReminderSettings = WaterReminderSettings;

type WaterData = {
  goalMl: number;
  cupMl: number;
  /** Logs keyed by local day, e.g. "2026-12-13". */
  logsByDay: Record<string, WaterLog[]>;
  /** The daily goal in effect on each day that has logs, so past days keep their own goal. */
  goalByDay: Record<string, number>;
  reminders: ReminderSettings;
  /** Body weight in kg, used only to suggest a daily goal. */
  weightKg: number | null;
};

const DEFAULTS: WaterData = {
  goalMl: 2000,
  cupMl: 250,
  logsByDay: {},
  goalByDay: {},
  reminders: {
    enabled: false,
    intervalMin: 120,
    startHour: 8,
    endHour: 21,
    pauseWhenGoalMet: true,
    moreWhileFasting: true,
  },
  weightKg: null,
};

const KEEP_DAYS = 120;

export type DayTotal = { day: string; ml: number; goalMl: number };

type WaterContextValue = Omit<WaterData, 'logsByDay' | 'goalByDay'> & {
  /** The fast that water reminders take into account, if any. */
  fast: { startAt: number; endAt: number } | null;
  setWeightKg: (kg: number | null) => void;
  hydrated: boolean;
  /** Intake per day that has logs, oldest first. */
  dailyTotals: DayTotal[];
  todayLogs: WaterLog[];
  todayMl: number;
  addCup: (ml?: number) => void;
  removeLog: (id: string) => void;
  undoLast: () => void;
  setGoalMl: (ml: number) => void;
  setCupMl: (ml: number) => void;
  /** Resolves false if reminders were requested but permission was denied. */
  updateReminders: (patch: Partial<ReminderSettings>) => Promise<boolean>;
};

const WaterContext = createContext<WaterContextValue | null>(null);

export function WaterProvider({ children }: { children: ReactNode }) {
  const [data, setData, hydrated] = usePersistentState<WaterData>('water:v1', DEFAULTS);

  // Saved settings from older versions lack newer fields: fill them from the defaults.
  const reminders = useMemo(() => ({ ...DEFAULTS.reminders, ...data.reminders }), [data.reminders]);
  const { active } = useFasting();
  const fastStart = active?.startAt ?? null;
  const fastEnd = active ? active.startAt + active.goalHours * HOUR : null;
  const fast = useMemo(
    () => (fastStart != null && fastEnd != null ? { startAt: fastStart, endAt: fastEnd } : null),
    [fastStart, fastEnd],
  );
  const today = dayKey();
  const todayLogs = useMemo(() => data.logsByDay[today] ?? [], [data.logsByDay, today]);
  const todayMl = todayLogs.reduce((sum, l) => sum + l.ml, 0);

  // Water reminders are one-off notifications planned for the coming days. Plan them again
  // on launch, whenever intake, goal, fast or settings change, and when asked (e.g. after
  // exact alarms are allowed). Short delay so several quick taps reschedule once.
  const [syncKey, setSyncKey] = useState(0);
  useEffect(() => onRescheduleNotifications(() => setSyncKey((k) => k + 1)), []);
  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      const plan = planWaterReminders({ now: Date.now(), settings: reminders, todayMl, goalMl: data.goalMl, fast });
      scheduleWaterReminders(plan).catch(() => {});
    }, 1000);
    return () => clearTimeout(timer);
  }, [hydrated, syncKey, reminders, todayMl, data.goalMl, fast, today]);

  const dailyTotals = useMemo<DayTotal[]>(
    () =>
      Object.keys(data.logsByDay)
        .sort()
        .map((day) => ({
          day,
          ml: data.logsByDay[day].reduce((sum, l) => sum + l.ml, 0),
          goalMl: data.goalByDay[day] ?? data.goalMl,
        })),
    [data.logsByDay, data.goalByDay, data.goalMl],
  );

  // Drop old days so storage does not grow forever.
  useEffect(() => {
    if (!hydrated) return;
    const keys = Object.keys(data.logsByDay).sort();
    if (keys.length <= KEEP_DAYS) return;
    const keep = new Set(keys.slice(-KEEP_DAYS));
    setData((d) => ({
      ...d,
      logsByDay: Object.fromEntries(Object.entries(d.logsByDay).filter(([k]) => keep.has(k))),
      goalByDay: Object.fromEntries(Object.entries(d.goalByDay).filter(([k]) => keep.has(k))),
    }));
  }, [hydrated, data.logsByDay, setData]);

  const updateToday = useCallback(
    (fn: (logs: WaterLog[]) => WaterLog[]) =>
      setData((d) => {
        const key = dayKey();
        return {
          ...d,
          logsByDay: { ...d.logsByDay, [key]: fn(d.logsByDay[key] ?? []) },
          goalByDay: { ...d.goalByDay, [key]: d.goalMl },
        };
      }),
    [setData],
  );

  const addCup = useCallback(
    (ml?: number) =>
      updateToday((logs) => [
        ...logs,
        { id: `${Date.now()}-${logs.length}`, at: Date.now(), ml: ml ?? data.cupMl },
      ]),
    [updateToday, data.cupMl],
  );

  const removeLog = useCallback(
    (id: string) => updateToday((logs) => logs.filter((l) => l.id !== id)),
    [updateToday],
  );

  const undoLast = useCallback(() => updateToday((logs) => logs.slice(0, -1)), [updateToday]);

  // Changing the goal also updates today's recorded goal; past days keep theirs.
  const setGoalMl = useCallback(
    (goalMl: number) =>
      setData((d) => {
        const key = dayKey();
        const goalByDay = d.logsByDay[key] ? { ...d.goalByDay, [key]: goalMl } : d.goalByDay;
        return { ...d, goalMl, goalByDay };
      }),
    [setData],
  );
  const setCupMl = useCallback((cupMl: number) => setData((d) => ({ ...d, cupMl })), [setData]);
  const setWeightKg = useCallback((weightKg: number | null) => setData((d) => ({ ...d, weightKg })), [setData]);

  const updateReminders = useCallback(
    async (patch: Partial<ReminderSettings>) => {
      // Scheduling follows from the saved settings (see the effect above).
      const next = { ...reminders, ...patch };
      if (next.enabled && !(await ensureNotificationPermission())) {
        setData((d) => ({ ...d, reminders: { ...next, enabled: false } }));
        return false;
      }
      setData((d) => ({ ...d, reminders: next }));
      return true;
    },
    [reminders, setData],
  );

  const value = useMemo<WaterContextValue>(
    () => ({
      goalMl: data.goalMl,
      cupMl: data.cupMl,
      reminders,
      weightKg: data.weightKg,
      fast,
      hydrated,
      dailyTotals,
      todayLogs,
      todayMl,
      addCup,
      removeLog,
      undoLast,
      setGoalMl,
      setCupMl,
      setWeightKg,
      updateReminders,
    }),
    [data.goalMl, data.cupMl, reminders, data.weightKg, fast, setWeightKg, hydrated, dailyTotals, todayLogs, todayMl, addCup, removeLog, undoLast, setGoalMl, setCupMl, updateReminders],
  );

  return <WaterContext.Provider value={value}>{children}</WaterContext.Provider>;
}

export function useWater() {
  const ctx = useContext(WaterContext);
  if (!ctx) throw new Error('useWater must be used inside WaterProvider');
  return ctx;
}
