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

export type CalendarDay = {
  /** Local day key, e.g. "2026-12-14". */
  day: string;
  /** Day of the month, 1–31. */
  date: number;
  /** Fasts that ended on this day, newest first. */
  fasts: FastRecord[];
  hours: number;
  completed: boolean;
  isToday: boolean;
  isFuture: boolean;
};

export type MonthCalendar = {
  year: number;
  /** 0 = January. */
  month: number;
  /** Rows of 7 cells starting on Sunday; null pads days outside the month. */
  weeks: (CalendarDay | null)[][];
  summary: { fastDays: number; completedDays: number; fasts: number; totalHours: number };
};

/**
 * One month of fasts for the calendar, credited to the day each fast ended
 * (same rule as streaks and the weekly chart).
 */
export function monthCalendar(history: FastRecord[], year: number, month: number, now = Date.now()): MonthCalendar {
  const byDay = new Map<string, FastRecord[]>();
  for (const f of history) {
    const key = dayKey(f.endAt);
    byDay.set(key, [...(byDay.get(key) ?? []), f]);
  }
  const today = dayKey(now);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (CalendarDay | null)[] = Array(new Date(year, month, 1).getDay()).fill(null);

  for (let date = 1; date <= daysInMonth; date++) {
    const day = dayKey(new Date(year, month, date));
    const fasts = (byDay.get(day) ?? []).sort((a, b) => b.endAt - a.endAt);
    cells.push({
      day,
      date,
      fasts,
      hours: fasts.reduce((sum, f) => sum + (f.endAt - f.startAt) / HOUR, 0),
      completed: fasts.some(isCompleted),
      isToday: day === today,
      isFuture: day > today,
    });
  }
  while (cells.length % 7) cells.push(null);

  const days = cells.filter((c): c is CalendarDay => !!c);
  return {
    year,
    month,
    weeks: Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7)),
    summary: {
      fastDays: days.filter((d) => d.fasts.length > 0).length,
      completedDays: days.filter((d) => d.completed).length,
      fasts: days.reduce((sum, d) => sum + d.fasts.length, 0),
      totalHours: days.reduce((sum, d) => sum + d.hours, 0),
    },
  };
}

/** The month of the oldest fast, as { year, month }, or the current month with no history. */
export function firstFastMonth(history: FastRecord[], now = Date.now()) {
  const oldest = history.reduce((min, f) => Math.min(min, f.endAt), now);
  const d = new Date(oldest);
  return { year: d.getFullYear(), month: d.getMonth() };
}
