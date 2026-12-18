/**
 * Ascend's own drawn illustrations: they replace emoji everywhere.
 * Flame (streaks), Trophy (PRs), Medal (placings), Shield (rank badges), Mark (logo).
 */
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { Rank, Tier } from '@/lib/standards';
import { TIER_COLOR } from '@/lib/standards';

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('')}`;
}

let uid = 0;
const nextId = (p: string) => `${p}${++uid}`;

/** Layered gradient flame. `lit=false` renders a cold grey flame (streak at risk / none). */
export function Flame({ size = 32, lit = true }: { size?: number; lit?: boolean }) {
  const id = nextId('fl');
  const [o1, o2, m1, m2, core] = lit ? ['#FFB13B', '#E8380D', '#FFD35A', '#FF7A1A', '#FFF4C2'] : ['#7A7A82', '#3E3E46', '#9A9AA2', '#5C5C64', '#C8C8CE'];
  return (
    <Svg width={size} height={size * 1.15} viewBox="0 0 100 115">
      <Defs>
        <LinearGradient id={`${id}o`} x1="0.5" y1="0" x2="0.5" y2="1">
          <Stop offset="0" stopColor={o1} />
          <Stop offset="1" stopColor={o2} />
        </LinearGradient>
        <LinearGradient id={`${id}m`} x1="0.5" y1="0" x2="0.5" y2="1">
          <Stop offset="0" stopColor={m1} />
          <Stop offset="1" stopColor={m2} />
        </LinearGradient>
        <RadialGradient id={`${id}c`} cx="50%" cy="70%" r="50%">
          <Stop offset="0" stopColor={core} />
          <Stop offset="1" stopColor={m1} />
        </RadialGradient>
      </Defs>
      {/* outer flame */}
      <Path
        d="M50 3 C56 22 74 30 80 50 C84 38 82 30 80 24 C94 38 100 58 96 76 C91 98 72 112 50 112 C28 112 9 98 4 76 C0 58 8 42 20 32 C20 42 24 50 30 54 C28 34 38 16 50 3 Z"
        fill={`url(#${id}o)`}
      />
      {/* middle */}
      <Path d="M52 30 C56 46 70 52 72 68 C74 60 73 55 71 50 C80 60 82 74 78 86 C73 100 62 106 50 106 C36 106 25 98 22 84 C20 72 26 62 34 56 C35 64 38 69 43 72 C41 56 46 42 52 30 Z" fill={`url(#${id}m)`} />
      {/* core */}
      <Path d="M50 62 C53 72 62 76 63 86 C64 96 57 102 50 102 C42 102 36 97 36 89 C36 82 40 77 44 74 C45 79 47 81 49 82 C47 74 47 68 50 62 Z" fill={`url(#${id}c)`} />
    </Svg>
  );
}

/** Gold trophy cup. */
export function Trophy({ size = 32, tone = '#F5C451' }: { size?: number; tone?: string }) {
  const id = nextId('tr');
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={shade(tone, 0.45)} />
          <Stop offset="0.5" stopColor={tone} />
          <Stop offset="1" stopColor={shade(tone, -0.45)} />
        </LinearGradient>
      </Defs>
      <Path d="M24 18 C10 18 8 30 12 38 C16 46 26 50 32 50" stroke={shade(tone, -0.2)} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d="M76 18 C90 18 92 30 88 38 C84 46 74 50 68 50" stroke={shade(tone, -0.2)} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d="M24 10 H76 V34 C76 52 64 62 50 62 C36 62 24 52 24 34 Z" fill={`url(#${id}g)`} />
      <Path d="M32 16 C32 36 36 48 44 54" stroke="#fff" strokeOpacity={0.45} strokeWidth={4} fill="none" strokeLinecap="round" />
      <Rect x={44} y={60} width={12} height={14} fill={shade(tone, -0.25)} />
      <Path d="M30 76 H70 L74 90 H26 Z" fill={`url(#${id}g)`} />
      <Rect x={22} y={88} width={56} height={6} rx={3} fill={shade(tone, -0.4)} />
    </Svg>
  );
}

const MEDAL = { 1: '#F5C451', 2: '#C9CED6', 3: '#D08A4E' } as const;
/** Podium medal with ribbon. */
export function Medal({ place, size = 28 }: { place: 1 | 2 | 3; size?: number }) {
  const id = nextId('md');
  const tone = MEDAL[place];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={shade(tone, 0.5)} />
            <Stop offset="1" stopColor={shade(tone, -0.4)} />
          </LinearGradient>
        </Defs>
        <Path d="M30 0 L46 34 L38 40 L20 6 Z" fill="#5B6BFF" />
        <Path d="M70 0 L54 34 L62 40 L80 6 Z" fill="#3B48C8" />
        <Circle cx={50} cy={62} r={34} fill={`url(#${id}g)`} />
        <Circle cx={50} cy={62} r={26} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={3} />
      </Svg>
      <Text style={{ marginTop: size * 0.24, fontSize: size * 0.34, fontWeight: '800', color: '#1A1408' }}>{place}</Text>
    </View>
  );
}

/** Ascend double-chevron mark. */
export function Mark({ size = 32, color = '#C8F53C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M22 48 L50 22 L78 48" stroke={color} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M22 76 L50 50 L78 76" stroke={color} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const SHIELD = 'M50 4 L92 17 V52 C92 80 73 98 50 110 C27 98 8 80 8 52 V17 Z';
const INNER = 'M50 15 L82 25 V53 C82 74 68 88 50 97 C32 88 18 74 18 53 V25 Z';
const TIER_RANK: Record<Tier, number> = { Iron: 0, Bronze: 1, Silver: 2, Gold: 3, Platinum: 4, Diamond: 5, Ascendant: 6 };

/** Metallic shield rank badge. Higher tiers get laurels, wings and a crown. */
export function Shield({ rank, size = 44 }: { rank: Rank; size?: number }) {
  const id = nextId('sh');
  const base = TIER_COLOR[rank.tier];
  const lvl = TIER_RANK[rank.tier];
  const w = size;
  const h = size * 1.12;
  const numeral = rank.tier === 'Ascendant' ? '' : rank.division;
  const unranked = rank.score <= 0;
  const col = unranked ? '#4A4A52' : base;
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Rank ${unranked ? 'unranked' : rank.label}`}>
      <Svg width={w} height={h} viewBox="-12 -8 124 128" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={`${id}m`} x1="0.1" y1="0" x2="0.9" y2="1">
            <Stop offset="0" stopColor={shade(col, 0.55)} />
            <Stop offset="0.35" stopColor={col} />
            <Stop offset="0.7" stopColor={shade(col, -0.35)} />
            <Stop offset="1" stopColor={shade(col, 0.1)} />
          </LinearGradient>
          <LinearGradient id={`${id}i`} x1="0.5" y1="0" x2="0.5" y2="1">
            <Stop offset="0" stopColor={shade(col, -0.55)} />
            <Stop offset="1" stopColor={shade(col, -0.78)} />
          </LinearGradient>
          <LinearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0.25" stopColor="#fff" stopOpacity={0} />
            <Stop offset="0.42" stopColor="#fff" stopOpacity={0.35} />
            <Stop offset="0.55" stopColor="#fff" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {/* wings (Diamond+) */}
        {lvl >= 5 && (
          <G fill={`url(#${id}m)`}>
            <Path d="M10 30 C-6 34 -12 50 -10 66 C-4 58 2 54 10 52 C2 62 0 72 2 82 C8 72 14 66 20 62 Z" />
            <Path d="M90 30 C106 34 112 50 110 66 C104 58 98 54 90 52 C98 62 100 72 98 82 C92 72 86 66 80 62 Z" />
          </G>
        )}
        {/* laurels (Gold, Platinum) */}
        {(lvl === 3 || lvl === 4) && (
          <G stroke={shade(col, 0.2)} strokeWidth={4} fill="none" strokeLinecap="round">
            <Path d="M14 100 C0 86 -4 62 4 40" />
            <Path d="M86 100 C100 86 104 62 96 40" />
            {[48, 62, 76, 90].map((y, i) => (
              <G key={y}>
                <Ellipse cx={i % 2 ? 1 : 2} cy={y} rx={5} ry={2.6} fill={shade(col, 0.1)} stroke="none" transform={`rotate(-40 2 ${y})`} />
                <Ellipse cx={i % 2 ? 99 : 98} cy={y} rx={5} ry={2.6} fill={shade(col, 0.1)} stroke="none" transform={`rotate(40 98 ${y})`} />
              </G>
            ))}
          </G>
        )}
        {/* crown (Ascendant) */}
        {lvl === 6 && <Path d="M30 4 L36 -6 L44 2 L50 -8 L56 2 L64 -6 L70 4 Z" fill={`url(#${id}m)`} />}
        <Path d={SHIELD} fill={`url(#${id}m)`} stroke={shade(col, -0.6)} strokeWidth={2} />
        <Path d={INNER} fill={`url(#${id}i)`} stroke={shade(col, 0.35)} strokeOpacity={0.8} strokeWidth={2.5} />
        {/* bevel rivets (Bronze+) */}
        {lvl >= 1 && (
          <G fill={shade(col, 0.45)}>
            <Circle cx={22} cy={24} r={2.4} />
            <Circle cx={78} cy={24} r={2.4} />
          </G>
        )}
        {/* top star (Silver+) */}
        {lvl >= 2 && <Path d="M50 18 L52.4 23.2 L58 23.6 L53.6 27.2 L55 32.6 L50 29.6 L45 32.6 L46.4 27.2 L42 23.6 L47.6 23.2 Z" fill={shade(col, 0.5)} />}
        {lvl === 6 && <Path d="M50 40 L66 56 L50 82 L34 56 Z" fill={shade(col, 0.4)} stroke="#fff" strokeOpacity={0.6} strokeWidth={2} />}
        <Path d={SHIELD} fill={`url(#${id}s)`} />
      </Svg>
      {!!numeral && (
        <Text
          style={{
            marginTop: h * 0.1,
            fontSize: size * 0.3,
            fontWeight: '800',
            color: unranked ? '#9A9AA2' : shade(col, 0.75),
            letterSpacing: 0.5,
            textShadowColor: 'rgba(0,0,0,0.6)',
            textShadowRadius: 3,
            textShadowOffset: { width: 0, height: 1 },
          }}>
          {numeral}
        </Text>
      )}
    </View>
  );
}
