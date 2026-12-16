/** Stroll design tokens: purple + lime on liquid glass, from the validated v3 mockups. One light theme. */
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
  ink2: '#26263F',
  muted: '#4A4A63', // readable on glass
  mutedOnDark: '#B9B9CC',
  page: '#F5F5F9',
  card: '#FFFFFF',
  line: '#EDEDF3',
  line2: '#E3E3EC',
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
} as const;

export const F = {
  medium: 'PlusJakartaSans_500Medium',
  semi: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  heavy: 'PlusJakartaSans_800ExtraBold',
} as const;

export const shadow = {
  shadowColor: '#17172B',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const;

/** Space the floating tab bar takes, so scroll content clears it. */
export const TAB_SPACE = 104;
