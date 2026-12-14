# App icon & splash screen

Fastr's logo, the "plate clock", is used as the app icon, the Android adaptive icon, the splash screen and the web favicon.

## What the user can do

- See the Fastr icon on the home screen and in the app drawer. On Android 13+, themed icons use the monochrome version.
- See the logo on a mint background while the app starts.

## The logo

A white plate holding a 16:8 dial (green = fasting hours, amber = eating hours), with a green fork on the left. It stands for when you eat and how much, so it also fits future calorie features.

Colors (from `src/lib/theme.ts`): green `#1F8A70`, amber `#F2A541`, mint background `#DDF1EA`, white plate.

## Files

- `assets/logo/fastr-logo.svg`: the logo on its rounded mint tile, for use outside the app (store listing, README, social).
- `assets/logo/build-icons.js`: draws the logo and renders every PNG below with headless Edge or Chrome. Edit the logo here, then run it again:
  ```bash
  node assets/logo/build-icons.js "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
  ```
- Generated PNGs in `assets/`:

| File | Size | Content |
|---|---|---|
| `icon.png` | 1024 | Full mint square, no transparency or rounded corners (iOS masks it) |
| `android-icon-foreground.png` | 1024 | Logo at 74% on transparent, inside the 66% adaptive-icon safe circle |
| `android-icon-background.png` | 1024 | Solid mint |
| `android-icon-monochrome.png` | 1024 | White outline plate, fasting slice and fork, for themed icons |
| `splash-icon.png` | 1024 | Logo at 90% on transparent |
| `favicon.png` | 48 | Rounded mint tile with the logo |

## Configuration (`app.json`)

- `icon`: `./assets/icon.png`.
- `android.adaptiveIcon`: foreground, background and monochrome images above; `backgroundColor` `#DDF1EA`.
- Splash: the `expo-splash-screen` config plugin with `image` `./assets/splash-icon.png`, `imageWidth` 200, `resizeMode` `contain`, `backgroundColor` `#DDF1EA`. The `expo-splash-screen` package is installed for this.
- `web.favicon`: `./assets/favicon.png`.

## Rules and edge cases

- Icon and splash changes are native: they only show after a new build is installed. Expo Go keeps its own icon.
- Keep the Android foreground inside the centre 66% circle, or launchers that use circle masks will crop the fork.
- The monochrome image drops the amber slice and the filled plate, since themed icons use one color.

## Change log

- 2026-12-14: Created. Plate clock logo chosen from eight options; replaced the default Expo icon, adaptive icon, splash and favicon; added the `expo-splash-screen` plugin.
