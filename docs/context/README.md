# Feature context

One file per feature, describing what it does, where the code lives, how its data is stored, and the rules it follows. Read the relevant file before changing a feature.

| Feature | File | Main code |
|---|---|---|
| Fasting timer | [fasting-timer.md](fasting-timer.md) | `src/app/(tabs)/index.tsx`, `src/state/FastingContext.tsx` |
| Eating window & fasting reminders | [eating-window-reminders.md](eating-window-reminders.md) | `src/state/FastingContext.tsx`, `src/lib/notifications.ts` |
| Fasting stages (learn cards) | [fasting-stages.md](fasting-stages.md) | `src/app/learn.tsx`, `src/lib/stages.ts` |
| Post-fast check-in & plan suggestions | [post-fast-check-in.md](post-fast-check-in.md) | `src/app/check-in.tsx`, `src/lib/checkIn.ts` |
| Fast notes | [fast-notes.md](fast-notes.md) | `src/app/fast-note.tsx`, `src/state/FastingContext.tsx` |
| Breaking-fast meal ideas | [breaking-fast-meals.md](breaking-fast-meals.md) | `src/app/meals.tsx`, `src/lib/meals.ts` |
| Personalized plan | [personalization.md](personalization.md) | `src/app/personalize.tsx`, `src/lib/plans.ts` |
| Water tracking & reminders | [water-tracking.md](water-tracking.md) | `src/app/(tabs)/water.tsx`, `src/state/WaterContext.tsx`, `src/lib/waterReminders.ts` |
| Progress | [progress.md](progress.md) | `src/app/(tabs)/progress.tsx`, `src/lib/stats.ts`, `src/components/FastingCalendar.tsx` |
| Dark mode & settings | [dark-mode.md](dark-mode.md) | `src/state/ThemeContext.tsx`, `src/lib/theme.ts`, `src/app/settings.tsx` |
| App icon & splash screen | [app-icon-branding.md](app-icon-branding.md) | `assets/logo/build-icons.js`, `app.json` |

## Shared building blocks

- **Storage:** `src/lib/storage.ts` (`usePersistentState`) saves state to AsyncStorage under a versioned key and merges saved data onto defaults, so new fields get default values.
- **Notifications:** `src/lib/notifications.ts`. Local notifications only, not available on web.
- **Time helpers:** `src/lib/time.ts` (durations, clock formatting, local day keys like `2026-12-13`).
- **UI:** `src/components/ui.tsx` (Card, Button, Chip, Stepper), `ProgressRing.tsx`, `TimePicker.tsx`, `WeeklyBarChart.tsx`.
- **Theme:** light and dark palettes in `src/lib/theme.ts`. Read colors with `useTheme()` and build styles with `createStyles` from `src/state/ThemeContext.tsx`; never import a fixed palette or hard-code colors.

## Keeping these files current

Every change to a feature updates its context file (behavior, files, data, rules, and a line in its **Change log**) and the project [README](../../README.md) in the same change. A new feature gets a new file here and a row in the table above.
