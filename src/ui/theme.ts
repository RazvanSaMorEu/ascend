/**
 * Ascend design system: dark-first gym aesthetic.
 * 60% near-black neutral, 30% off-white text and raised surfaces, 10% "volt" accent for actions and progress.
 * Type: 4 sizes (32 / 22 / 16 / 13) × 2 weights (400 / 700). Spacing on the 4/8-pt grid.
 */
const dark = {
  bg: '#070708',
  card: '#121215',
  card2: '#1B1B20',
  fill: '#26262C',
  text: '#F4F4F0',
  text2: '#A1A19B',
  text3: '#6E6E69',
  separator: '#222227',
  border: 'rgba(255,255,255,0.06)',
  tint: '#C8F53C',
  tintHi: '#DDFF6E',
  tintLo: '#A9DB1E',
  tintSoft: 'rgba(200,245,60,0.10)',
  tintGlow: 'rgba(200,245,60,0.35)',
  onTint: '#09090B',
  green: '#4ADE80',
  greenFill: '#4ADE80',
  greenSoft: 'rgba(74,222,128,0.12)',
  red: '#FF6B5E',
  redSoft: 'rgba(255,107,94,0.12)',
  orange: '#FFAA45',
  orangeSoft: 'rgba(255,170,69,0.12)',
  yellow: '#FFD84A',
  blue: '#6AA8FF',
  fire: '#FF7A1A',
  fireHi: '#FFC24A',
  gold: '#F5C451',
};

export type Palette = typeof dark;

/** Always dark: the brand is built on a dark canvas (app.json forces dark too). */
export function useColors(): Palette {
  return dark;
}
export const colors = dark;

export const radius = { sm: 8, md: 14, lg: 20, xl: 28 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };

const display = { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.8, lineHeight: 38 };
const title = { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.4, lineHeight: 28 };
const bodyBold = { fontSize: 16, fontWeight: '700' as const, letterSpacing: -0.2, lineHeight: 22 };
const body = { fontSize: 16, fontWeight: '400' as const, letterSpacing: -0.2, lineHeight: 22 };
const small = { fontSize: 13, fontWeight: '400' as const, letterSpacing: 0, lineHeight: 18 };

export const type = {
  largeTitle: display,
  title1: display,
  title2: title,
  title3: title,
  headline: bodyBold,
  body,
  callout: body,
  subhead: body,
  footnote: small,
  caption: { ...small, letterSpacing: 0.4 },
};
