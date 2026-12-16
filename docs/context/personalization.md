# Personalized plan

A short questionnaire that recommends a fasting plan and a start time. Opened with the **Personalize** button on the Fast screen; shown as a modal.

## What the user can do

- Answer three questions:
  - **Experience:** New to fasting, Some experience, Experienced.
  - **Main goal:** Weight management, Metabolic health, Energy & focus, Simple eating routine.
  - **Usual last meal:** a time (default 8:00 PM).
- See the recommendation: plan, fast and eating-window hours, when to start, and when they'll eat again.
- Tap **Use this plan** to save the answers, select the plan, and return to the Fast screen with the start time set to their last-meal time.
- A disclaimer advises speaking to a healthcare professional for pregnancy, breastfeeding, diabetes, eating-disorder history, or medication.

## How the recommendation works

`recommendPlan` in `src/lib/plans.ts` picks from the first five plans (12:12 … 20:4):

- Starting point by experience: beginner → 12:12, intermediate → 16:8, advanced → 18:6.
- Goal adjustment: weight management +1 step, simple routine −1 step, others unchanged.
- The result is kept within 12:12 to 20:4 (never OMAD).

## Files

- `src/app/personalize.tsx`: the screen.
- `src/lib/plans.ts`: `Profile`, option lists, `recommendPlan`.
- `src/state/FastingContext.tsx`: `saveProfile(profile, planId)`.
- `src/app/(tabs)/index.tsx`: applies the profile's last-meal time to the start card.

## State and storage

Saved in `fasting:v1` as `profile`:

```ts
{ experience: 'beginner' | 'intermediate' | 'advanced'; goal: 'weight' | 'health' | 'energy' | 'routine'; lastMealMinutes: number }
```

`lastMealMinutes` is minutes after midnight (1200 = 8:00 PM).

## Rules and edge cases

- Saving a profile doesn't start a fast; the user still taps **Start fasting** or **Schedule**.
- Re-opening the screen pre-fills the saved answers.

## Change log

- 2026-12-13: Created.
- 2026-12-14: The profile's experience now also caps how long a plan the post-fast check-in suggests (new: 16:8, some: 18:6, experienced: 20:4).
- 2026-12-16: Colors follow the light or dark theme (see [dark mode](dark-mode.md)).
