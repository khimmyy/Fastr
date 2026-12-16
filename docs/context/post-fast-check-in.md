# Post-fast check-in & plan suggestions

After each fast, three quick questions about how it went. The answers are saved on the fast and used to suggest staying on the plan, easing off, or stepping up.

## What the user can do

- **Check in when a fast ends:** tapping **Finish fast** (or **End fast** and confirming) opens the "How did your fast go?" modal. It shows how long they fasted and asks:
  - **How hungry were you?** Barely / Manageable / Very hungry
  - **How was your energy?** Low / Steady / Great
  - **Overall, how did it feel?** Easy / Just right / Tough
- **Save check-in** (enabled once all three are answered) shows a plan suggestion:
  - **Easier:** "Try 14:10 for a while", with **Switch to 14:10** and **Keep 16:8**.
  - **Harder:** "Ready for 18:6?", with **Switch to 18:6** and **Keep 16:8**.
  - **Stay:** an encouraging note and **Done**.
  Switching selects the plan for the next fast; it never changes a fast in progress.
- **Notes (optional):** a free-text box under the questions, saved with the check-in (and with Skip if something was typed). See [fast notes](fast-notes.md).
- **Skip this time** closes the modal without answering.
- **Check in later:** if the last fast ended in the past 24 hours without a check-in or skip, the Fast screen shows a "How did your last fast go?" card (when no fast is running) with **Check in** and **Skip**.
- **Recent fasts** shows an icon for each checked-in fast: happy (easy), thumbs-up (just right), or sad in amber (tough).

Cancelling a scheduled fast that never started doesn't open the check-in.

## How the suggestion works

`suggestPlan` in `src/lib/checkIn.ts` looks at the last 3 checked-in fasts **with the same goal** as the fast just finished (newest first). Each is classed as:

- **Struggled:** ended before 90% of the goal, felt tough, or very hungry with low energy.
- **Thriving:** reached the goal, felt easy, not very hungry, energy steady or great.
- **Steady:** anything else.

Then:

- **Easier** if 2 or more of those fasts were a struggle: the next shorter plan (for a custom goal, the longest plan below it). At 12:12 it stays, with tips and advice to talk to a doctor if they often feel unwell.
- **Harder** if all of the last 3 were thriving: the next longer plan, capped by experience from the personalized profile. New to fasting stops at 16:8, no profile or some experience at 18:6, experienced at 20:4. OMAD is never suggested. At the cap it stays, saying there's no need to go longer.
- **Stay** otherwise. After one hard fast it says hunger comes in waves. With fewer than 3 check-ins it asks for a few more.

## Files

- `src/app/check-in.tsx`: the modal (questions, then the suggestion).
- `src/lib/checkIn.ts`: `CheckIn` type, answer options, `reachedGoal`, `fastOutcome`, `suggestPlan` (pure logic).
- `src/state/FastingContext.tsx`: `endFast` returns the saved fast's id; `saveCheckIn`, `skipCheckIn`, `pendingCheckIn`.
- `src/app/(tabs)/index.tsx`: opens the modal after ending a fast, the `CheckInPrompt` card, and the check-in icon in `History`.
- `src/app/_layout.tsx`: registers the `check-in` modal.

## State and storage

Saved on each fast in `fasting:v1` → `history[]`:

```ts
{
  id; startAt; endAt; goalHours;
  checkIn?: { hunger: 1 | 2 | 3; energy: 1 | 2 | 3; feeling: 'easy' | 'right' | 'tough'; at: number };
  checkInSkipped?: boolean;
}
```

Fasts saved before this feature have neither field and are ignored by the suggestion.

## Rules and edge cases

- Only fasts with the same goal count, so switching plans starts the count fresh.
- "Reached the goal" allows 10% short (a 16h fast ended at 14h 30m counts).
- The modal falls back to the latest fast if the `id` param is missing or unknown.
- Suggestions are general guidance; the modal shows a disclaimer to stop and eat if they feel dizzy, faint or unwell.

## Notifications

None. A reminder to check in could be added later.

## Change log

- 2026-12-14: Created.
- 2026-12-16: The result screen links to breaking-fast meal ideas ("What to eat now").
- 2026-12-16: Added an optional Notes box, saved on the fast.
