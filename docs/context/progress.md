# Progress

The Progress tab. Streaks, weekly charts, totals and milestones, built from saved fasting history and water logs.

## What the user can do

- **Streak card:** current fasting streak, best streak, and a hint ("Done for today…", "Complete a fast today to keep it going.").
- **Fasting this week:** one bar per day for the last 7 days with a goal line. Tap a bar to see that day's hours and whether the goal was met (today is selected by default).
- **Fasting calendar:** a month grid (Sunday first). A day is filled green when a fast completed that day, and shown as a green ring when the person fasted but no fast reached its goal. Today has a dark outline; future days are greyed out and can't be tapped. Below the grid: a legend and the month's summary ("6 days completed · 8 fasts · 121h 30m total", or "No fasts this month yet.").
  - **Tap a day** to list the fasts that ended that day: duration vs goal, start–end times, a check mark if completed, and the check-in feeling icon if there is one. The selected day has an amber outline. By default today is selected; in past months, the latest day with a fast.
  - **‹ ›** move between months, from the month of the oldest fast in history up to the current month.
- **Stat tiles:** fasts completed (of total), total fasted, average fast, longest fast.
- **Water this week:** how many of the last 7 days reached the water goal, a mark per day, and the daily average.
- **Milestones (8):** First fast, 16-hour fast, Full day (24h), 3-, 7- and 30-day streaks, 100 hours total, Hydrated (water goal on 7 days).

## Files

- `src/app/(tabs)/progress.tsx`: the screen.
- `src/lib/stats.ts`: `fastingStreaks`, `weeklyFasting`, `fastingTotals`, `weeklyWater`, `milestones`, `isCompleted`.
- `src/components/WeeklyBarChart.tsx`: the bar chart.
- `src/components/FastingCalendar.tsx`: the month calendar and day details.
- `src/lib/stats.ts`: `monthCalendar`, `firstFastMonth` for the calendar.

## Data used

- Fasting `history` from `fasting:v1` (up to 400 fasts).
- Water `dailyTotals` from `water:v1` (up to 120 days, each with its own goal).

Nothing new is stored; everything is calculated on screen.

## Rules

- A fast is **completed** when it lasted at least its goal.
- A fast counts toward the day it **ended**.
- **Streak:** consecutive days with at least one completed fast. The current streak counts back from today, or from yesterday if today has none yet, so it stays alive until the end of today.
- **Calendar:** each fast is shown on the day it ended, like streaks and the weekly chart, so a fast from 8 PM to noon appears on the second day. A day is completed if any fast that ended on it reached its goal.
- **Weekly chart:** hours of all fasts that ended that day; the goal line uses the currently selected plan's goal.
- **Water day reached:** that day's total ≥ that day's recorded goal.
- The screen refreshes once a minute so "today" rolls over at midnight.

## Chart notes

Single series in the primary green, so no legend. Bars are 22px wide with 4px rounded tops; unselected bars are faded. Each bar has an accessibility label with its value.

## Change log

- 2026-12-13: Created.
- 2026-12-16: Added the monthly fasting calendar with day details and month navigation.
- 2026-12-16: Calendar day details show each fast's note and open the Fast note modal on tap. Colors follow the light or dark theme.
