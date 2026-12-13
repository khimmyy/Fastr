import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo } from 'react';

import {
  cancelWaterReminders,
  ensureNotificationPermission,
  scheduleWaterReminders,
} from '../lib/notifications';
import { usePersistentState } from '../lib/storage';
import { dayKey } from '../lib/time';

export type WaterLog = { id: string; at: number; ml: number };

export type ReminderSettings = {
  enabled: boolean;
  intervalMin: number;
  startHour: number;
  endHour: number;
};

type WaterData = {
  goalMl: number;
  cupMl: number;
  /** Logs keyed by local day, e.g. "2026-12-13". */
  logsByDay: Record<string, WaterLog[]>;
  /** The daily goal in effect on each day that has logs, so past days keep their own goal. */
  goalByDay: Record<string, number>;
  reminders: ReminderSettings;
};

const DEFAULTS: WaterData = {
  goalMl: 2000,
  cupMl: 250,
  logsByDay: {},
  goalByDay: {},
  reminders: { enabled: false, intervalMin: 120, startHour: 8, endHour: 21 },
};

const KEEP_DAYS = 120;

export type DayTotal = { day: string; ml: number; goalMl: number };

type WaterContextValue = Omit<WaterData, 'logsByDay' | 'goalByDay'> & {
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
  const today = dayKey();
  const todayLogs = useMemo(() => data.logsByDay[today] ?? [], [data.logsByDay, today]);
  const todayMl = todayLogs.reduce((sum, l) => sum + l.ml, 0);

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

  const updateReminders = useCallback(
    async (patch: Partial<ReminderSettings>) => {
      const next = { ...data.reminders, ...patch };
      if (next.enabled) {
        const allowed = await ensureNotificationPermission();
        if (!allowed) {
          setData((d) => ({ ...d, reminders: { ...next, enabled: false } }));
          await cancelWaterReminders();
          return false;
        }
        setData((d) => ({ ...d, reminders: next }));
        await scheduleWaterReminders(next.intervalMin, next.startHour, next.endHour);
      } else {
        setData((d) => ({ ...d, reminders: next }));
        await cancelWaterReminders();
      }
      return true;
    },
    [data.reminders, setData],
  );

  const value = useMemo<WaterContextValue>(
    () => ({
      goalMl: data.goalMl,
      cupMl: data.cupMl,
      reminders: data.reminders,
      hydrated,
      dailyTotals,
      todayLogs,
      todayMl,
      addCup,
      removeLog,
      undoLast,
      setGoalMl,
      setCupMl,
      updateReminders,
    }),
    [data.goalMl, data.cupMl, data.reminders, hydrated, dailyTotals, todayLogs, todayMl, addCup, removeLog, undoLast, setGoalMl, setCupMl, updateReminders],
  );

  return <WaterContext.Provider value={value}>{children}</WaterContext.Provider>;
}

export function useWater() {
  const ctx = useContext(WaterContext);
  if (!ctx) throw new Error('useWater must be used inside WaterProvider');
  return ctx;
}
