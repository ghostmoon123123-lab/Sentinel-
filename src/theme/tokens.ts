/**
 * SENTINEL design tokens.
 *
 * The palette is deliberately restrained: cool neutral greys, a single ink-blue
 * accent for interaction, and muted status colours that are reserved for
 * meaning (never decoration). Every status colour has a matching "wash" for
 * tinted backgrounds so badges stay legible in both appearances.
 */
import { Platform } from 'react-native';

export type ColorScheme = 'light' | 'dark';

const light = {
  background: '#F3F4F7',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  surfaceMuted: '#ECEEF2',
  fill: 'rgba(118, 124, 140, 0.12)',
  fillStrong: 'rgba(118, 124, 140, 0.2)',
  separator: 'rgba(60, 66, 82, 0.12)',
  border: 'rgba(60, 66, 82, 0.08)',

  text: '#0D1017',
  textSecondary: '#5A6172',
  textTertiary: '#8C93A3',
  textInverse: '#FFFFFF',

  brand: '#15213A',
  accent: '#2C59D6',
  accentWash: 'rgba(44, 89, 214, 0.1)',

  success: '#1D8755',
  successWash: 'rgba(29, 135, 85, 0.1)',
  warning: '#B8730F',
  warningWash: 'rgba(184, 115, 15, 0.11)',
  danger: '#C33B33',
  dangerWash: 'rgba(195, 59, 51, 0.1)',
  critical: '#9C1F18',
  criticalWash: 'rgba(156, 31, 24, 0.1)',
  info: '#4A6585',
  infoWash: 'rgba(74, 101, 133, 0.1)',

  demo: '#7A4FD0',
  demoWash: 'rgba(122, 79, 208, 0.1)',

  shadow: 'rgba(16, 22, 38, 0.08)',
  overlay: 'rgba(10, 12, 18, 0.35)',
};

export type Palette = typeof light;

const dark: Palette = {
  background: '#0A0B0E',
  surface: '#15171C',
  surfaceRaised: '#1C1F25',
  surfaceMuted: '#1C1F25',
  fill: 'rgba(140, 147, 163, 0.16)',
  fillStrong: 'rgba(140, 147, 163, 0.26)',
  separator: 'rgba(200, 206, 220, 0.12)',
  border: 'rgba(200, 206, 220, 0.08)',

  text: '#F2F4F8',
  textSecondary: '#A3AABA',
  textTertiary: '#6E7586',
  textInverse: '#0D1017',

  brand: '#E7ECF7',
  accent: '#6F95FF',
  accentWash: 'rgba(111, 149, 255, 0.14)',

  success: '#45C084',
  successWash: 'rgba(69, 192, 132, 0.14)',
  warning: '#E3A23E',
  warningWash: 'rgba(227, 162, 62, 0.14)',
  danger: '#EF6B62',
  dangerWash: 'rgba(239, 107, 98, 0.14)',
  critical: '#FF8A80',
  criticalWash: 'rgba(255, 138, 128, 0.14)',
  info: '#8EA6C6',
  infoWash: 'rgba(142, 166, 198, 0.14)',

  demo: '#B39BFF',
  demoWash: 'rgba(179, 155, 255, 0.14)',

  shadow: 'rgba(0, 0, 0, 0.4)',
  overlay: 'rgba(0, 0, 0, 0.55)',
};

export const palettes: Record<ColorScheme, Palette> = { light, dark };

export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

/** iOS text styles, tuned slightly tighter for a denser information display. */
export const type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' as const, letterSpacing: 0.37 },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, letterSpacing: 0.36 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: 0.35 },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600' as const, letterSpacing: 0.38 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const, letterSpacing: -0.41 },
  body: { fontSize: 17, lineHeight: 23, fontWeight: '400' as const, letterSpacing: -0.41 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' as const, letterSpacing: -0.32 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' as const, letterSpacing: -0.24 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const, letterSpacing: -0.08 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const, letterSpacing: 0 },
  overline: { fontSize: 11, lineHeight: 13, fontWeight: '600' as const, letterSpacing: 0.6 },
} as const;

export type TypeVariant = keyof typeof type;

export const fonts = {
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  rounded: Platform.select({ ios: 'ui-rounded', default: undefined }),
};

export const maxContentWidth = 720;
