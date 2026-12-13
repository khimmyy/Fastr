import type { FastRecord } from '../state/FastingContext';
import type { DayTotal } from '../state/WaterContext';
import { atMinutes, dayKey, HOUR } from './time';

/** A fast counts as completed when it lasted at least its goal. */
export const isCompleted = (f: FastRecord) => f.endAt - f.startAt >= f.goalHours * HOUR;

/** Day keys for the last `n` days, oldest first, ending today. */
export function lastNDays(n: number, now = Date.now()): string[] {
  return Array.from({ length: n }, (_, i) => dayKey(atMinutes(0, i - (n - 1), now)));
}

const previousDay = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
};

/**
 * Streaks count days on which a fast was completed (by the day it ended).
 * The current streak stays alive until the end of today, so a streak that
 * ended yesterday still counts while today's fast is in progress.
 */
export function fastingStreaks(history: FastRecord[], now = Date.now()) {
  const days = new Set(history.filter(isCompleted).map((f) => dayKey(f.endAt)));

  let current = 0;
  let cursor = dayKey(now);
  if (!days.has(cursor)) cursor = previousDay(cursor);
  while (days.has(cursor)) {
    current += 1;
    cursor = previousDay(cursor);
  }

  let longest = 0;
  for (const day of days) {
    if (days.has(previousDay(day))) continue; // only count from the start of each run
    let length = 0;
    let d = day;
    while (days.has(d)) {
      length += 1;
      const [y, m, dd] = d.split('-').map(Number);
      d = dayKey(new Date(y, m - 1, dd + 1));
    }
    longest = Math.max(longest, length);
  }

  return { current, longest, completedToday: days.has(dayKey(now)) };
}

export type DayBar = { day: string; hours: number; completed: boolean };

/** Hours fasted per day for the last 7 days, credited to the day each fast ended. */
export function weeklyFasting(history: FastRecord[], now = Date.now()): DayBar[] {
  return lastNDays(7, now).map((day) => {
    const fasts = history.filter((f) => dayKey(f.endAt) === day);
    return {
      day,
      hours: fasts.reduce((sum, f) => sum + (f.endAt - f.startAt) / HOUR, 0),
      completed: fasts.some(isCompleted),
    };
  });
}

export function fastingTotals(history: FastRecord[]) {
  const hours = history.map((f) => (f.endAt - f.startAt) / HOUR);
  const total = hours.reduce((a, b) => a + b, 0);
  return {
    count: history.length,
    completed: history.filter(isCompleted).length,
    totalHours: total,
    averageHours: history.length ? total / history.length : 0,
    longestHours: hours.length ? Math.max(...hours) : 0,
  };
}

/** How many of the last 7 days reached that day's water goal. */
export function weeklyWater(dailyTotals: DayTotal[], now = Date.now()) {
  const byDay = new Map(dailyTotals.map((d) => [d.day, d]));
  const days = lastNDays(7, now).map((day) => {
    const t = byDay.get(day);
    return { day, ml: t?.ml ?? 0, reached: !!t && t.ml >= t.goalMl };
  });
  return {
    days,
    daysReached: days.filter((d) => d.reached).length,
    averageMl: days.reduce((sum, d) => sum + d.ml, 0) / 7,
    totalGoalDays: dailyTotals.filter((d) => d.ml >= d.goalMl).length,
  };
}

export type Milestone = { id: string; title: string; detail: string; icon: string; earned: boolean };

export function milestones(history: FastRecord[], longestStreak: number, totalHours: number, waterGoalDays: number): Milestone[] {
  const completed = history.filter(isCompleted);
  const longestCompleted = completed.reduce((m, f) => Math.max(m, (f.endAt - f.startAt) / HOUR), 0);
  return [
    { id: 'first', title: 'First fast', detail: 'Complete your first fast', icon: 'flag', earned: completed.length > 0 },
    { id: '16h', title: '16-hour fast', detail: 'Complete a 16h fast', icon: 'time', earned: longestCompleted >= 16 },
    { id: '24h', title: 'Full day', detail: 'Complete a 24h fast', icon: 'sunny', earned: longestCompleted >= 24 },
    { id: 'streak3', title: '3-day streak', detail: 'Fast 3 days in a row', icon: 'flame', earned: longestStreak >= 3 },
    { id: 'streak7', title: '7-day streak', detail: 'Fast 7 days in a row', icon: 'flame', earned: longestStreak >= 7 },
    { id: 'streak30', title: '30-day streak', detail: 'Fast 30 days in a row', icon: 'trophy', earned: longestStreak >= 30 },
    { id: 'hours100', title: '100 hours', detail: 'Fast 100 hours in total', icon: 'hourglass', earned: totalHours >= 100 },
    { id: 'water7', title: 'Hydrated', detail: 'Reach your water goal on 7 days', icon: 'water', earned: waterGoalDays >= 7 },
  ];
}
