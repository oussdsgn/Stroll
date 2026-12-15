/** Stroll design tokens, taken from the validated mockups. One bright, light theme. */
export const C = {
  green: '#2FA84F',
  deep: '#1E7A3A',
  forest: '#133D22',
  moss: '#1D5230',
  mossLine: '#2C6A40',
  lime: '#B8E86B',
  leaf: '#81C74A',
  heroSky: '#3E8B6A',
  restCard: '#C6E7C2',
  cream: '#F4F9EE',
  card: '#FFFFFF',
  ink: '#18301F',
  muted: '#56695B',
  softText: '#A9D9A0',
  line: '#E4EEDB',
  divider: '#EEF3E8',
  orange: '#FF7A45',
  orangeBg: '#FFE6DA',
  orangeInk: '#B83C12',
  blue: '#2F8CF0',
  blueBg: '#DCEBFF',
  blueInk: '#1D5FB0',
  sun: '#F5A524',
  sunBg: '#FFF1CF',
  sunInk: '#85601A',
  pink: '#F2546B',
  greenBg: '#E2F5DD',
  stop: '#FF6B5B',
} as const;

export const F = {
  display: 'Baloo2_800ExtraBold',
  body: 'Nunito_700Bold',
  bodyBold: 'Nunito_800ExtraBold',
  bodyBlack: 'Nunito_900Black',
} as const;

export const shadow = {
  shadowColor: '#1E5028',
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;

/** Height of the floating tab bar plus its gap, so scroll content clears it. */
export const TAB_SPACE = 100;
