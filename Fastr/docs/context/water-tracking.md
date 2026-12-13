# Water tracking & reminders

The Water tab. Logs water by the cup, tracks it against a daily goal, and sends hydration reminders.

## What the user can do

- **See today's intake:** a ring with ml drunk vs. goal and "2 / 8 cups"; a row of cup icons (tap an empty one to log a cup); "Daily goal reached 🎉" once met.
- **Log water:** the "250 ml cup" button adds one cup; **Undo** removes the last one.
- **Cup size:** 150, 200, 250 (default), 350, or 500 ml.
- **Daily goal:** 0.5–5 L in 250 ml steps (default 2 L).
- **Today's log:** each entry with its time; the ✕ removes it.
- **Reminders:** on/off, every 30m, 1h, 1.5h, 2h (default) or 3h, between a start and end hour (default 8 AM–9 PM). The card shows how many reminders a day that makes. On web, reminders are unavailable.

## Notifications

One repeating daily notification per time slot from the start hour to the end hour, ids `water-<minutes after midnight>` (for example `water-480` = 8:00 AM). Message: "Time to hydrate 💧".

## Files

- `src/app/(tabs)/water.tsx`: the screen.
- `src/state/WaterContext.tsx`: state and actions (`addCup`, `undoLast`, `removeLog`, `setGoalMl`, `setCupMl`, `updateReminders`), `dailyTotals`.
- `src/lib/notifications.ts`: `waterReminderSlots`, `scheduleWaterReminders`, `cancelWaterReminders`.

## State and storage

AsyncStorage key `water:v1`:

```ts
{
  goalMl: number;
  cupMl: number;
  logsByDay: Record<'YYYY-MM-DD', { id; at; ml }[]>;   // local days, last 120 kept
  goalByDay: Record<'YYYY-MM-DD', number>;             // goal in effect on each logged day
  reminders: { enabled; intervalMin; startHour; endHour };
}
```

## Rules and edge cases

- Intake is grouped by local calendar day, so it starts fresh at midnight.
- Each logged day records the goal at that time. Changing the goal updates today's record only; past days keep theirs (used by Progress).
- Turning reminders on asks for permission. If refused, the switch turns back off and the user is told to enable notifications in phone settings.
- Changing interval or hours reschedules all water reminders (old ones are cancelled first).
- Reminders keep firing after the day's goal is reached.

## Change log

- 2026-12-13: Created.
- 2026-12-13: Keeps 120 days instead of 14; records each day's goal (`goalByDay`); exposes `dailyTotals` for Progress. Add-cup button label shortened.
