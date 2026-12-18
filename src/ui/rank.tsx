import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { TIER_COLOR, type Rank, type Tier } from '@/lib/standards';
import type { Muscle } from '@/lib/types';
import { T } from './kit';
import { useColors } from './theme';

/** Hexagonal tier badge with the division numeral. */
export function RankBadge({ rank, size = 44 }: { rank: Rank; size?: number }) {
  const color = TIER_COLOR[rank.tier];
  const s = size;
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${s / 2 + (s / 2 - 2) * Math.cos(a)},${s / 2 + (s / 2 - 2) * Math.sin(a)}`;
  }).join(' ');
  const inner = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${s / 2 + (s / 2 - 7) * Math.cos(a)},${s / 2 + (s / 2 - 7) * Math.sin(a)}`;
  }).join(' ');
  return (
    <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Rank ${rank.label}`}>
      <Svg width={s} height={s} style={{ position: 'absolute' }}>
        <Path d={`M${pts.split(' ').join(' L')} Z`} fill={color} />
        <Path d={`M${inner.split(' ').join(' L')} Z`} fill="#FFFFFF" opacity={0.18} />
      </Svg>
      <T v="caption" color="#FFFFFF" weight="800" style={{ fontSize: s * 0.26 }}>
        {rank.tier === 'Ascendant' ? 'A' : rank.division}
      </T>
    </View>
  );
}

export function tierColor(t: Tier) {
  return TIER_COLOR[t];
}

type Fill = Partial<Record<Muscle, string>>;

/** Simple front/back figure with muscles shaded by rank colour. */
export function BodyMap({ fills, width = 300, onPress }: { fills: Fill; width?: number; onPress?: (m: Muscle) => void }) {
  const c = useColors();
  const base = c.fill;
  const f = (m: Muscle) => fills[m] ?? base;
  const h = width * 0.95;
  const p = (m: Muscle) => (onPress ? { onPress: () => onPress(m) } : {});
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
      <View style={{ alignItems: 'center' }}>
        <Svg width={width / 2} height={h} viewBox="0 0 140 240">
          <Figure back={false} f={f} p={p} head={c.card2} />
        </Svg>
        <T v="caption" color={c.text2}>Front</T>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Svg width={width / 2} height={h} viewBox="0 0 140 240">
          <Figure back f={f} p={p} head={c.card2} />
        </Svg>
        <T v="caption" color={c.text2}>Back</T>
      </View>
    </View>
  );
}

function Figure({ back, f, p, head }: { back: boolean; f: (m: Muscle) => string; p: (m: Muscle) => { onPress?: () => void }; head: string }) {
  return (
    <G>
      <Circle cx={70} cy={22} r={14} fill={head} />
      <Rect x={62} y={34} width={16} height={10} rx={4} fill={head} />
      {/* shoulders */}
      <Ellipse cx={42} cy={56} rx={13} ry={11} fill={f('shoulders')} {...p('shoulders')} />
      <Ellipse cx={98} cy={56} rx={13} ry={11} fill={f('shoulders')} {...p('shoulders')} />
      {back ? (
        <>
          <Path d="M52 46 Q70 40 88 46 L92 96 Q70 106 48 96 Z" fill={f('back')} {...p('back')} />
          <Rect x={54} y={98} width={32} height={14} rx={6} fill={f('back')} {...p('back')} />
          <Ellipse cx={60} cy={126} rx={12} ry={12} fill={f('glutes')} {...p('glutes')} />
          <Ellipse cx={80} cy={126} rx={12} ry={12} fill={f('glutes')} {...p('glutes')} />
          <Rect x={30} y={66} width={14} height={30} rx={7} fill={f('triceps')} {...p('triceps')} />
          <Rect x={96} y={66} width={14} height={30} rx={7} fill={f('triceps')} {...p('triceps')} />
          <Rect x={50} y={140} width={18} height={44} rx={9} fill={f('hamstrings')} {...p('hamstrings')} />
          <Rect x={72} y={140} width={18} height={44} rx={9} fill={f('hamstrings')} {...p('hamstrings')} />
          <Rect x={52} y={190} width={14} height={34} rx={7} fill={f('calves')} {...p('calves')} />
          <Rect x={74} y={190} width={14} height={34} rx={7} fill={f('calves')} {...p('calves')} />
        </>
      ) : (
        <>
          <Rect x={52} y={46} width={17} height={24} rx={7} fill={f('chest')} {...p('chest')} />
          <Rect x={71} y={46} width={17} height={24} rx={7} fill={f('chest')} {...p('chest')} />
          <Rect x={56} y={74} width={28} height={38} rx={8} fill={f('core')} {...p('core')} />
          <Rect x={30} y={66} width={14} height={30} rx={7} fill={f('biceps')} {...p('biceps')} />
          <Rect x={96} y={66} width={14} height={30} rx={7} fill={f('biceps')} {...p('biceps')} />
          <Rect x={54} y={114} width={32} height={20} rx={8} fill={f('glutes')} opacity={0.55} {...p('glutes')} />
          <Rect x={50} y={136} width={18} height={48} rx={9} fill={f('quads')} {...p('quads')} />
          <Rect x={72} y={136} width={18} height={48} rx={9} fill={f('quads')} {...p('quads')} />
          <Rect x={52} y={190} width={14} height={34} rx={7} fill={f('calves')} opacity={0.6} {...p('calves')} />
          <Rect x={74} y={190} width={14} height={34} rx={7} fill={f('calves')} opacity={0.6} {...p('calves')} />
        </>
      )}
      {/* forearms */}
      <Rect x={26} y={100} width={13} height={30} rx={6} fill={f('forearms')} {...p('forearms')} />
      <Rect x={101} y={100} width={13} height={30} rx={6} fill={f('forearms')} {...p('forearms')} />
    </G>
  );
}
