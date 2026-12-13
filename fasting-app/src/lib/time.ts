export const HOUR = 60 * 60 * 1000;
export const MINUTE = 60 * 1000;

const pad = (n: number) => String(n).padStart(2, '0');

/** 3_723_000 -> "01:02:03" */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** 5_400_000 -> "1h 30m" */
export function formatShortDuration(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / MINUTE));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** "8:00 PM" */
export function formatClock(time: number | Date): string {
  const d = new Date(time);
  let h = d.getHours();
  const m = d.getMinutes();
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${pad(m)} ${suffix}`;
}

/** "8:00 PM", "Tomorrow 12:00 PM", "Yesterday 8:00 PM", or "Dec 10, 8:00 PM" */
export function formatDayAndClock(time: number, now = Date.now()): string {
  const diffDays = dayDiff(time, now);
  const clock = formatClock(time);
  if (diffDays === 0) return clock;
  if (diffDays === 1) return `Tomorrow ${clock}`;
  if (diffDays === -1) return `Yesterday ${clock}`;
  const d = new Date(time);
  const month = d.toLocaleString('en-US', { month: 'short' });
  return `${month} ${d.getDate()}, ${clock}`;
}

/** Calendar-day difference between two timestamps (b -> a). */
export function dayDiff(a: number, b: number): number {
  const startOf = (t: number) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  return Math.round((startOf(a) - startOf(b)) / (24 * HOUR));
}

/** Local "YYYY-MM-DD" key, used to bucket water intake per day. */
export function dayKey(time: number | Date = Date.now()): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Minutes after midnight -> timestamp on the given day (default today). */
export function atMinutes(minutesOfDay: number, dayOffset = 0, base = Date.now()): number {
  const d = new Date(base);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + dayOffset);
  return d.getTime() + minutesOfDay * MINUTE;
}

export function minutesOfDay(time: number | Date): number {
  const d = new Date(time);
  return d.getHours() * 60 + d.getMinutes();
}

/** 20 -> "8 PM" */
export function formatHour(hour: number): string {
  const h = hour % 24;
  return `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
}
