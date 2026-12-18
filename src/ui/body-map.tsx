import { memo, useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop, Line } from 'react-native-svg';

import { ANATOMY, type AnatomyPart } from '@/data/anatomy';
import type { Muscle } from '@/lib/types';
import { useColors } from './theme';

type Fill = Partial<Record<Muscle, string>>;

/** Fibre direction (degrees from vertical) per anatomical slug, for the figure's left side. Right side mirrors. */
const FIBRE: Record<string, number> = {
  chest: -62, abs: 0, obliques: 38, biceps: -6, triceps: 6, forearm: -10, deltoids: 18, trapezius: -48,
  'upper-back': 42, 'lower-back': 0, quadriceps: -8, adductors: -28, tibialis: 4, calves: 0, gluteal: 48, hamstring: 4, neck: 12,
};
const SKIN = new Set(['head', 'hands', 'feet']);
const UNTRAINED = '#2A2A30';

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('')}`;
}
const key = (hex: string) => hex.replace('#', '');

const Figure = memo(function Figure({ sex, side, fills, width, onPress }: { sex: 'male' | 'female'; side: 'front' | 'back'; fills: Fill; width: number; onPress?: (m: Muscle) => void }) {
  const view = ANATOMY[sex][side];
  const [vx, vy, vw, vh] = view.viewBox.split(' ').map(Number);
  const height = (width * vh) / vw;
  const id = `${sex}${side}`;

  const colorOf = (p: AnatomyPart) => {
    if (SKIN.has(p.slug)) return '#B4B4BA';
    if (p.slug === 'hair') return '#3A3A42';
    if (!p.muscle) return UNTRAINED;
    return fills[p.muscle] ?? UNTRAINED;
  };

  const { colors, angles } = useMemo(() => {
    const cs = new Set<string>();
    const as = new Set<number>();
    for (const p of view.parts) {
      cs.add(colorOf(p));
      const a = FIBRE[p.slug];
      if (a != null) {
        as.add(a);
        as.add(-a);
      }
    }
    return { colors: [...cs], angles: [...as] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, fills]);

  const strongest = Object.values(fills).find(Boolean);

  return (
    <Svg width={width} height={height} viewBox={view.viewBox}>
      <Defs>
        {colors.map((col) => (
          <LinearGradient key={col} id={`${id}g${key(col)}`} x1="0.2" y1="0" x2="0.8" y2="1">
            <Stop offset="0" stopColor={shade(col, 0.32)} />
            <Stop offset="0.45" stopColor={col} />
            <Stop offset="1" stopColor={shade(col, -0.45)} />
          </LinearGradient>
        ))}
        {angles.map((a) => (
          <Pattern key={a} id={`${id}f${a < 0 ? 'm' : ''}${Math.abs(a)}`} patternUnits="userSpaceOnUse" width={13} height={13} patternTransform={`rotate(${a})`}>
            <Line x1={3} y1={0} x2={3} y2={13} stroke="#000" strokeOpacity={0.38} strokeWidth={3} />
            <Line x1={8.5} y1={0} x2={8.5} y2={13} stroke="#fff" strokeOpacity={0.09} strokeWidth={2} />
          </Pattern>
        ))}
        <RadialGradient id={`${id}glow`} cx="50%" cy="42%" r="50%">
          <Stop offset="0" stopColor={strongest ?? '#5B6BFF'} stopOpacity={strongest ? 0.28 : 0.1} />
          <Stop offset="1" stopColor={strongest ?? '#5B6BFF'} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={vx} y={vy} width={vw} height={vh} fill={`url(#${id}glow)`} />
      {view.outline && <Path d={view.outline} fill="#141418" stroke="#2E2E35" strokeWidth={3} />}
      {view.parts.map((p) => {
        const col = colorOf(p);
        const muscle = p.muscle;
        const press = muscle && onPress ? () => onPress(muscle) : undefined;
        const a = FIBRE[p.slug];
        const sides: [string[], number | undefined][] = [
          [p.left, a],
          [p.right, a != null ? -a : undefined],
          [p.common, a],
        ];
        return (
          <G key={p.slug} onPress={press}>
            {sides.map(([paths, ang], si) =>
              paths.map((d, i) => (
                <G key={`${si}-${i}`}>
                  <Path d={d} fill={`url(#${id}g${key(col)})`} stroke="#060608" strokeWidth={3.4} strokeLinejoin="round" />
                  {ang != null && <Path d={d} fill={`url(#${id}f${ang < 0 ? 'm' : ''}${Math.abs(ang)})`} />}
                </G>
              )),
            )}
          </G>
        );
      })}
    </Svg>
  );
});

/** Anatomical front + back muscle map, each muscle shaded by its rank colour. */
export function AnatomyMap({ fills, width = 320, sex = 'male', onPress, labels = true }: { fills: Fill; width?: number; sex?: 'male' | 'female'; onPress?: (m: Muscle) => void; labels?: boolean }) {
  const c = useColors();
  const each = (width - 8) / 2;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
      {(['front', 'back'] as const).map((side) => (
        <View key={side} style={{ alignItems: 'center', gap: 4 }}>
          <Figure sex={sex} side={side} fills={fills} width={each} onPress={onPress} />
          {labels && <View style={{ paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999, backgroundColor: c.card2 }}><SideLabel text={side === 'front' ? 'FRONT' : 'BACK'} /></View>}
        </View>
      ))}
    </View>
  );
}

function SideLabel({ text }: { text: string }) {
  const c = useColors();
  return <Text style={{ color: c.text3, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>{text}</Text>;
}
