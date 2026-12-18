import { useColorScheme } from 'react-native';

const light = {
  bg: '#F2F2F7',
  card: '#FFFFFF',
  card2: '#F2F2F7',
  fill: '#E5E5EA',
  text: '#000000',
  text2: '#6C6C70',
  text3: '#8A8A8E',
  separator: '#D1D1D6',
  tint: '#4B48D6',
  tintSoft: '#E8E8FB',
  green: '#248A3D',
  greenFill: '#34C759',
  greenSoft: '#E3F6E8',
  red: '#D70015',
  redSoft: '#FDE7E9',
  orange: '#C93400',
  orangeSoft: '#FFF0E0',
  yellow: '#B25000',
  onTint: '#FFFFFF',
};

const dark: typeof light = {
  bg: '#000000',
  card: '#1C1C1E',
  card2: '#2C2C2E',
  fill: '#3A3A3C',
  text: '#FFFFFF',
  text2: '#AEAEB2',
  text3: '#8E8E93',
  separator: '#38383A',
  tint: '#8F8CFF',
  tintSoft: '#26254A',
  green: '#30D158',
  greenFill: '#30D158',
  greenSoft: '#12301B',
  red: '#FF6961',
  redSoft: '#3A1614',
  orange: '#FF9F0A',
  orangeSoft: '#3A2608',
  yellow: '#FFD60A',
  onTint: '#000000',
};

export type Palette = typeof light;

export function useColors(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export const radius = { sm: 8, md: 12, lg: 16, xl: 22 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const type = {
  largeTitle: { fontSize: 34, fontWeight: '700' as const, letterSpacing: 0.37 },
  title1: { fontSize: 28, fontWeight: '700' as const, letterSpacing: 0.36 },
  title2: { fontSize: 22, fontWeight: '700' as const, letterSpacing: 0.35 },
  title3: { fontSize: 20, fontWeight: '600' as const, letterSpacing: 0.38 },
  headline: { fontSize: 17, fontWeight: '600' as const, letterSpacing: -0.41 },
  body: { fontSize: 17, fontWeight: '400' as const, letterSpacing: -0.41 },
  callout: { fontSize: 16, fontWeight: '400' as const, letterSpacing: -0.32 },
  subhead: { fontSize: 15, fontWeight: '400' as const, letterSpacing: -0.24 },
  footnote: { fontSize: 13, fontWeight: '400' as const, letterSpacing: -0.08 },
  caption: { fontSize: 12, fontWeight: '400' as const, letterSpacing: 0 },
};
