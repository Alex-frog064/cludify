export type ThemeMode = 'light' | 'dark';

const lightColors = {
  primary: '#1A5FD0',
  primaryPressed: '#1449A3',
  navy: '#0B2A5B',
  primarySoft: '#E8F1FE',
  background: '#FFFFFF',
  surface: '#F5F8FD',
  textPrimary: '#0B2A5B',
  textSecondary: '#475569',
  textDisabled: '#94A3B8',
  border: '#D5DEEB',
  success: '#15803D',
  error: '#DC2626',
  warning: '#B45309',
  info: '#1A5FD0',
  accent: '#38BDF8',
  white: '#FFFFFF',
  overlay: 'rgba(11, 42, 91, 0.48)',
};

const darkColors = {
  primary: '#5B9BFF',
  primaryPressed: '#82B2FF',
  navy: '#F1F5F9',
  primarySoft: '#16294A',
  background: '#0B1220',
  surface: '#121C30',
  textPrimary: '#F1F5F9',
  textSecondary: '#A8B5C9',
  textDisabled: '#71819A',
  border: '#26364F',
  success: '#4ADE80',
  error: '#F87171',
  warning: '#FBBF24',
  info: '#5B9BFF',
  accent: '#38BDF8',
  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.64)',
};

const withLegacyAliases = (palette: typeof lightColors) => ({
  ...palette,
  ink: palette.textPrimary,
  muted: palette.textSecondary,
  secondary: palette.textSecondary,
  teal: palette.primary,
  tealDark: palette.navy,
  tealPale: palette.primarySoft,
  canvas: palette.background,
  line: palette.border,
  green: palette.success,
  gold: palette.warning,
  map: palette.background,
  soft: palette.primarySoft,
  highlightSoft: palette.primarySoft,
});

const lightPalette = withLegacyAliases(lightColors);
const darkPalette = withLegacyAliases(darkColors);

export const colors = { ...lightPalette };
export const secondaryColors = {
  ...lightPalette,
  highlight: lightPalette.primarySoft,
};

export const typography = {
  fontFamily: {
    body: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semiBold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    heading: 'PlusJakartaSans_600SemiBold',
    headingBold: 'PlusJakartaSans_700Bold',
  },
  fontSize: {
    label: 12,
    body: 16,
    secondary: 14,
    name: 18,
    section: 20,
    title: 26,
    display: 32,
  },
  lineHeight: {
    compact: 18,
    body: 24,
    section: 28,
    title: 34,
    display: 40,
  },
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  input: 12,
  button: 12,
  card: 16,
  panel: 20,
  pill: 999,
} as const;

export const shadows = {
  card: {
    shadowColor: '#0B2A5B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 2,
  },
  floating: {
    shadowColor: '#0B2A5B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
} as const;

const styleRefreshers: (() => void)[] = [];

export function createThemedStyles<T extends object>(factory: () => T): T {
  let styles = factory();
  styleRefreshers.push(() => {
    styles = factory();
  });
  return new Proxy({} as T, {
    get: (_target, key: string | symbol) => styles[key as keyof T],
  });
}

export function setThemeMode(mode: ThemeMode) {
  const palette = mode === 'dark' ? darkPalette : lightPalette;
  Object.assign(colors, palette);
  Object.assign(secondaryColors, palette, { highlight: palette.primarySoft });
  styleRefreshers.forEach((refresh) => refresh());
}

export const profilePalette = {
  get canvas() { return colors.canvas; },
  get white() { return colors.white; },
  get surface() { return colors.surface; },
  get ink() { return colors.ink; },
  get primary() { return colors.teal; },
  get secondary() { return colors.muted; },
  get light() { return colors.tealPale; },
  get neutral() { return colors.line; },
};
