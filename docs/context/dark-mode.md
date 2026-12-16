# Dark mode & settings

Fastr has a light and a dark theme. By default it follows the phone's setting; the user can also pick Light or Dark.

## What the user can do

- **Open Settings** with the gear icon next to **Personalize** at the top of the Fast tab.
- **Appearance:** choose **System** (match the phone, the default), **Light**, or **Dark**. The change applies at once on every screen, including the tab bar, modal headers and the status bar.

## Files

- `src/lib/theme.ts`: `lightColors` and `darkColors` (same keys, type `Colors`), plus `radius` and `spacing`.
- `src/state/ThemeContext.tsx`: `ThemeProvider`, `useTheme()` (returns `colors`, `scheme`, `preference`, `setPreference`), and `createStyles(colors => styles)`, which returns a `useStyles()` hook and creates each palette's StyleSheet once.
- `src/app/settings.tsx`: the Settings modal with the Appearance choice.
- `src/app/_layout.tsx`: wraps the app in `ThemeProvider`; sets the StatusBar style, the header colors, and the root background (with `expo-system-ui`) from the theme.
- `app.json`: `userInterfaceStyle: "automatic"`, so the app receives the phone's light or dark setting.
- Every screen and component reads colors from `useTheme()` and styles from its own `useStyles()`.

## State and storage

`settings:v1` in AsyncStorage: `{ theme: 'system' | 'light' | 'dark' }`, default `system`.

## Rules and edge cases

- New code must not import a fixed palette or hard-code colors: use `const { colors } = useTheme()` and `createStyles`. Text on primary, accent, water or danger fills uses `colors.onPrimary`.
- Dark colors keep the same hues as light: brand green `#2FA584`, water blue `#4A9CEB`, amber `#F2A541`, on a dark green-grey background (`#0F1513`) with cards at `#18211E`.
- The app icon and splash screen stay mint in both themes.
- `expo-system-ui` is required for `userInterfaceStyle` to work on Android. Changing `userInterfaceStyle` needs a new build.
- Until the saved setting loads (a moment after launch), the theme follows the phone.

## Notifications

None.

## Change log

- 2026-12-16: Added dark mode (System / Light / Dark) and a Settings screen. All screens moved from the fixed `colors` object to `useTheme` and `createStyles`. Installed `expo-system-ui`; `userInterfaceStyle` is now `automatic`.
