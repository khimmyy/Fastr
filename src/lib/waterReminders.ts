/**
 * Plans water reminders as one-off notifications, so each day can be different:
 * today's remaining reminders stop once the goal is met, and reminders come more
 * often while a fast is running. Pure logic, no notification calls.
 */

export type WaterReminderSettings = {
  enabled: boolean;
  intervalMin: number;
  startHour: number;
  endHour: number;
  /** Stop today's reminders once the daily goal is reached. */
  pauseWhenGoalMet: boolean;
  /** Remind twice as often (at least every 30 minutes) while a fast is running. */
  moreWhileFasting: boolean;
};

export type PlannedReminder = {
  at: number;
  /** During a fast (only when moreWhileFasting is on). */
  fasting: boolean;
  /** For today: how much is left to reach the goal; null on later days. */
  mlToGo: number | null;
};

type PlanInput = {
  now: number;
  settings: WaterReminderSettings;
  todayMl: number;
  goalMl: number;
  /** The active or scheduled fast, if any. */
  fast: { startAt: number; endAt: number } | null;
  /** Most notifications to schedule (iOS keeps at most 64, shared with fasting reminders). */
  budget?: number;
  /** Most days ahead to plan, today included. */
  maxDays?: number;
};

export const WATER_REMINDER_BUDGET = 48;
const MINUTE = 60 * 1000;

/** Minutes between reminders during a fast: half the interval, but not under 30. */
export function fastingIntervalMin(intervalMin: number): number {
  return Math.max(30, intervalMin / 2);
}

export function planWaterReminders({
  now,
  settings,
  todayMl,
  goalMl,
  fast,
  budget = WATER_REMINDER_BUDGET,
  maxDays = 7,
}: PlanInput): PlannedReminder[] {
  if (!settings.enabled) return [];
  const { intervalMin, startHour, endHour, pauseWhenGoalMet, moreWhileFasting } = settings;
  const step = moreWhileFasting ? fastingIntervalMin(intervalMin) : intervalMin;
  const goalMetToday = todayMl >= goalMl;
  const inFast = (t: number) => !!fast && t >= fast.startAt && t < fast.endAt;

  const planned: PlannedReminder[] = [];
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);

  for (let day = 0; day < maxDays && planned.length < budget; day++) {
    const isToday = day === 0;
    if (isToday && pauseWhenGoalMet && goalMetToday) continue;

    const dayStart = new Date(midnight);
    dayStart.setDate(dayStart.getDate() + day);

    // Walk the active hours in steps of `step`. Regular slots fall on the interval grid;
    // the extra ones in between only count while fasting.
    for (let offset = 0; startHour * 60 + offset <= endHour * 60; offset += step) {
      const at = dayStart.getTime() + (startHour * 60 + offset) * MINUTE;
      if (at <= now + MINUTE) continue;
      const fasting = moreWhileFasting && inFast(at);
      const onGrid = offset % intervalMin === 0;
      if (!onGrid && !fasting) continue;
      planned.push({ at, fasting, mlToGo: isToday ? Math.max(0, goalMl - todayMl) : null });
      if (planned.length >= budget) break;
    }
  }
  return planned;
}

/** Suggested daily water goal from body weight: about 33 ml per kg, rounded to 250 ml, 1.5–4 L. */
export function suggestedGoalMl(weightKg: number): number {
  const raw = weightKg * 33;
  return Math.min(4000, Math.max(1500, Math.round(raw / 250) * 250));
}
