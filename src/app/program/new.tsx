import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { accessFromGear, type Favour, type Gear, gearFromAccess } from '@/lib/gear';
import { generateProgram } from '@/lib/program';
import { computeRanks } from '@/lib/standards';
import type { Goal, Injury, Muscle } from '@/lib/types';
import { MUSCLE_LABEL, MUSCLES } from '@/lib/types';
import { age, pickPrefs, useStore } from '@/store/store';
import { GearPicker } from '@/ui/gear-picker';
import { Button, Chip, Screen, T } from '@/ui/kit';
import { tr } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

export default function NewProgram() {
  const c = useColors();
  const profile = useStore((s) => s.profile);
  const workouts = useStore((s) => s.workouts);
  const existing = useStore((s) => s.program);
  const prev = existing?.inputs;
  const [days, setDays] = useState(prev?.daysPerWeek ?? 3);
  const [minutes, setMinutes] = useState<30 | 45 | 60 | 90>(prev?.minutes ?? 60);
  const [gear, setGear] = useState<Gear[]>(prev?.gear?.length ? prev.gear : gearFromAccess(prev?.equipment ?? 'full_gym'));
  const [favour, setFavour] = useState<Favour>(prev?.favour ?? 'none');
  const prefs = useStore((s) => s.prefs);
  const [injuries, setInjuries] = useState<Injury[]>(prev?.injuries ?? []);
  const [goal, setGoal] = useState<Goal>(prev?.goal ?? profile.goal);
  const ranks = useMemo(() => computeRanks(workouts, { sex: profile.sex, bodyweightKg: profile.bodyweightKg, age: age(profile) }), [workouts, profile]);
  const ranked = MUSCLES.filter((m) => ranks[m].score > 0 && m !== 'forearms');
  const autoWeak = ranked.length >= 4 ? [...ranked].sort((a, b) => ranks[a].score - ranks[b].score).slice(0, 2) : [];
  const [focus, setFocus] = useState<Muscle[]>(prev?.focus?.length ? prev.focus : autoWeak);

  const build = () => {
    const p = generateProgram({ daysPerWeek: days, minutes, equipment: accessFromGear(gear), gear, favour, injuries, focus, goal, experience: profile.experience }, pickPrefs(prefs));
    useStore.getState().setProgram(p);
    router.replace('/program');
  };

  return (
    <Screen>
      {existing && <T v="footnote" color={c.orange}>{tr('This replaces “{name}”. Your workout history and ranks stay.', { name: tr('{n}-day {split}', { n: existing.days.length, split: tr(existing.split) }) })}</T>}
      <T v="headline">Goal</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {([['muscle', 'Build muscle'], ['strength', 'Get stronger'], ['lose_fat', 'Lose fat'], ['general', 'General']] as const).map(([v, l]) => (
          <Chip key={v} label={l} selected={goal === v} onPress={() => setGoal(v)} />
        ))}
      </View>
      <T v="headline">Days per week</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {[2, 3, 4, 5, 6].map((d) => <Chip key={d} label={String(d)} selected={days === d} onPress={() => setDays(d)} />)}
      </View>
      <T v="footnote" color={c.text2}>
        {days <= 3 ? 'Full body: each muscle 2–3× a week.' : days === 4 ? 'Upper / Lower, twice each.' : days === 5 ? 'Push / Pull / Legs + Upper / Lower.' : 'Push / Pull / Legs, twice.'}
      </T>
      <T v="headline">Minutes per session</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {([30, 45, 60, 90] as const).map((m) => <Chip key={m} label={`${m}`} selected={minutes === m} onPress={() => setMinutes(m)} />)}
      </View>
      <T v="headline">Gear</T>
      <GearPicker gear={gear} onGear={setGear} favour={favour} onFavour={setFavour} />
      <T v="headline">Injuries to work around</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {([['shoulder', 'Shoulder'], ['elbow', 'Elbow'], ['wrist', 'Wrist'], ['lower_back', 'Lower back'], ['knee', 'Knee'], ['hip', 'Hip']] as const).map(([v, l]) => (
          <Chip key={v} label={l} selected={injuries.includes(v)} onPress={() => setInjuries((x) => (x.includes(v) ? x.filter((y) => y !== v) : [...x, v]))} />
        ))}
      </View>
      <T v="headline">Focus muscles (up to 3)</T>
      {autoWeak.length > 0 && <T v="footnote" color={c.text2}>{tr('Pre-selected from your lowest ranks: {m}.', { m: autoWeak.map((m) => MUSCLE_LABEL[m]).join(', ') })}</T>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {MUSCLES.map((m) => (
          <Chip key={m} label={MUSCLE_LABEL[m]} selected={focus.includes(m)} onPress={() => setFocus((x) => (x.includes(m) ? x.filter((y) => y !== m) : x.length >= 3 ? x : [...x, m]))} />
        ))}
      </View>
      <Button title="Build program" onPress={build} style={{ marginTop: space.md }} />
    </Screen>
  );
}
