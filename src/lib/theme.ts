export const colors = {
  bg: '#F6F1ED',
  card: '#FFFFFF',
  cardHi: '#F1EAE4',
  border: '#EDE4DD',
  text: '#1E1B18',
  muted: '#7D7570',
  faint: '#BDB3AC',
  accent: '#F7731C',
  accentSoft: '#FFDCC4',
  brown: '#5B2A10',
  dark: '#2A2522',
  violet: '#A2470F',
  violetSoft: '#F7E4D7',
  success: '#7FA531',
  successSoft: '#E6F2CF',
  danger: '#E5484D',
  white: '#FFFFFF',
};

export const radius = { sm: 12, md: 18, lg: 26, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const shadow = { boxShadow: '0px 4px 18px rgba(91, 42, 16, 0.07)' } as const;

/** Pastel tile palettes for habit icons. */
export const TILE_COLORS = {
  peach: { bg: '#FFE4D1', fg: '#E8742A' },
  green: { bg: '#E6F2CF', fg: '#6F9426' },
  pink: { bg: '#FBE0F1', fg: '#C8559F' },
  blue: { bg: '#DDEBFA', fg: '#3F7BBE' },
  lilac: { bg: '#ECE4FB', fg: '#7B55C9' },
  yellow: { bg: '#FFF1C7', fg: '#B88A0C' },
} as const;
export type TileColor = keyof typeof TILE_COLORS;
export const TILE_KEYS = Object.keys(TILE_COLORS) as TileColor[];

/** Bold bar colours used in the insights chart. */
export const BAR_COLORS = ['#4A2C25', '#A2470F', '#8DA33B', '#E58BCB', '#3F7BBE', '#7B55C9'];

export const fonts = {
  regular: 'Urbanist_500Medium',
  medium: 'Urbanist_600SemiBold',
  bold: 'Urbanist_700Bold',
  heavy: 'Urbanist_800ExtraBold',
};
