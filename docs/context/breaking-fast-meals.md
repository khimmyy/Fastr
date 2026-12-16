# Breaking-fast meal ideas

A "Breaking your fast" screen with advice and meal ideas matched to how long the fast was, including Filipino dishes.

## What the user can do

- **Open it** from:
  - the **eating-window** timer card: "What to eat to break your fast" (uses the latest fast);
  - an **active fast** within an hour of its goal or past it: "Plan your first meal" (uses the fast's length so far, at least the goal);
  - the **check-in** result screen: "What to eat now" (uses the fast just checked in).
- **Fast length tabs:** Under 16h, 16–20h, 20–24h, 24h+. The one matching their fast is selected; they can browse the others.
- **Guidance card:** "After your 18h 30m fast" (or "After a 20–24 hour fast" for other tabs), the first step to take, and tips. The 24h+ tab adds a red caution about eating too much too fast after long fasts and getting a doctor's guidance beyond 48 hours.
- **Meal ideas:** cards with the meal, a short description, "Why it helps", and tags. Filter chips: All, Vegetarian, Filipino, Quick, High protein (only tags with ideas in that tab are shown; tap again to clear).
- A disclaimer at the bottom.

## Content

`src/lib/meals.ts`:

- **Fast lengths** (`fastLengthFor(hours)`): short < 16h, standard 16–20h, long 20–24h, extended ≥ 24h.
- **12 meal ideas**, each listing the lengths it suits. Heavier plates (grilled chicken, tofu stir-fry, inihaw na isda) are only for short and standard fasts; soups, porridges and soft eggs cover the long ones.
  - Filipino: tinola, arroz caldo, lugaw with egg, ginisang monggo, inihaw na isda.
  - Others: broth then a small meal, soft eggs and avocado, yogurt with berries and nuts, oatmeal with banana, banana smoothie, tofu and vegetable stir-fry, grilled chicken plate.

Each length has 5–10 ideas. To add a meal, add an entry to `MEALS` with its `lengths` and `tags`.

## Files

- `src/app/meals.tsx`: the screen (modal, title "Breaking your fast").
- `src/lib/meals.ts`: guides, meal ideas, `fastLengthFor`, `guideFor`, `mealsFor`.
- `src/app/(tabs)/index.tsx`: `MealIdeasLink` on the eating-window card and near the end of an active fast.
- `src/app/check-in.tsx`: "What to eat now" link on the result screen.
- `src/app/_layout.tsx`: registers the `meals` modal.

## State and storage

None. The screen reads the fast length from the `hours` param, or the latest fast in history, or the current goal.

## Rules and edge cases

- Fast length boundaries are inclusive at the bottom: exactly 16h is 16–20h, exactly 24h is 24h+.
- Switching the length tab clears the tag filter.
- From the check-in, the meal screen replaces the check-in, so going back returns to the Fast screen.
- The content is general guidance, not medical or nutrition advice; the disclaimer says to ask a doctor for diabetes, medication or a history of eating disorders.

## Notifications

None.

## Change log

- 2026-12-16: Created.
- 2026-12-16: Colors follow the light or dark theme (see [dark mode](dark-mode.md)).
