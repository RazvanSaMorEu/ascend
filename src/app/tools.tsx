import { useState } from 'react';
import { View } from 'react-native';

import { e1rm, fromDisplay, platesPerSide, roundTo, toDisplay, warmupSets, weightFor } from '@/lib/math';
import { useStore } from '@/store/store';
import { Card, Field, Row, Screen, Section, Segmented, T } from '@/ui/kit';
import { tr } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

const PLATE_COLOR: Record<number, string> = { 25: '#D70015', 20: '#0A60FF', 15: '#E0B000', 10: '#248A3D', 5: '#F2F2F7', 2.5: '#1C1C1E', 1.25: '#8E8E93', 45: '#0A60FF', 35: '#E0B000', 0.5: '#aaa' };

export default function Tools() {
  const c = useColors();
  const s = useStore((x) => x.settings);
  const u = s.units;
  const [tool, setTool] = useState<'plates' | 'warmup' | 'max'>('plates');
  const [target, setTarget] = useState(u === 'kg' ? '100' : '225');
  const [bar, setBar] = useState(String(Math.round(toDisplay(s.barKg, u))));
  const [w, setW] = useState(u === 'kg' ? '80' : '185');
  const [r, setR] = useState('5');

  const total = parseFloat(target.replace(',', '.')) || 0;
  const barV = parseFloat(bar) || 0;
  const plates = platesPerSide(total, barV, u === 'kg' ? s.platesKg : s.platesLb);
  const step = u === 'kg' ? 2.5 : 5;
  const warm = warmupSets(fromDisplay(total, u), fromDisplay(barV, u), fromDisplay(step, u));
  const max = e1rm(parseFloat(w.replace(',', '.')) || 0, parseInt(r, 10) || 0);

  return (
    <Screen>
      <Segmented options={[{ label: 'Plates', value: 'plates' }, { label: 'Warm-up', value: 'warmup' }, { label: '1RM & %', value: 'max' }]} value={tool} onChange={setTool} />
      {tool !== 'max' && (
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Field label={tr('Target ({u})', { u })} value={target} onChangeText={setTarget} keyboardType="decimal-pad" style={{ flex: 2 }} />
          <Field label={tr('Bar ({u})', { u })} value={bar} onChangeText={setBar} keyboardType="decimal-pad" style={{ flex: 1 }} />
        </View>
      )}

      {tool === 'plates' && (
        <Card>
          <T v="headline">Each side</T>
          {plates.used.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 90 }}>
              <View style={{ width: 40, height: 10, backgroundColor: c.text3, borderRadius: 2 }} />
              {plates.used.map((p, i) => {
                const h = 30 + Math.min(1, p / (u === 'kg' ? 25 : 45)) * 60;
                return (
                  <View key={i} style={{ width: 16, height: h, borderRadius: 3, backgroundColor: PLATE_COLOR[p] ?? c.tint, borderWidth: 1, borderColor: c.separator, alignItems: 'center', justifyContent: 'center' }} />
                );
              })}
              <View style={{ width: 20, height: 10, backgroundColor: c.text3, borderRadius: 2 }} />
            </View>
          ) : <T color={c.text2}>Just the bar.</T>}
          <T v="title3">{plates.used.length ? plates.used.join(' + ') : '—'}</T>
          {plates.leftover > 0 && <T v="footnote" color={c.orange}>Can’t make it exactly: {plates.leftover} {u} short with your plates.</T>}
          <T v="footnote" color={c.text2}>Edit available plates in Settings.</T>
        </Card>
      )}

      {tool === 'warmup' && (
        <Section title="Ramp-up sets" footer="Then do your working sets. Warm-ups don't count toward PRs or ranks.">
          {warm.length ? warm.map((x, i) => {
            const d = roundTo(toDisplay(x.weightKg, u), step / 2);
            const p = platesPerSide(d, barV, u === 'kg' ? s.platesKg : s.platesLb).used;
            return <Row key={i} title={`${d} ${u} × ${x.reps}`} subtitle={p.length ? tr('{p} per side', { p: p.join(' + ') }) : 'Empty bar'} />;
          }) : <Row title="Light enough: no warm-up ramp needed" />}
        </Section>
      )}

      {tool === 'max' && (
        <>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Field label={tr('Weight ({u})', { u })} value={w} onChangeText={setW} keyboardType="decimal-pad" style={{ flex: 1 }} />
            <Field label="Reps" value={r} onChangeText={(t) => setR(t.replace(/\D/g, ''))} keyboardType="number-pad" style={{ flex: 1 }} />
          </View>
          <Card style={{ alignItems: 'center' }}>
            <T v="caption" color={c.text2}>ESTIMATED 1RM</T>
            <T v="largeTitle" tabular>{Math.round(max * 10) / 10} {u}</T>
          </Card>
          <Section title="Rep maxes">
            {[2, 3, 5, 8, 10, 12, 15].map((n) => <Row key={n} title={`${n} reps`} value={`${roundTo(weightFor(max, n), step / 2)} ${u}`} />)}
          </Section>
          <Section title="Percentages">
            {[95, 90, 85, 80, 75, 70, 65, 60].map((p) => <Row key={p} title={`${p}%`} value={`${roundTo((max * p) / 100, step / 2)} ${u}`} />)}
          </Section>
        </>
      )}
    </Screen>
  );
}
