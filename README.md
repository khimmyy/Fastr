<img src="assets/logo/fastr-logo.svg" width="96" alt="Fastr logo" />

# Fastr

A React Native (Expo) app for intermittent fasting and hydration.

## Features

Each feature has a context file in [`docs/context`](docs/context/README.md) with its full behavior, code, data and rules.

- **Fasting timer** ([context](docs/context/fasting-timer.md)): preset plans (12:12, 14:10, 16:8, 18:6, 20:4, OMAD) or a custom 1–72 hour fast. Start now, schedule a start time, or back-date a fast you already began. Shows progress, time left, fasting stage, and recent fasts.
- **Eating window & fasting reminders** ([context](docs/context/eating-window-reminders.md)): after a fast, a countdown shows when your eating window closes. Optional reminders before your fast ends, before your eating window closes, and when it closes (15m, 30m or 1h ahead).
- **Fasting stages** ([context](docs/context/fasting-stages.md)): tap the stage on the timer, or **What happens during a fast?**, to read what tends to happen in your body at each stage, how you may feel, and tips.
- **Post-fast check-in** ([context](docs/context/post-fast-check-in.md)): after each fast, three quick taps (hunger, energy, how it felt). Based on your recent check-ins, Fastr suggests easing off to a shorter plan, stepping up to a longer one, or staying where you are.
- **Personalized plan** ([context](docs/context/personalization.md)): answer a few questions (experience, goal, usual last meal) to get a recommended plan and start time.
- **Water tracking & reminders** ([context](docs/context/water-tracking.md)): log cups (150–500 ml) against a daily goal (with a suggested goal from your weight) and see today's log. Smart hydration reminders at a chosen interval within your active hours: they pause once you reach your goal, come more often while you fast, say how much is left, and the card shows when the next one is due.
- **Progress** ([context](docs/context/progress.md)): current and best fasting streaks, a weekly fasting chart, totals, water goal days, and milestones.
- **App icon & splash screen** ([context](docs/context/app-icon-branding.md)): the "plate clock" logo (a plate with a 16:8 dial and a fork) on a mint background, as the app icon, Android adaptive and themed icon, splash screen and favicon.

Notifications work on iOS and Android only, not in the web build. On Android, reminders arrive on time only if Fastr is allowed to set **Alarms & reminders**; the app asks for this when reminders are on.

## Getting started

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go on your phone, or press `a` for an Android emulator or `w` for the web.

## Install on an Android phone

Builds run in the cloud with [EAS Build](https://docs.expo.dev/build/introduction/), configured in `eas.json`. You need a free expo.dev account.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

When the build finishes, open the link it prints on your phone, download the APK and install it (allow installing from unknown sources when Android asks). To update, build again and install over the old app; your data stays on the phone.

Build profiles in `eas.json`:

- `preview`: an APK to install directly on your own phone.
- `production`: an app bundle for the Google Play Store, with the version code increased automatically.
- `development`: a development build. It needs `expo-dev-client` installed first (`npx expo install expo-dev-client`).

The app declares `SCHEDULE_EXACT_ALARM` so reminders arrive on time. After changing permissions, the icon, the splash screen or other native settings in `app.json`, make a new build and install it.

The Android package name is `com.khimmyy.fastr` (in `app.json`). It can't be changed once the app is on the Play Store.

## Scripts

- `npm start`: start the Expo dev server
- `npm run typecheck`: type-check with TypeScript
- `node assets/logo/build-icons.js "<path to msedge.exe or chrome.exe>"`: render the icon, adaptive icon, splash and favicon PNGs from the logo

## Project structure

```
src/
  app/              Screens (Expo Router)
    (tabs)/         Fast, Water and Progress tabs
    personalize.tsx Personalized plan (modal)
    learn.tsx       Fasting stages learn cards (modal)
    check-in.tsx    Post-fast check-in and plan suggestion (modal)
  components/       Shared UI (progress ring, time picker, bar chart, buttons, exact-alarm notice)
  lib/              Plans, fasting stages, check-in suggestions, stats, water reminder planning, time helpers, notifications, storage
  state/            Fasting and water state (saved on device)
assets/             App icon, adaptive icon, splash and favicon PNGs
  logo/             Logo SVG and the script that renders the PNGs
docs/
  context/          One context file per feature
```

## Data

Everything is stored on the device with AsyncStorage:

- `fasting:v1`: plan, active fast, eating window, fast history (up to 400, each with its check-in answers), profile, reminder settings.
- `water:v1`: cup size, daily goal, logs per day (last 120 days), each day's goal, reminder settings (interval, hours, pause after goal, more while fasting), weight for the suggested goal.

## Documentation rule

Every change updates this README and the affected feature's context file in `docs/context` in the same change. New features get a new context file.
