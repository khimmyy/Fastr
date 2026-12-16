# Fast notes

A short free-text note on any finished fast: what helped, what made it hard, what was eaten after.

## What the user can do

- **Write a note while checking in:** the "How did your fast go?" modal has an optional **Notes** box under the three questions. The note is saved with **Save check-in**, and also with **Skip this time** if something was typed.
- **Add or edit a note later:** tap a fast in **Recent fasts** (Fast tab) or in the day details under the **Fasting calendar** (Progress tab). This opens the **Fast note** modal with the fast's length, goal, date and times, a text box (up to 500 characters, with a counter), **Save note** (enabled once the text changes) and **Delete note** (when a note exists).
- **See notes:** Recent fasts shows the first line of each note in italics and a note icon (a pencil icon where there is none yet). The calendar's day details show up to 3 lines.

## Files

- `src/app/fast-note.tsx`: the Fast note modal, opened with `/fast-note?id=<fast id>`.
- `src/state/FastingContext.tsx`: `note?: string` on `FastRecord`, `saveNote(fastId, note)`, `NOTE_MAX_LENGTH` (500).
- `src/app/check-in.tsx`: the Notes box in the check-in.
- `src/app/(tabs)/index.tsx`: `History` rows are buttons that open the note, and show the note.
- `src/components/FastingCalendar.tsx`: `DayDetails` rows open the note and show it.
- `src/app/_layout.tsx`: registers the `fast-note` modal.

## State and storage

Saved on the fast in `fasting:v1` → `history[].note`. `saveNote` trims the text and cuts it to 500 characters; an empty note removes the field. Fasts saved before this feature have no note.

## Rules and edge cases

- Only finished fasts can have notes; there is no note on a fast that is running.
- Notes are kept with their fast, so they are dropped when the fast falls out of the 400-fast history.
- If the fast is no longer in history (an old link), the modal says so and offers **Close**.
- Notes stay on the device; they are not sent anywhere.

## Notifications

None.

## Change log

- 2026-12-16: Added notes on fasts: a Notes box in the check-in, a Fast note modal opened from Recent fasts and the calendar, and notes shown in both.
