# Fastr

A React Native (Expo) app for intermittent fasting and hydration.

## Features

- **Fasting timer**: preset plans (12:12, 14:10, 16:8, 18:6, 20:4, OMAD) or a custom 1–72 hour fast. Start now, schedule a start time, or back-date a fast you already began. Shows progress, time left, fasting stage, and recent fasts.
- **Personalized plan**: answer a few questions (experience, goal, usual last meal) to get a recommended plan and start time.
- **Water tracker**: log cups (150–500 ml), set a daily goal, and see today's intake.
- **Water reminders**: daily reminders at a chosen interval within your active hours (iOS and Android).

## Getting started

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go on your phone, or press `a` for an Android emulator or `w` for the web.

## Scripts

- `npm start`: start the Expo dev server
- `npm run typecheck`: type-check with TypeScript

## Project structure

```
src/
  app/            Screens (Expo Router)
    (tabs)/       Fast and Water tabs
    personalize.tsx
  components/     Shared UI (progress ring, time picker, buttons)
  lib/            Plans, time helpers, notifications, storage
  state/          Fasting and water state (saved on device)
```
