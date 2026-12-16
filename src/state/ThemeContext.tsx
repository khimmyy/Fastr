import { createContext, ReactNode, useContext, useMemo } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';

import { usePersistentState } from '../lib/storage';
import { Colors, darkColors, lightColors } from '../lib/theme';

/** The style objects StyleSheet.create accepts. */
type NamedStyles = Parameters<typeof StyleSheet.create>[0];

export type ThemePreference = 'system' | 'light' | 'dark';

type ThemeValue = {
  colors: Colors;
  /** The scheme in use after applying the preference. */
  scheme: 'light' | 'dark';
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeValue>({
  colors: lightColors,
  scheme: 'light',
  preference: 'system',
  setPreference: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [settings, setSettings] = usePersistentState<{ theme: ThemePreference }>('settings:v1', { theme: 'system' });
  const preference = settings.theme;
  const scheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<ThemeValue>(
    () => ({
      colors: scheme === 'dark' ? darkColors : lightColors,
      scheme,
      preference,
      setPreference: (theme) => setSettings((s) => ({ ...s, theme })),
    }),
    [scheme, preference, setSettings],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

/**
 * Like StyleSheet.create, but from a function of the active colors. Returns a
 * hook; each palette's styles are created once and reused.
 *
 *   const useStyles = createStyles((colors) => ({ title: { color: colors.text } }));
 *   const styles = useStyles();
 */
export function createStyles<S extends NamedStyles>(factory: (colors: Colors) => S & NamedStyles) {
  const cache = new Map<Colors, Readonly<S>>();
  return function useStyles(): Readonly<S> {
    const { colors } = useTheme();
    let styles = cache.get(colors);
    if (!styles) {
      styles = StyleSheet.create(factory(colors));
      cache.set(colors, styles);
    }
    return styles;
  };
}
