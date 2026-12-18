import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { T } from './kit';
import { useColors } from './theme';

type Pt = { x: number; y: number; label?: string };

/** Line chart with a tappable latest/selected readout. Points sorted by x. */
export function LineChart({ points, height = 160, format = (v: number) => String(Math.round(v)), color }: { points: Pt[]; height?: number; format?: (v: number) => string; color?: string }) {
  const c = useColors();
  const [w, setW] = useState(320);
  const [sel, setSel] = useState<number | null>(null);
  const stroke = color ?? c.tint;
  if (points.length < 2) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <T v="footnote" color={c.text2}>Log this a couple more times to see a trend.</T>
      </View>
    );
  }
  const pad = { l: 8, r: 8, t: 16, b: 20 };
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const yMin = Math.min(...ys), yMax = Math.max(...ys);
  const span = yMax - yMin || yMax * 0.1 || 1;
  const y0 = yMin - span * 0.15, y1 = yMax + span * 0.15;
  const sx = (x: number) => pad.l + ((x - x0) / (x1 - x0 || 1)) * (w - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - (y - y0) / (y1 - y0)) * (height - pad.t - pad.b);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const area = `${d} L${sx(x1)},${height - pad.b} L${sx(x0)},${height - pad.b} Z`;
  const shown = sel ?? points.length - 1;
  const sp = points[shown];
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityLabel={`Chart, latest ${format(points[points.length - 1].y)}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <T v="headline" tabular>{format(sp.y)}</T>
        <T v="footnote" color={c.text2}>{sp.label}</T>
      </View>
      <Svg
        width={w}
        height={height}
        onPress={undefined}>
        <Path d={area} fill={stroke} opacity={0.12} />
        <Path d={d} stroke={stroke} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <Line x1={pad.l} x2={w - pad.r} y1={height - pad.b} y2={height - pad.b} stroke={c.separator} strokeWidth={1} />
        {points.map((p, i) => (
          <Circle
            key={i}
            cx={sx(p.x)}
            cy={sy(p.y)}
            r={i === shown ? 5 : 3}
            fill={i === shown ? stroke : c.card}
            stroke={stroke}
            strokeWidth={2}
            onPress={() => setSel(i)}
          />
        ))}
        {points.map((p, i) => (
          <Rect key={`h${i}`} x={sx(p.x) - 12} y={0} width={24} height={height} fill="transparent" onPress={() => setSel(i)} />
        ))}
        <SvgText x={pad.l} y={height - 4} fontSize={11} fill={c.text2}>{points[0].label}</SvgText>
        <SvgText x={w - pad.r} y={height - 4} fontSize={11} fill={c.text2} textAnchor="end">{points[points.length - 1].label}</SvgText>
      </Svg>
    </View>
  );
}

export function BarChart({ values, labels, height = 120, color, format = (v: number) => String(Math.round(v)) }: { values: number[]; labels: string[]; height?: number; color?: string; format?: (v: number) => string }) {
  const c = useColors();
  const [w, setW] = useState(320);
  const [sel, setSel] = useState(values.length - 1);
  const max = Math.max(1, ...values);
  const gap = 4;
  const bw = Math.max(4, (w - gap * (values.length - 1)) / values.length);
  const fill = color ?? c.tint;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <T v="headline" tabular>{format(values[sel] ?? 0)}</T>
        <T v="footnote" color={c.text2}>{labels[sel]}</T>
      </View>
      <Svg width={w} height={height}>
        {values.map((v, i) => {
          const bh = Math.max(2, (v / max) * (height - 4));
          return (
            <Rect
              key={i}
              x={i * (bw + gap)}
              y={height - bh}
              width={bw}
              height={bh}
              rx={Math.min(4, bw / 2)}
              fill={fill}
              opacity={i === sel ? 1 : 0.35}
              onPress={() => setSel(i)}
            />
          );
        })}
      </Svg>
    </View>
  );
}

/** Vertical bars, newest (last) highlighted with a glow; best bar marked. */
export function PrBars({ values, labels, format, color }: { values: number[]; labels: string[]; format: (v: number) => string; color: string }) {
  const max = Math.max(1, ...values);
  const best = values.indexOf(Math.max(...values));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 10, height: 150, paddingTop: 22 }}>
      {values.map((v, i) => {
        const last = i === values.length - 1;
        return (
          <View key={i} style={{ flex: 1, maxWidth: 36, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
            {(last || i === best) && (
              <Text style={{ fontSize: 12, fontWeight: '800', color: last ? color : '#A1A19B' }} numberOfLines={1}>{format(v)}</Text>
            )}
            <View
              style={{
                width: '100%', height: `${Math.max(6, (v / max) * 78)}%`, borderRadius: 6,
                backgroundColor: last ? color : 'rgba(255,255,255,0.12)',
                shadowColor: color, shadowOpacity: last ? 0.7 : 0, shadowRadius: 12, shadowOffset: { width: 0, height: 0 },
              }}
            />
            <Text style={{ fontSize: 9, color: '#6E6E69', fontWeight: '700' }} numberOfLines={1}>{labels[i]}</Text>
          </View>
        );
      })}
    </View>
  );
}
