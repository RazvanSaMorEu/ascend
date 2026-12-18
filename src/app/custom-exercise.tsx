import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { Equipment, LoadType, Muscle } from '@/lib/types';
import { MUSCLE_LABEL, MUSCLES } from '@/lib/types';
import { useStore } from '@/store/store';
import { Button, Chip, Field, Screen, T } from '@/ui/kit';
import { space } from '@/ui/theme';

export default function CustomExercise() {
  const p = useLocalSearchParams<{ name?: string }>();
  const [name, setName] = useState(p.name ?? '');
  const [muscle, setMuscle] = useState<Muscle>('chest');
  const [equipment, setEquipment] = useState<Equipment>('machine');
  const [load, setLoad] = useState<LoadType>('weight');
  const [mechanic, setMechanic] = useState<'compound' | 'isolation'>('compound');

  const save = () => {
    useStore.getState().addCustomExercise({ name: name.trim(), muscle, secondary: [], equipment, load, mechanic });
    router.back();
  };

  return (
    <Screen>
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Hammer Strength Row" autoCapitalize="words" autoFocus />
      <T v="headline">Main muscle</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {MUSCLES.map((m) => <Chip key={m} label={MUSCLE_LABEL[m]} selected={muscle === m} onPress={() => setMuscle(m)} />)}
      </View>
      <T v="headline">Equipment</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {(['barbell', 'dumbbell', 'machine', 'cable', 'kettlebell', 'band', 'bodyweight', 'other'] as Equipment[]).map((e) => (
          <Chip key={e} label={e} selected={equipment === e} onPress={() => setEquipment(e)} />
        ))}
      </View>
      <T v="headline">Tracked as</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {([['weight', 'Weight × reps'], ['bodyweight', 'Reps (+ optional weight)'], ['timed', 'Time']] as const).map(([v, l]) => (
          <Chip key={v} label={l} selected={load === v} onPress={() => setLoad(v)} />
        ))}
      </View>
      <T v="headline">Type</T>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Chip label="Compound" selected={mechanic === 'compound'} onPress={() => setMechanic('compound')} />
        <Chip label="Isolation" selected={mechanic === 'isolation'} onPress={() => setMechanic('isolation')} />
      </View>
      <Button title="Save exercise" onPress={save} disabled={name.trim().length < 2} style={{ marginTop: space.md }} />
    </Screen>
  );
}
