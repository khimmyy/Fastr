# Fasting timer

The home screen (Fast tab). Lets the user pick a fasting plan, choose when the fast starts, and follow it with a live timer.

## What the user can do

- **Pick a plan:** 12:12, 14:10, 16:8 (default), 18:6, 20:4, OMAD (23:1), or **Custom** (1–72 hours, set with a stepper).
- **Choose a start:**
  - **Now**.
  - **Pick a time → Today:** a future time schedules the fast and shows a "Starts in" countdown, with **Start now** and **Cancel** buttons.
  - **Pick a time → Yesterday:** back-dates a fast that already began (for example, "I stopped eating at 8 PM last night").
  - A summary line shows the start and goal times before starting.
- **Follow the fast:** a progress ring with elapsed time, percent, and time left; start and goal times; and the current fasting stage (Digesting, Blood sugar normalizing, Switching fuel, Fat burning, Ketosis, Deep fast). Tapping the stage opens its learn card (see [fasting-stages.md](fasting-stages.md)).
- **Before a fast:** a **What happens during a fast?** link under the ring opens the learn cards.
- **Past the goal:** the ring turns amber and keeps counting ("+1h 20m past goal"). The button becomes **Finish fast**.
- **End early:** **End fast** asks for confirmation when the goal isn't reached yet.
- **Recent fasts:** the last 5, with duration, goal, date and times, a check mark when the goal was met, an icon for how it felt if checked in, and the first line of its note. Tap a fast to add or edit its note ([fast notes](fast-notes.md)).
- **After a fast:** ending a started fast opens the post-fast check-in (see [post-fast-check-in.md](post-fast-check-in.md)).

## Files

- `src/app/(tabs)/index.tsx`: the screen (`TimerCard`, start-time card, `PlanPicker`, `FastReminders`, `History`).
- `src/state/FastingContext.tsx`: state and actions (`startFast`, `endFast`, `selectPlan`, `setCustomHours`).
- `src/lib/plans.ts`: `PLANS`, custom limits, `eatingWindowHours`.
- `src/lib/stages.ts`: fasting stages (`stageAt`), shared with the learn cards.
- `src/components/ProgressRing.tsx`, `src/components/TimePicker.tsx`.
- `src/lib/useNow.ts`: re-renders the timer every second.

## State and storage

AsyncStorage key `fasting:v1`:

```ts
{
  planId: string;            // a PLANS id or 'custom'
  customHours: number;       // 1–72
  active: { startAt: number; goalHours: number } | null;
  eatingWindow: { startAt: number; endAt: number } | null;  // see eating-window-reminders.md
  history: { id; startAt; endAt; goalHours; checkIn?; checkInSkipped? }[];   // newest first, max 400
  profile: Profile | null;   // see personalization.md
  reminders: { beforeFastEnds; beforeWindowCloses; leadMin };
}
```

## Rules and edge cases

- The goal is locked in when a fast starts (`active.goalHours`). The plan can't be changed while a fast is active or scheduled.
- Status is worked out from timestamps: before `startAt` = scheduled; after = fasting; past `startAt + goalHours` = goal reached. The timer keeps working after the app is closed and reopened.
- Ending a scheduled fast that hasn't started cancels it and adds nothing to history.
- Ending a started fast always adds it to history, whether or not the goal was met. "Completed" means it lasted at least its goal.
- If a personalized profile exists, the start card defaults to **Pick a time → Today** at the profile's usual last-meal time.
- On web, confirmations use `window.confirm` and the time picker is a 15-minute stepper.

## Change log

- 2026-12-13: Created with plans, custom hours, now/scheduled/back-dated starts, stages, and recent fasts.
- 2026-12-13: History limit raised from 30 to 400 fasts for Progress stats.
- 2026-12-13: Idle screen shows the eating-window countdown; **Start now** on a scheduled fast replaces it directly.
- 2026-12-14: Stage comes from `stageAt` in `src/lib/stages.ts` (was `fastingPhase`); the stage block and a new idle-screen link open the learn cards.
- 2026-12-14: Ending a fast opens the post-fast check-in; `endFast` returns the saved fast id; history rows show the check-in feeling.
- 2026-12-16: Within an hour of the goal, the active timer shows "Plan your first meal", linking to breaking-fast meal ideas.
- 2026-12-16: Recent fasts rows open the fast note and show it; a Settings gear sits next to Personalize. Screens use the light or dark theme.
