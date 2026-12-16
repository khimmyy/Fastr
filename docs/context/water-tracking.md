# Water tracking & reminders

The Water tab. Logs water by the cup, tracks it against a daily goal, and sends smart hydration reminders.

## What the user can do

- **See today's intake:** a ring with ml drunk vs. goal and "2 / 8 cups"; a row of cup icons (tap an empty one to log a cup); "Daily goal reached 🎉" once met.
- **Log water:** the "250 ml cup" button adds one cup; **Undo** removes the last one.
- **Cup size:** 150, 200, 250 (default), 350, or 500 ml.
- **Daily goal:** 0.5–5 L in 250 ml steps (default 2 L).
- **Suggested goal from weight:** entering a weight (30–300 kg) shows a suggested goal of about 33 ml per kg, rounded to 250 ml and kept between 1.5 and 4 L (65 kg → 2.25 L). **Use** sets it as the daily goal. Clearing the field hides the suggestion.
- **Today's log:** each entry with its time; the ✕ removes it.
- **Reminders:** on/off, every 30m, 1h, 1.5h, 2h (default) or 3h, between a start and end hour (default 8 AM–9 PM). Two smart options, both on by default:
  - **Pause after I reach my goal:** no more reminders today once the goal is met; they start again the next morning.
  - **Remind more often while fasting:** during an active fast, reminders come at half the interval (never under 30 minutes), to help with hunger.
- **Status line:** when reminders are on, the card shows the next reminder time (marked "fasting" if it falls in a fast), or "Goal reached: reminders paused for today".
- On web, reminders are unavailable.

## Notifications

Water reminders are **one-off** notifications planned ahead, not repeating daily ones, so each day can differ:

- `planWaterReminders` (`src/lib/waterReminders.ts`) lists reminder times from now for up to 7 days, at most 48 (iOS keeps at most 64 pending notifications, shared with fasting reminders). With a 30-minute interval that is under 2 days ahead, which is fine since the app replans each time it opens.
- Regular times are on the interval grid from the start hour to the end hour. With "more while fasting", extra times between them are added only while inside the active fast.
- Today is skipped if "pause after goal" is on and the goal is met.
- Ids are `water-<timestamp>`. Messages: "Time to hydrate 💧 / Drink a cup of water. 1,250 ml to go today." or, during a fast, "Hydrate while you fast 💧 / Water helps with hunger during a fast." The "to go" amount is only added for today's reminders.
- `scheduleWaterReminders(plan)` cancels all `water-` notifications and schedules the plan. Runs are queued so two reschedules never overlap.

**When the plan is rebuilt** (`WaterContext`, after a 1 s delay so quick taps reschedule once): on launch, and whenever reminder settings, today's intake, the goal, the active fast, or the day change, and after exact alarms are allowed. Turning reminders off rebuilds an empty plan, which cancels them.

The fast comes from `FastingContext`: `active.startAt` to `startAt + goalHours`. A scheduled (future) fast counts too, from its start time.

## Exact timing on Android

Android only delivers scheduled notifications on time if the app may set exact alarms (**Alarms & reminders**, permission `SCHEDULE_EXACT_ALARM`, declared in `app.json`). Without it, notifications are approximate and Android can hold them back while the phone is asleep, often until the app is opened. Android 14+ denies it by default for new installs.

- `ExactAlarmNotice` (`src/components/ExactAlarmNotice.tsx`) appears on the Fast and Water screens while reminders are on and the permission is missing. **Allow alarms & reminders** opens the system setting; the notice checks again whenever the app returns to the foreground.
- Once allowed, `rescheduleAllNotifications()` (`src/lib/notifications.ts`) makes both contexts schedule their notifications again, since ones scheduled before were approximate.
- Some phone makers delay alarms for battery saving anyway; the notice suggests setting Fastr's battery usage to Unrestricted.
- Changing `app.json` permissions needs a new build.

## Files

- `src/app/(tabs)/water.tsx`: the screen, including `SwitchRow` and `WeightGoal`.
- `src/state/WaterContext.tsx`: state and actions (`addCup`, `undoLast`, `removeLog`, `setGoalMl`, `setCupMl`, `setWeightKg`, `updateReminders`), `dailyTotals`, `fast`, and the effect that replans reminders.
- `src/lib/waterReminders.ts`: `planWaterReminders`, `fastingIntervalMin`, `suggestedGoalMl` (pure logic).
- `src/lib/notifications.ts`: `waterReminderSlots` (reminders a day, for the card), `scheduleWaterReminders`, `cancelWaterReminders`, exact-alarm helpers.
- `src/components/ExactAlarmNotice.tsx`: prompt to allow exact alarms.

## State and storage

AsyncStorage key `water:v1`:

```ts
{
  goalMl: number;
  cupMl: number;
  logsByDay: Record<'YYYY-MM-DD', { id; at; ml }[]>;   // local days, last 120 kept
  goalByDay: Record<'YYYY-MM-DD', number>;             // goal in effect on each logged day
  reminders: {
    enabled; intervalMin; startHour; endHour;
    pauseWhenGoalMet: boolean;   // default true
    moreWhileFasting: boolean;   // default true
  };
  weightKg: number | null;       // only used for the suggested goal
}
```

Data saved by older versions has no `pauseWhenGoalMet`, `moreWhileFasting` or `weightKg`: the context fills them from the defaults.

## Rules and edge cases

- Intake is grouped by local calendar day, so it starts fresh at midnight.
- Each logged day records the goal at that time. Changing the goal updates today's record only; past days keep theirs (used by Progress).
- Turning reminders on asks for permission. If refused, the switch turns back off and the user is told to enable notifications in phone settings.
- Undoing a cup below the goal brings today's remaining reminders back.
- Raising the goal above today's intake also brings them back; lowering it to or below the intake pauses them.
- Ending a fast drops the extra fasting reminders; starting one adds them.
- Reminders less than a minute away are skipped.
- The suggested goal is guidance, not medical advice; the user always picks the goal.

## Limitations

- Plans are made when the app runs. If the app is not opened for longer than the planned period (7 days, or less with short intervals), reminders stop until it is opened again.
- A goal reached on another device or without logging is not known.

## Change log

- 2026-12-13: Created.
- 2026-12-13: Keeps 120 days instead of 14; records each day's goal (`goalByDay`); exposes `dailyTotals` for Progress. Add-cup button label shortened.
- 2026-12-14: Fixed reminders only arriving when the app was open on Android: declares `SCHEDULE_EXACT_ALARM`, shows a prompt to allow it, and reschedules reminders on launch and after it is allowed.
- 2026-12-14: Smarter reminders: planned as one-off notifications; pause after the daily goal; more often during a fast; "to go" amount in the message; next-reminder status line; suggested goal from body weight (`weightKg`).
- 2026-12-16: Colors follow the light or dark theme (see [dark mode](dark-mode.md)).
