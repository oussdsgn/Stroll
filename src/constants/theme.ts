/**
 * Stroll design tokens: purple + lime on liquid glass, from the validated v3 mockups. One light theme.
 * Use these instead of literals: C (colours), G (glass surfaces), TYPE (text sizes), R (corner radii),
 * S (spacing) and shadow. Each scale is documented next to it.
 */
export const C = {
  purple: '#7B6CF6',
  purpleDeep: '#5B4BD6',
  purpleInk: '#3F31A8',
  lavender: '#EEEBFF',
  lavender2: '#E2DDFF',
  lime: '#C8F169',
  limeDeep: '#9CCB2F',
  limeSoft: '#EEF9D6',
  limeInk: '#3F5E0A',
  ink: '#17172B',
  muted: '#4A4A63', // readable on glass
  inkOnNight: '#C9C6E8', // secondary text on dark glass
  white: '#FFFFFF',
  page: '#F5F5F9',
  line: '#EDEDF3',
  line2: '#E3E3EC',
  dash: '#C9C9D6', // dashed outlines of days and rounds still to come
  sky: '#3AA7E0',
  skySoft: '#DFF1FB',
  skyInk: '#1D5F80',
  pink: '#E0457A',
  pinkSoft: '#FDE7EE',
  pinkInk: '#8A3352',
  orange: '#F08A3E',
  orangeSoft: '#FFE3CF',
  orangeInk: '#8A3D0B',
  mapBg: '#ECECF2',
  mapPark: '#D8F0A6',
  // Backdrops: the colour behind a screen before its scene or blurred park has drawn.
  grass: '#C9E38D',
  haze: '#CFC7F4',
  pool: '#3FA6DD',
  night: '#1E1A40',
} as const;

/**
 * Glass surfaces. `Glass` (components/glass.tsx) draws the full material with a live blur; `frost` is
 * the same look without the blur, for small repeated items (rows, chips, tiles) over a blurred backdrop.
 */
export const G = {
  frost: 'rgba(255,255,255,0.55)', // fill of a frosted item
  frostHi: 'rgba(255,255,255,0.72)', // brighter fill: inputs, raised summaries
  rim: 'rgba(255,255,255,0.85)', // 1 px edge of a frosted item
  rimSoft: 'rgba(255,255,255,0.7)',
  track: 'rgba(23,23,43,0.08)', // empty part of a bar on light glass
  trackDark: 'rgba(255,255,255,0.15)', // empty part of a bar on dark glass
  frostDark: 'rgba(255,255,255,0.08)', // frosted item on dark glass
  rimDark: 'rgba(255,255,255,0.14)',
} as const;

export type GlassTone = 'light' | 'sheet' | 'purple' | 'lime' | 'sky' | 'dark' | 'darkSheet';

/** The material of each glass tone: the frosted fallback (sheen, rim, blur) and the iOS 26 Liquid Glass tint. */
export const GLASS_TONES: Record<GlassTone, { sheen: [string, string]; rim: string; top: string; blur: 'light' | 'dark'; tint?: string; scheme?: 'light' | 'dark' }> = {
  light: { sheen: ['rgba(255,255,255,0.66)', 'rgba(255,255,255,0.26)'], rim: G.rimSoft, top: 'rgba(255,255,255,0.95)', blur: 'light' },
  sheet: { sheen: ['rgba(255,255,255,0.74)', 'rgba(255,255,255,0.54)'], rim: G.rim, top: C.white, blur: 'light' },
  purple: { sheen: ['rgba(106,91,232,0.97)', 'rgba(91,75,214,0.95)'], rim: 'rgba(255,255,255,0.45)', top: 'rgba(255,255,255,0.65)', blur: 'light', tint: 'rgba(110,94,240,0.78)' },
  lime: { sheen: ['rgba(214,248,130,0.95)', 'rgba(176,226,70,0.8)'], rim: G.rimSoft, top: C.white, blur: 'light', tint: 'rgba(190,236,90,0.85)' },
  sky: { sheen: ['rgba(36,118,160,0.97)', 'rgba(29,95,128,0.96)'], rim: 'rgba(255,255,255,0.6)', top: 'rgba(255,255,255,0.8)', blur: 'light', tint: 'rgba(50,160,225,0.82)' },
  dark: { sheen: ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.06)'], rim: 'rgba(255,255,255,0.22)', top: 'rgba(255,255,255,0.4)', blur: 'dark', tint: 'rgba(30,26,64,0.35)', scheme: 'dark' },
  darkSheet: { sheen: ['rgba(30,26,64,0.66)', 'rgba(20,18,44,0.86)'], rim: 'rgba(255,255,255,0.22)', top: 'rgba(255,255,255,0.35)', blur: 'dark', tint: 'rgba(20,18,44,0.6)', scheme: 'dark' },
};

/** A frosted item: spread into a style (`{ ...frost, borderRadius: R.md }`). */
export const frost = { backgroundColor: G.frost, borderWidth: 1, borderColor: G.rim } as const;

export const F = {
  medium: 'PlusJakartaSans_500Medium',
  semi: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  heavy: 'PlusJakartaSans_800ExtraBold',
} as const;

/** Text sizes by role. Pair with a weight from F (via `<T w>`). */
export const TYPE = {
  micro: 12, // units, tiny captions (12 is the floor for any text)
  label: 12, // secondary lines, tile labels
  body: 14, // default text, list titles
  heading: 17, // section and card titles
  stat: 22, // numbers in tiles
  title: 28, // screen titles, summary headline
  hero: 40, // the big number on a card
  display: 52, // the live-workout number
} as const;

/** Corner radii. Circles use `R.pill`. */
export const R = {
  xs: 4, // bars and ticks
  sm: 12, // small tiles, inputs
  md: 20, // tiles, rows, chips in a sheet
  lg: 28, // cards and glass panels
  sheet: 36, // bottom sheets
  pill: 999, // pills and circles
} as const;

/** Spacing on a 2 pt grid: steps of 4, with half steps where a layout needs them. */
export const S = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

/** The soft purple shadow under floating glass (tab bar, raised cards). */
export const shadow = {
  shadowColor: '#2B226E',
  shadowOpacity: 0.14,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
} as const;

/** Space the floating tab bar takes, so scroll content clears it. */
export const TAB_SPACE = 104;
