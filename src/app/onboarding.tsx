import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { exerciseName } from '@/lib/exercises';
import { fromDisplay, toDisplay, uid } from '@/lib/math';
import { accessFromGear, type Favour, GEAR, type Gear } from '@/lib/gear';
import { generateProgram } from '@/lib/program';
import { GearPicker } from '@/ui/gear-picker';
import { computeRanks, overallRank } from '@/lib/standards';
import type { Experience, Goal, Injury, Muscle, Sex, Workout } from '@/lib/types';
import { MUSCLE_LABEL, MUSCLES } from '@/lib/types';
import { useStore } from '@/store/store';
import { Button, Chip, Field, ProgressBar, Segmented, T, Icon } from '@/ui/kit';
import { RankBadge } from '@/ui/rank';
import { getLang, plural, tr } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

const STEPS = ['welcome', 'name', 'body', 'goal', 'experience', 'schedule', 'setup', 'baseline', 'done'] as const;

const BASELINE = [
  { id: 'Barbell_Bench_Press_-_Medium_Grip', label: 'Bench press' },
  { id: 'Barbell_Squat', label: 'Squat' },
  { id: 'Barbell_Deadlift', label: 'Deadlift' },
  { id: 'Standing_Military_Press', label: 'Overhead press' },
  { id: 'Pullups', label: 'Pull-ups (added weight, 0 if none)' },
];

export default function Onboarding() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const [i, setI] = useState(0);
  const step = STEPS[i];

  const [units, setUnits] = useState(store.settings.units);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [sex, setSex] = useState<Sex>('male');
  const [birthYear, setBirthYear] = useState('');
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState<Goal>('muscle');
  const [experience, setExperience] = useState<Experience>('under_1y');
  const [days, setDays] = useState(3);
  const [minutes, setMinutes] = useState<30 | 45 | 60 | 90>(60);
  const [gear, setGear] = useState<Gear[]>([...GEAR]);
  const [favour, setFavour] = useState<Favour>('none');
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [focus, setFocus] = useState<Muscle[]>([]);
  const [wantProgram, setWantProgram] = useState(true);
  const [base, setBase] = useState<Record<string, { w: string; r: string }>>({});

  const bwKg = fromDisplay(parseFloat(weight.replace(',', '.')) || 0, units);
  const year = parseInt(birthYear, 10);

  const valid = useMemo(() => {
    switch (step) {
      case 'name': return name.trim().length > 0 && /^[a-z0-9_]{3,20}$/.test(username);
      case 'body': return bwKg >= 30 && bwKg <= 300 && year >= 1930 && year <= new Date().getFullYear() - 12;
      default: return true;
    }
  }, [step, name, username, bwKg, year]);

  const [previewTime] = useState(() => Date.now());
  const baselineWorkout = (timestamp: number): Workout | null => {
    const exercises = BASELINE.flatMap((b) => {
      const v = base[b.id];
      const reps = parseInt(v?.r ?? '', 10);
      const w = parseFloat((v?.w ?? '').replace(',', '.'));
      if (!reps || (Number.isNaN(w) && b.id !== 'Pullups')) return [];
      return [{ id: uid(), exerciseId: b.id, sets: [{ id: uid(), type: 'normal' as const, weightKg: fromDisplay(w || 0, units), reps, done: true }] }];
    });
    if (!exercises.length) return null;
    const t = timestamp - 60_000;
    return { id: uid(), name: 'Starting strength check', startedAt: t, endedAt: t + 1000, bodyweightKg: bwKg, exercises, updatedAt: timestamp };
  };

  const preview = useMemo(() => {
    if (step !== 'done') return null;
    const w = baselineWorkout(previewTime);
    if (!w) return null;
    const ranks = computeRanks([w], { sex, bodyweightKg: bwKg, age: new Date().getFullYear() - year });
    return overallRank(ranks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const finish = () => {
    store.setSettings({ units, barKg: units === 'kg' ? 20 : fromDisplay(45, 'lb') });
    store.setProfile({ name: name.trim(), username, sex, birthYear: year, bodyweightKg: bwKg, goal, experience, onboarded: true });
    store.logBodyweight(bwKg);
    const w = baselineWorkout(Date.now());
    if (w) useStore.setState((s) => ({ workouts: [...s.workouts, w] }));
    if (wantProgram) store.setProgram(generateProgram({ daysPerWeek: days, minutes, equipment: accessFromGear(gear), gear, favour, injuries, focus, goal, experience }));
    router.replace('/');
  };

  const next = () => (i < STEPS.length - 1 ? setI(i + 1) : finish());

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top + space.md, paddingHorizontal: space.xl, gap: space.md }}>
        <ProgressBar value={(i + 1) / STEPS.length} height={4} />
        {i > 0 && (
          <Button title="Back" kind="plain" small onPress={() => setI(i - 1)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
        )}
      </View>
      <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.lg, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {step === 'welcome' && (
          <View style={{ gap: space.xl, marginTop: space.xl }}>
            <View style={{ width: 88, height: 88, borderRadius: 26, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center', shadowColor: c.tint, shadowOpacity: 0.5, shadowRadius: 32, shadowOffset: { width: 0, height: 8 } }}>
              <Icon ios="chevron.up.2" web="keyboard_double_arrow_up" size={44} color={c.onTint} weight="bold" />
            </View>
            <View style={{ gap: space.md }}>
              <T style={{ fontSize: 44, lineHeight: 48, fontWeight: '700', letterSpacing: -1.5 }}>Lift.{'\n'}Rank.{'\n'}<T style={{ fontSize: 44, lineHeight: 48, fontWeight: '700', letterSpacing: -1.5 }} color={c.tint}>Ascend.</T></T>
              <T color={c.text2}>Log sets in seconds, get told exactly what to lift next, and climb every muscle from Iron to Ascendant with your friends.</T>
            </View>
            <View style={{ gap: space.md }}>
              {[
                ['arrow.up.right', 'trending_up', 'Suggests your next weight every set'],
                ['calendar', 'calendar_month', 'A program built around your week, gear and injuries'],
                ['shield.lefthalf.filled', 'military_tech', 'Per-muscle ranks from real strength standards'],
                ['person.2.fill', 'group', 'Works offline. Friends when you want them'],
              ].map(([ios, web, t]) => (
                <View key={t} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
                  <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.tintSoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon ios={ios} web={web} size={18} color={c.tint} />
                  </View>
                  <T style={{ flex: 1 }}>{t}</T>
                </View>
              ))}
            </View>
          </View>
        )}

        {step === 'name' && (
          <>
            <T v="title1">What should we call you?</T>
            <Field label="Name" value={name} onChangeText={setName} placeholder="Alex" autoCapitalize="words" autoFocus />
            <Field
              label="Username (friends find you by this)"
              value={username}
              onChangeText={(s) => setUsername(s.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20))}
              placeholder="alex_lifts"
            />
            <T v="footnote" color={c.text2}>3–20 characters: lowercase letters, numbers, underscore.</T>
          </>
        )}

        {step === 'body' && (
          <>
            <T v="title1">About you</T>
            <T color={c.text2}>Ranks compare your lifts with people of your bodyweight, sex and age.</T>
            <Segmented options={[{ label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }]} value={sex} onChange={setSex} />
            <Field label="Birth year" value={birthYear} onChangeText={(s) => setBirthYear(s.replace(/\D/g, '').slice(0, 4))} placeholder="1998" keyboardType="number-pad" />
            <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-end' }}>
              <Field label="Bodyweight" value={weight} onChangeText={setWeight} placeholder={units === 'kg' ? '75' : '165'} keyboardType="decimal-pad" style={{ flex: 1 }} />
              <View style={{ width: 120 }}>
                <Segmented
                  options={[{ label: 'kg', value: 'kg' }, { label: 'lb', value: 'lb' }]}
                  value={units}
                  onChange={(u) => {
                    const n = parseFloat(weight.replace(',', '.'));
                    if (n) setWeight(String(Math.round(toDisplay(fromDisplay(n, units), u))));
                    setUnits(u);
                  }}
                />
              </View>
            </View>
          </>
        )}

        {step === 'goal' && (
          <>
            <T v="title1">Main goal</T>
            {([
              ['muscle', 'Build muscle', 'Moderate reps, more volume'],
              ['strength', 'Get stronger', 'Heavier main lifts, lower reps'],
              ['lose_fat', 'Lose fat, keep muscle', 'Keep lifting heavy while you diet'],
              ['general', 'General fitness', 'Balanced and sustainable'],
            ] as const).map(([v, t, s]) => (
              <OptionCard key={v} title={t} subtitle={s} selected={goal === v} onPress={() => setGoal(v)} />
            ))}
          </>
        )}

        {step === 'experience' && (
          <>
            <T v="title1">How long have you been lifting?</T>
            {([
              ['new', 'Just starting', 'Under 3 months'],
              ['under_1y', 'Less than a year', ''],
              ['1_3y', '1–3 years', ''],
              ['3y_plus', '3+ years', ''],
            ] as const).map(([v, t, s]) => (
              <OptionCard key={v} title={t} subtitle={s} selected={experience === v} onPress={() => setExperience(v)} />
            ))}
          </>
        )}

        {step === 'schedule' && (
          <>
            <T v="title1">Your week</T>
            <T v="headline">Days per week</T>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {[2, 3, 4, 5, 6].map((d) => <Chip key={d} label={`${d} days`} selected={days === d} onPress={() => setDays(d)} />)}
            </View>
            <T v="headline">Time per session</T>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {([30, 45, 60, 90] as const).map((m) => <Chip key={m} label={`${m} min`} selected={minutes === m} onPress={() => setMinutes(m)} />)}
            </View>
            <T v="headline">Where you train</T>
            <GearPicker gear={gear} onGear={setGear} favour={favour} onFavour={setFavour} />
          </>
        )}

        {step === 'setup' && (
          <>
            <T v="title1">Tailor it</T>
            <T v="headline">Anything that hurts?</T>
            <T v="footnote" color={c.text2}>We’ll swap out exercises that usually aggravate it.</T>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {([['shoulder', 'Shoulder'], ['elbow', 'Elbow'], ['wrist', 'Wrist'], ['lower_back', 'Lower back'], ['knee', 'Knee'], ['hip', 'Hip']] as const).map(([v, l]) => (
                <Chip key={v} label={l} selected={injuries.includes(v)} onPress={() => setInjuries((x) => (x.includes(v) ? x.filter((y) => y !== v) : [...x, v]))} />
              ))}
            </View>
            <T v="headline" style={{ marginTop: space.md }}>Muscles to bring up (up to 3)</T>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {MUSCLES.map((m) => (
                <Chip
                  key={m}
                  label={MUSCLE_LABEL[m]}
                  selected={focus.includes(m)}
                  onPress={() => setFocus((x) => (x.includes(m) ? x.filter((y) => y !== m) : x.length >= 3 ? x : [...x, m]))}
                />
              ))}
            </View>
            <OptionCard
              title={wantProgram ? 'Build me a program ✓' : 'Build me a program'}
              subtitle={tr('{d} days, {m} min, adapts every session', { d: days, m: minutes })}
              selected={wantProgram}
              onPress={() => setWantProgram(!wantProgram)}
            />
          </>
        )}

        {step === 'baseline' && (
          <>
            <T v="title1">Know your numbers?</T>
            <T color={c.text2}>Optional. Enter a recent hard set for any of these and your ranks start right away. Skip if unsure.</T>
            {BASELINE.map((b) => (
              <View key={b.id} style={{ gap: 6 }}>
                <T v="subhead" weight="600">{b.label}</T>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <Field
                    value={base[b.id]?.w ?? ''}
                    onChangeText={(w) => setBase((x) => ({ ...x, [b.id]: { w, r: x[b.id]?.r ?? '' } }))}
                    placeholder={units}
                    keyboardType="decimal-pad"
                    style={{ flex: 1 }}
                  />
                  <Field
                    value={base[b.id]?.r ?? ''}
                    onChangeText={(r) => setBase((x) => ({ ...x, [b.id]: { r: r.replace(/\D/g, ''), w: x[b.id]?.w ?? '' } }))}
                    placeholder="reps"
                    keyboardType="number-pad"
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ))}
          </>
        )}

        {step === 'done' && (
          <View style={{ gap: space.lg, alignItems: 'center', marginTop: space.xxl }}>
            {preview ? (
              <>
                <RankBadge rank={preview} size={96} />
                <T v="title1" center>You start at {preview.label}</T>
                <T color={c.text2} center>Every muscle has its own rank. Log workouts to climb.</T>
              </>
            ) : (
              <>
                <T v="title1" center>You’re set, {name.split(' ')[0]}</T>
                <T color={c.text2} center>Log your first workout and every muscle gets a rank, from Iron to Ascendant.</T>
              </>
            )}
            {wantProgram && <T v="footnote" color={c.text2} center>Your {days}-day program is ready on the Today tab.</T>}
            {BASELINE.some((b) => base[b.id]?.r) && (
              <T v="footnote" color={c.text3} center>Baseline saved: {BASELINE.filter((b) => base[b.id]?.r).map((b) => exerciseName(b.id)).join(', ')}</T>
            )}
          </View>
        )}
      </ScrollView>
      <View style={{ padding: space.xl, paddingBottom: insets.bottom + space.lg }}>
        <Button
          title={step === 'welcome' ? 'Get started' : step === 'done' ? 'Start training' : step === 'baseline' && !Object.values(base).some((v) => v.r) ? 'Skip' : 'Continue'}
          onPress={next}
          disabled={!valid}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function OptionCard({ title, subtitle, selected, onPress }: { title: string; subtitle?: string; selected: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Chip0 selected={selected} onPress={onPress}>
      <T v="headline" color={selected ? c.tint : c.text}>{title}</T>
      {subtitle ? <T v="footnote" color={c.text2}>{subtitle}</T> : null}
    </Chip0>
  );
}

function Chip0({ children, selected, onPress }: { children: ReactNode; selected: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => ({
        padding: space.lg, borderRadius: 20, gap: space.xs, backgroundColor: selected ? c.tintSoft : c.card,
        borderWidth: 1.5, borderColor: selected ? c.tint : c.border, opacity: pressed ? 0.8 : 1,
      })}>
      {children}
    </Pressable>
  );
}
