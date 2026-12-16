/**
 * Color palettes for light and dark mode. Screens read the active palette with
 * `useTheme()` and build styles with `createStyles` (src/state/ThemeContext.tsx).
 */
export const lightColors = {
  background: '#F6F8F7',
  card: '#FFFFFF',
  text: '#1B2420',
  muted: '#6B7A73',
  border: '#E3E9E6',
  primary: '#1F8A70', // fasting green
  primarySoft: '#DDF1EA',
  /** Text and icons on primary, accent, water and danger fills. */
  onPrimary: '#FFFFFF',
  accent: '#F2A541', // goal reached
  accentSoft: '#FDF1DF',
  water: '#2E86DE',
  waterSoft: '#DCEBFA',
  danger: '#D64545',
  track: '#E8EEEB',
};

export type Colors = typeof lightColors;

export const darkColors: Colors = {
  background: '#0F1513',
  card: '#18211E',
  text: '#E7EEEA',
  muted: '#93A39B',
  border: '#2A3632',
  primary: '#2FA584',
  primarySoft: '#16332B',
  onPrimary: '#FFFFFF',
  accent: '#F2A541',
  accentSoft: '#3A2C17',
  water: '#4A9CEB',
  waterSoft: '#15283B',
  danger: '#E06262',
  track: '#25302C',
};

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };

export const spacing = (n: number) => n * 4;
