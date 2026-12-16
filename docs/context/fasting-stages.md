# Fasting stages (learn cards)

Short explainers for each stage of a fast, opened from the timer. Shown as a modal titled "Fasting stages".

## What the user can do

- **During a fast:** tap the stage under the timer ring (icon, name, one-line summary, "Learn more ›"). The Learn screen opens with that stage's card expanded and marked **You are here**.
- **Before a fast:** tap **What happens during a fast?** under the timer to open the Learn screen at the first stage.
- **On the Learn screen:** a timeline of all six stages. Each card shows the hour range, name and summary; tapping a card expands it (only one open at a time) to show:
  - **What's happening** in the body.
  - **How you may feel.**
  - **Tips** (two per stage).
- A disclaimer at the bottom says it's general information, not medical advice, and that timing varies by person.

## Stages

| Id | Name | Hours |
|---|---|---|
| `digesting` | Digesting | 0–4 |
| `normalizing` | Blood sugar normalizing | 4–8 |
| `switching` | Switching fuel | 8–12 |
| `fat-burning` | Fat burning | 12–18 |
| `ketosis` | Ketosis | 18–24 |
| `deep-fast` | Deep fast | 24h+ |

## Files

- `src/lib/stages.ts`: `STAGES` (all content), `stageAt(hours)`, `stageById(id)`, `stageRange(stage)`.
- `src/app/learn.tsx`: the Learn screen (`StageCard`, timeline).
- `src/app/_layout.tsx`: registers `learn` as a modal.
- `src/app/(tabs)/index.tsx`: the stage block in `TimerCard` and the idle-screen link.

## Navigation

`/learn?stage=<id>&current=<id>`. `stage` is the card to open; `current` is the stage the active fast is in (gets **You are here**). Both are optional; unknown ids are ignored and the first stage opens.

## State and storage

None. The content is static and nothing is saved.

## Rules and edge cases

- The stage shown on the timer comes from elapsed hours since the fast started, so a back-dated fast can open straight into a later stage.
- The copy is deliberately hedged ("tends to", "some people") because timing varies with the last meal, activity and health. Keep that tone when editing it.
- The Deep fast stage advises professional guidance and breaking the fast gently.

## Change log

- 2026-12-14: Created. Replaces `fastingPhase` in `src/lib/plans.ts` with `src/lib/stages.ts`, adds the Learn screen and links from the timer.
- 2026-12-16: Colors follow the light or dark theme (see [dark mode](dark-mode.md)).
