import { useState } from 'react';
import { View } from 'react-native';

import { fmtWeight, fromDisplay, toDisplay } from '@/lib/math';
import { useStore } from '@/store/store';
import { LineChart } from '@/ui/charts';
import { Button, Card, Field, Row, Screen, Section, T } from '@/ui/kit';
import { tr, uiLocale } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

export default function Bodyweight() {
  const c = useColors();
  const logs = useStore((s) => s.bodyweights);
  const units = useStore((s) => s.settings.units);
  const current = useStore((s) => s.profile.bodyweightKg);
  const [v, setV] = useState('');
  const n = parseFloat(v.replace(',', '.'));
  const valid = n > 0 && fromDisplay(n, units) > 25 && fromDisplay(n, units) < 350;
  const pts = logs.slice(-60).map((l) => ({ x: new Date(l.date).getTime(), y: toDisplay(l.kg, units), label: new Date(l.date).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }) }));
  const first = logs[0];
  const change = first ? current - first.kg : 0;

  return (
    <Screen>
      <Card>
        <T v="caption" color={c.text2}>CURRENT</T>
        <T v="largeTitle" tabular>{fmtWeight(current, units)}</T>
        {logs.length > 1 && <T v="footnote" color={c.text2}>{change >= 0 ? '+' : ''}{fmtWeight(change, units)} {tr('since {d}', { d: new Date(first.date).toLocaleDateString(uiLocale()) })}</T>}
        <LineChart points={pts} format={(x) => `${Math.round(x * 10) / 10} ${units}`} color={c.greenFill} />
      </Card>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
        <Field label={tr('Today ({u})', { u: units })} value={v} onChangeText={setV} keyboardType="decimal-pad" style={{ flex: 1 }} />
        <Button title="Log" onPress={() => { useStore.getState().logBodyweight(fromDisplay(n, units)); setV(''); }} disabled={!valid} />
      </View>
      <T v="footnote" color={c.text2}>Ranks use your latest bodyweight, so keep it roughly current.</T>
      {logs.length > 0 && (
        <Section title="Entries">
          {[...logs].reverse().slice(0, 50).map((l) => <Row key={l.date} title={new Date(l.date).toLocaleDateString(uiLocale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} value={fmtWeight(l.kg, units)} />)}
        </Section>
      )}
    </Screen>
  );
}
