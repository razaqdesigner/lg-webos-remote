export const colors = {
  bg: '#090B10',
  surface: '#12161F',
  surfaceElevated: '#1A202D',
  surfacePressed: '#252D3F',
  border: '#242B3A',
  borderSubtle: '#1A202D',

  textPrimary: '#F3F6FC',
  textSecondary: '#94A0B8',
  textMuted: '#64708A',

  accent: '#E11D48', // LG crimson-inspired accent
  accentSoft: 'rgba(225, 29, 72, 0.16)',
  accentBorder: 'rgba(225, 29, 72, 0.45)',

  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.16)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.16)',

  // LG remote color buttons
  btnRed: '#EF4444',
  btnGreen: '#22C55E',
  btnYellow: '#EAB308',
  btnBlue: '#3B82F6',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;
