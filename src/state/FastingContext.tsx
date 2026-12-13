import { createContext, ReactNode, useCallback, useContext, useMemo } from 'react';

import { cancelNotification, scheduleAt } from '../lib/notifications';
import { CUSTOM_PLAN_ID, Plan, PLANS, Profile } from '../lib/plans';
import { usePersistentState } from '../lib/storage';
import { HOUR } from '../lib/time';

export type ActiveFast = { startAt: number; goalHours: number };
export type FastRecord = { id: string; startAt: number; endAt: number; goalHours: number };

type FastingData = {
  planId: string;
  customHours: number;
  active: ActiveFast | null;
  history: FastRecord[];
  profile: Profile | null;
};

const DEFAULTS: FastingData = {
  planId: '16:8',
  customHours: 16,
  active: null,
  history: [],
  profile: null,
};

const START_ID = 'fast-start';
const END_ID = 'fast-end';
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
  startFast: (startAt: number) => Promise<void>;
  /** End (or cancel, if it has not started yet) the active fast. */
  endFast: () => Promise<void>;
  saveProfile: (profile: Profile, planId: string) => void;
};

const FastingContext = createContext<FastingContextValue | null>(null);

export function FastingProvider({ children }: { children: ReactNode }) {
  const [data, setData, hydrated] = usePersistentState<FastingData>('fasting:v1', DEFAULTS);

  const selectedPlan = PLANS.find((p) => p.id === data.planId) ?? null;
  const goalHours = data.planId === CUSTOM_PLAN_ID ? data.customHours : selectedPlan?.fastHours ?? 16;

  const selectPlan = useCallback(
    (planId: string) => setData((d) => ({ ...d, planId })),
    [setData],
  );

  const setCustomHours = useCallback(
    (customHours: number) => setData((d) => ({ ...d, customHours })),
    [setData],
  );

  const startFast = useCallback(
    async (startAt: number) => {
      const active = { startAt, goalHours };
      setData((d) => ({ ...d, active }));
      const endAt = startAt + goalHours * HOUR;
      await scheduleAt(START_ID, startAt, 'Your fast has started', `Goal: ${goalHours} hours. You've got this!`);
      await scheduleAt(END_ID, endAt, 'Fasting goal reached 🎉', `You completed your ${goalHours}-hour fast.`);
    },
    [goalHours, setData],
  );

  const endFast = useCallback(async () => {
    const now = Date.now();
    setData((d) => {
      if (!d.active) return d;
      const started = d.active.startAt <= now;
      const history = started
        ? [
            { id: String(now), startAt: d.active.startAt, endAt: now, goalHours: d.active.goalHours },
            ...d.history,
          ].slice(0, HISTORY_LIMIT)
        : d.history;
      return { ...d, active: null, history };
    });
    await cancelNotification(START_ID);
    await cancelNotification(END_ID);
  }, [setData]);

  const saveProfile = useCallback(
    (profile: Profile, planId: string) => setData((d) => ({ ...d, profile, planId })),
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
      saveProfile,
    }),
    [data, hydrated, goalHours, selectedPlan, selectPlan, setCustomHours, startFast, endFast, saveProfile],
  );

  return <FastingContext.Provider value={value}>{children}</FastingContext.Provider>;
}

export function useFasting() {
  const ctx = useContext(FastingContext);
  if (!ctx) throw new Error('useFasting must be used inside FastingProvider');
  return ctx;
}
