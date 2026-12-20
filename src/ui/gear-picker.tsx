import { View } from 'react-native';

import { FAVOUR_LABEL, GEAR, GEAR_LABEL, GEAR_PRESETS, type Favour, type Gear } from '@/lib/gear';
import { Chip, T } from './kit';
import { tr } from '@/lib/i18n';
import { useColors } from './theme';

const same = (a: Gear[], b: Gear[]) => a.length === b.length && a.every((g) => b.includes(g));

/** Choose exactly which gear a program may use, plus what to prefer when several fit. */
export function GearPicker({ gear, onGear, favour, onFavour }: { gear: Gear[]; onGear: (g: Gear[]) => void; favour: Favour; onFavour: (f: Favour) => void }) {
  const c = useColors();
  const preset = GEAR_PRESETS.find((p) => same(p.gear, gear));
  const toggle = (g: Gear) => {
    const next = gear.includes(g) ? gear.filter((x) => x !== g) : [...gear, g];
    if (next.length) onGear(GEAR.filter((x) => next.includes(x)));
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {GEAR_PRESETS.map((p) => (
          <Chip key={p.key} label={p.label} selected={preset?.key === p.key} onPress={() => onGear(p.gear)} />
        ))}
      </View>
      <T v="footnote" color={c.text2}>{tr(preset ? 'Or pick exactly what you have:' : 'Or pick exactly what you have (custom):')}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {GEAR.map((g) => (
          <Chip key={g} label={GEAR_LABEL[g]} selected={gear.includes(g)} onPress={() => toggle(g)} color={c.blue} />
        ))}
      </View>
      <T v="footnote" color={c.text2}>When several exercises fit, prefer:</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {(Object.keys(FAVOUR_LABEL) as Favour[]).map((f) => (
          <Chip key={f} label={FAVOUR_LABEL[f]} selected={favour === f} onPress={() => onFavour(f)} color={c.orange} />
        ))}
      </View>
    </View>
  );
}
