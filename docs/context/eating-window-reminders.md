# Eating window & fasting reminders

Tracks the eating window that opens after a fast and sends notifications around the fast and the window.

## What the user can do

- **See the eating window:** after ending a fast, the Fast screen's ring shows an amber countdown ("Eating window · closes 8:00 PM"). When less than an hour is left it says "Time for your last meal soon". After it closes, the idle screen says "Eating window closed. Time to start your fast".
- **Reminders card** (Fast screen):
  - **Before my fast ends** (on by default).
  - **Before my eating window closes** (on by default). Covers both the "closes soon" reminder and the "closed" nudge.
  - **Remind me this long before:** 15m, 30m (default), or 1h.
  - On web the card only says reminders are available in the iOS and Android app.

## Notifications

| Id | When | Message |
|---|---|---|
| `fast-start` | At a scheduled fast's start | "Your fast has started" |
| `fast-ending-soon` | Goal time minus lead (if **Before my fast ends**) | "30m left in your fast" |
| `fast-end` | Goal time | "Fasting goal reached 🎉" |
| `eat-closing-soon` | Window close minus lead (if **Before my eating window closes**) | "Eating window closes in 30m" |
| `eat-closed` | Window close (same setting) | "Eating window closed. Time to start your next fast" |

Fasting notifications and eating-window notifications never overlap: while a fast is active only the first three apply, otherwise only the last two.

## Exact timing on Android

Android only delivers scheduled notifications on time if the app may set exact alarms (**Alarms & reminders**, permission `SCHEDULE_EXACT_ALARM`, declared in `app.json`). Without it, notifications are approximate and Android can hold them back while the phone is asleep, often until the app is opened. Android 14+ denies it by default for new installs.

- `ExactAlarmNotice` (`src/components/ExactAlarmNotice.tsx`) appears on the Fast and Water screens while reminders are on and the permission is missing. **Allow alarms & reminders** opens the system setting; the notice checks again whenever the app returns to the foreground.
- Once allowed, `rescheduleAllNotifications()` (`src/lib/notifications.ts`) makes both contexts schedule their notifications again, since ones scheduled before were approximate.
- Reminders are also rescheduled on every app launch.
- Some phone makers delay alarms for battery saving anyway; the notice suggests setting Fastr's battery usage to Unrestricted.
- Changing `app.json` permissions needs a new build.

## Files

- `src/state/FastingContext.tsx`: `syncNotifications`, the effect that runs it, `endFast` (opens the window), `startFast` (clears it), `updateReminders`.
- `src/lib/notifications.ts`: `scheduleAt`, `cancelNotification`, permission and Android channel (`reminders`), exact-alarm helpers.
- `src/components/ExactAlarmNotice.tsx`: prompt to allow exact alarms, shown on the Fast screen while any fasting reminder is on.
- `src/app/(tabs)/index.tsx`: eating-window ring in `TimerCard`, `FastReminders` and `ReminderRow`.

## State and storage

Part of `fasting:v1` (see [fasting-timer.md](fasting-timer.md)):

```ts
eatingWindow: { startAt: number; endAt: number } | null;
reminders: { beforeFastEnds: boolean; beforeWindowCloses: boolean; leadMin: number };
```

## Rules and edge cases

- The window opens when the user taps **End fast**/**Finish fast**, not when the goal time passes; until then the app assumes they're still fasting.
- Window length = 24h minus the fast's goal (`eatingWindowHours`). Fasts of 24h or more have no window.
- Cancelling a scheduled fast that never started doesn't open a window. Starting a fast clears the window.
- `syncNotifications` cancels all five ids, then schedules only those that apply and are still in the future. It runs after loading, whenever `active`, `eatingWindow` or `reminders` change, and after exact alarms are allowed, so settings changes update reminders that are already scheduled.
- Scheduling asks for notification permission if needed; if refused, nothing is scheduled and the app keeps working.

## Limitations

- Notifications can't be tested in the web preview; use Expo Go or a development build.
- The window is based on the last fast's goal, not the currently selected plan.

## Change log

- 2026-12-13: Created. Eating-window countdown, reminder settings, and the five notifications managed by `syncNotifications`.
- 2026-12-14: Fixed notifications only arriving when the app was open on Android (exact-alarm permission, prompt, and rescheduling once allowed).
- 2026-12-16: The eating-window timer card links to breaking-fast meal ideas.
- 2026-12-16: Colors follow the light or dark theme (see [dark mode](dark-mode.md)).
