# Progress

The Progress tab. Streaks, weekly charts, totals and milestones, built from saved fasting history and water logs.

## What the user can do

- **Streak card:** current fasting streak, best streak, and a hint ("Done for today…", "Complete a fast today to keep it going.").
- **Fasting this week:** one bar per day for the last 7 days with a goal line. Tap a bar to see that day's hours and whether the goal was met (today is selected by default).
- **Stat tiles:** fasts completed (of total), total fasted, average fast, longest fast.
- **Water this week:** how many of the last 7 days reached the water goal, a mark per day, and the daily average.
- **Milestones (8):** First fast, 16-hour fast, Full day (24h), 3-, 7- and 30-day streaks, 100 hours total, Hydrated (water goal on 7 days).

## Files

- `src/app/(tabs)/progress.tsx`: the screen.
- `src/lib/stats.ts`: `fastingStreaks`, `weeklyFasting`, `fastingTotals`, `weeklyWater`, `milestones`, `isCompleted`.
- `src/components/WeeklyBarChart.tsx`: the bar chart.

## Data used

- Fasting `history` from `fasting:v1` (up to 400 fasts).
- Water `dailyTotals` from `water:v1` (up to 120 days, each with its own goal).

Nothing new is stored; everything is calculated on screen.

## Rules

- A fast is **completed** when it lasted at least its goal.
- A fast counts toward the day it **ended**.
- **Streak:** consecutive days with at least one completed fast. The current streak counts back from today, or from yesterday if today has none yet, so it stays alive until the end of today.
- **Weekly chart:** hours of all fasts that ended that day; the goal line uses the currently selected plan's goal.
- **Water day reached:** that day's total ≥ that day's recorded goal.
- The screen refreshes once a minute so "today" rolls over at midnight.

## Chart notes

Single series in the primary green, so no legend. Bars are 22px wide with 4px rounded tops; unselected bars are faded. Each bar has an accessibility label with its value.

## Change log

- 2026-12-13: Created.
