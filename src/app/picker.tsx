import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Image } from 'expo-image';

import { imageUrl, searchExercises } from '@/lib/exercises';
import { GEAR, GEAR_LABEL, type Gear, gearFromAccess } from '@/lib/gear';
import { fmtWeight } from '@/lib/math';
import { exerciseHistory } from '@/lib/stats';
import { MUSCLE_LABEL, MUSCLES, type Exercise } from '@/lib/types';
import { useStore } from '@/store/store';
import { Button, Chip, Icon, Pill, T } from '@/ui/kit';
import { space, useColors } from '@/ui/theme';

export default function Picker() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const p = useLocalSearchParams<{ mode?: string; workoutId?: string; weId?: string; dayId?: string; slotId?: string }>();
  const mode = p.mode ?? 'browse';
  const multi = mode === 'add';
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<string | undefined>();
  const [gear, setGear] = useState<Gear[]>([]);
  const program = useStore((s) => s.program);
  const myGear = program ? (program.inputs.gear?.length ? program.inputs.gear : gearFromAccess(program.inputs.equipment)) : null;
  const isMine = !!myGear && myGear.length < GEAR.length && myGear.length === gear.length && myGear.every((g) => gear.includes(g));
  const [picked, setPicked] = useState<string[]>([]);
  const workouts = useStore((s) => s.workouts);
  const units = useStore((s) => s.settings.units);

  const results = useMemo(() => searchExercises(q, { muscle, gear }).slice(0, 300), [q, muscle, gear]);
  const lastMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of results.slice(0, 120)) {
      const h = exerciseHistory(workouts, e.id)[0];
      const top = h?.sets.filter((s) => s.type !== 'warmup').sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0))[0];
      if (top) m.set(e.id, `Last: ${top.weightKg ? fmtWeight(top.weightKg, units) + ' × ' : ''}${top.reps ?? top.durationSec + 's'}`);
    }
    return m;
  }, [results, workouts, units]);

  const choose = (ex: Exercise) => {
    const a = useStore.getState();
    if (mode === 'add') {
      setPicked((x) => (x.includes(ex.id) ? x.filter((y) => y !== ex.id) : [...x, ex.id]));
      return;
    }
    if (mode === 'replace' && p.workoutId && p.weId) a.replaceExercise(p.workoutId, p.weId, ex.id);
    else if (mode === 'superset' && p.workoutId && p.weId) a.addExercise(p.workoutId, ex.id, p.weId);
    else if (mode === 'slot' && p.dayId && p.slotId) {
      const day = a.program?.days.find((d) => d.id === p.dayId);
      if (day) a.updateProgramDay(day.id, { ...day, slots: day.slots.map((s) => (s.id === p.slotId ? { ...s, exerciseId: ex.id } : s)) });
    } else if (mode === 'addslot' && p.dayId) {
      const day = a.program?.days.find((d) => d.id === p.dayId);
      if (day) {
        const id = Math.random().toString(36).slice(2);
        a.updateProgramDay(day.id, { ...day, slots: [...day.slots, { id, pattern: 'custom', exerciseId: ex.id, sets: 3, repMin: 8, repMax: 12, restSec: 90, tier: 3 }] });
      }
    } else {
      router.replace({ pathname: '/exercise/[id]', params: { id: ex.id } });
      return;
    }
    router.back();
  };

  const addPicked = () => {
    if (!p.workoutId) return;
    const a = useStore.getState();
    for (const id of picked) a.addExercise(p.workoutId, id);
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          title: mode === 'replace' ? 'Replace exercise' : mode === 'browse' ? 'Exercises' : 'Add exercise',
          headerRight: () => (
            <Pressable onPress={() => router.push('/custom-exercise')} accessibilityRole="button" accessibilityLabel="Create custom exercise" hitSlop={8}>
              <T color={c.tint}>New</T>
            </Pressable>
          ),
        }}
      />
      <View style={{ padding: space.lg, paddingBottom: space.sm, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.fill, borderRadius: 10, paddingHorizontal: 10 }}>
          <Icon ios="magnifyingglass" web="search" size={16} color={c.text2} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search 880+ exercises"
            placeholderTextColor={c.text3}
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="while-editing"
            style={{ flex: 1, paddingVertical: 10, fontSize: 17, color: c.text }}
            accessibilityLabel="Search exercises"
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {MUSCLES.map((m) => (
            <Chip key={m} label={MUSCLE_LABEL[m]} selected={muscle === m} onPress={() => setMuscle(muscle === m ? undefined : m)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {myGear && myGear.length < GEAR.length && (
            <Chip label="My gear" selected={isMine} color={c.blue} onPress={() => setGear(isMine ? [] : myGear)} />
          )}
          {GEAR.map((g) => (
            <Chip key={g} label={GEAR_LABEL[g]} selected={gear.includes(g)} onPress={() => setGear((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g]))} />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={results}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        initialNumToRender={20}
        ListEmptyComponent={
          <View style={{ padding: space.xl, alignItems: 'center', gap: space.md }}>
            <T color={c.text2} center>No match for “{q}”.</T>
            <Button title="Create it as a custom exercise" kind="secondary" onPress={() => router.push({ pathname: '/custom-exercise', params: { name: q } })} />
          </View>
        }
        renderItem={({ item }) => {
          const sel = picked.includes(item.id);
          const last = lastMap.get(item.id);
          return (
            <Pressable
              onPress={() => choose(item)}
              accessibilityRole={multi ? 'checkbox' : 'button'}
              accessibilityState={multi ? { checked: sel } : undefined}
              style={({ pressed }) => ({
                flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 12,
                backgroundColor: sel ? c.tintSoft : pressed ? c.fill : 'transparent', borderBottomWidth: 1, borderBottomColor: c.separator,
              })}>
              <View style={{ width: 52, height: 52, borderRadius: 26, overflow: 'hidden', backgroundColor: '#E9E9EC', borderWidth: 2, borderColor: sel ? c.tint : c.border }}>
                {item.images[0] ? (
                  <Image source={{ uri: imageUrl(item.images[0]) }} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="disk" recyclingKey={item.id} accessibilityLabel="" />
                ) : (
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card2 }}>
                    <Icon ios="dumbbell.fill" web="fitness_center" size={20} color={c.text3} />
                  </View>
                )}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <T weight="700" numberOfLines={1}>{item.name}</T>
                <T v="footnote" color={c.text2} numberOfLines={1}>
                  {MUSCLE_LABEL[item.muscle]} · {item.equipment}{item.custom ? ' · custom' : ''}
                </T>
                {last ? <T v="footnote" color={c.gold} weight="700" numberOfLines={1}>{last}</T> : null}
              </View>
              {multi && (
                sel ? <Pill label="ADDED" icon={{ ios: 'checkmark', web: 'check' }} /> : <Icon ios="plus.circle" web="add_circle" size={24} color={c.text3} />
              )}
            </Pressable>
          );
        }}
      />
      {multi && picked.length > 0 && (
        <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: insets.bottom + space.lg }}>
          <Button title={`Add ${picked.length} exercise${picked.length > 1 ? 's' : ''}`} onPress={addPicked} />
        </View>
      )}
    </View>
  );
}
