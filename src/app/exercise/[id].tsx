import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { getExercise, imageUrl } from '@/lib/exercises';
import { fmtVolume, fmtWeight, fromDisplay, toDisplay, weightFor } from '@/lib/math';
import { exerciseHistory, isWorking } from '@/lib/stats';
import { MUSCLE_LABEL } from '@/lib/types';
import { useAuthUser, useLoad } from '@/sync/hooks';
import { liftBoard, profilesByIds } from '@/sync/social';
import { useStore } from '@/store/store';
import { LineChart, PrBars } from '@/ui/charts';
import { suggest } from '@/lib/progression';
import { Card, Chip, Pill, Row, Screen, Section, Segmented, Stat, T } from '@/ui/kit';
import { radius, space, useColors } from '@/ui/theme';

export default function ExerciseDetail() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ex = getExercise(id);
  const workouts = useStore((s) => s.workouts);
  const units = useStore((s) => s.settings.units);
  const prefs = useStore((s) => s.prefs[id]);
  const defRest = useStore((s) => s.settings.defaultRestSec);
  const [metric, setMetric] = useState<'e1rm' | 'top' | 'volume'>('e1rm');
  const [frame, setFrame] = useState(0);
  const hist = useMemo(() => exerciseHistory(workouts, id), [workouts, id]);
  const { user } = useAuthUser();
  const goal = useStore((s) => s.program?.inputs.goal);
  const tip = useMemo(() => (ex && ex.load !== 'cardio' ? suggest(id, hist, { units, goal, incrementKg: prefs?.incrementKg }) : null), [ex, id, hist, units, goal, prefs?.incrementKg]);
  const lastTop = hist[0]?.topKg ?? 0;

  useEffect(() => {
    if (!ex?.images.length) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % ex.images.length), 1200);
    return () => clearInterval(t);
  }, [ex?.images.length]);

  if (!ex) return <Screen><T>Exercise not found.</T></Screen>;

  const weighted = ex.load === 'weight' || hist.some((h) => h.topKg > 0);
  const bestE1 = Math.max(0, ...hist.map((h) => h.e1rm));
  const heaviest = Math.max(0, ...hist.map((h) => h.topKg));
  const bestVol = Math.max(0, ...hist.map((h) => h.volume));
  const mostReps = Math.max(0, ...hist.flatMap((h) => h.sets.filter(isWorking).map((s) => s.reps ?? 0)));
  const longest = Math.max(0, ...hist.flatMap((h) => h.sets.map((s) => s.durationSec ?? 0)));
  const points = [...hist].reverse().map((h) => ({
    x: h.date,
    y: metric === 'e1rm' ? toDisplay(h.e1rm, units) : metric === 'top' ? toDisplay(h.topKg, units) : toDisplay(h.volume, units),
    label: new Date(h.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
  })).filter((p) => p.y > 0);

  return (
    <>
      <Stack.Screen options={{ title: ex.name }} />
      <Screen>
        <T v="title2">{ex.name}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Chip label={MUSCLE_LABEL[ex.muscle]} selected />
          {ex.secondary.map((m) => <Chip key={m} label={MUSCLE_LABEL[m]} />)}
          <Chip label={ex.equipment} />
          {ex.mechanic && <Chip label={ex.mechanic} />}
        </View>

        {ex.images.length > 0 && (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <Image
              source={{ uri: imageUrl(ex.images[frame]) }}
              style={{ width: '100%', aspectRatio: 1.4, borderRadius: radius.lg, backgroundColor: c.fill }}
              contentFit="cover"
              cachePolicy="disk"
              transition={200}
              accessibilityLabel={`${ex.name} demonstration`}
            />
          </Card>
        )}

        {tip && (
          <Card glow={c.tint} style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T v="caption" color={c.tint} weight="700" style={{ letterSpacing: 1 }}>TODAY’S TARGET</T>
              <Pill label={`TARGET ${tip.repMin}–${tip.repMax} REPS`} color={c.text2} outline />
            </View>
            {Array.from({ length: tip.sets }, (_, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <T v="footnote" color={c.text3} weight="700" style={{ width: 44 }}>SET {i + 1}</T>
                <T v="headline" tabular style={{ flex: 1 }}>
                  {tip.weightKg ? `${fmtWeight(tip.weightKg, units)} × ${tip.reps ?? tip.repMin}` : tip.durationSec ? `${tip.durationSec}s` : `${tip.reps ?? tip.repMax} reps`}
                </T>
                {i === 0 && tip.kind === 'increase' && lastTop > 0 && tip.weightKg ? <Pill label={`+${fmtWeight(tip.weightKg - lastTop, units)}`} color={c.green} /> : null}
                {i === 0 && tip.kind === 'reps' ? <Pill label="+1 REP" color={c.green} /> : null}
              </View>
            ))}
            <T v="footnote" color={c.text2}>{tip.reason}</T>
            {hist[0] && (
              <View style={{ paddingTop: space.sm, borderTopWidth: 1, borderTopColor: c.separator, gap: 2 }}>
                <T v="caption" color={c.text3} weight="700" style={{ letterSpacing: 1 }}>LAST TIME</T>
                <T v="footnote" color={c.gold} weight="700">
                  {hist[0].sets.filter(isWorking).map((s) => (s.weightKg ? `${fmtWeight(s.weightKg, units, false)}×${s.reps ?? 0}` : s.durationSec ? `${s.durationSec}s` : `${s.reps ?? 0}`)).join('  ·  ')}
                </T>
              </View>
            )}
          </Card>
        )}

        {weighted && hist.length > 1 && (
          <Card>
            <T v="caption" color={c.text3} weight="700" style={{ letterSpacing: 1 }}>EST. 1RM BY SESSION</T>
            <PrBars
              values={[...hist].slice(0, 8).reverse().map((h) => toDisplay(h.e1rm, units))}
              labels={[...hist].slice(0, 8).reverse().map((h) => new Date(h.date).toLocaleDateString(undefined, { day: 'numeric', month: 'numeric' }))}
              format={(v) => `${Math.round(v)}`}
              color={c.tint}
            />
          </Card>
        )}

        {hist.length > 0 && (
          <Card>
            <View style={{ flexDirection: 'row', gap: space.md }}>
              {weighted ? (
                <>
                  <Stat label="Est. 1RM" value={fmtWeight(bestE1, units)} />
                  <Stat label="Heaviest" value={fmtWeight(heaviest, units)} />
                  <Stat label="Best volume" value={fmtVolume(bestVol, units)} />
                </>
              ) : ex.load === 'timed' ? (
                <Stat label="Longest hold" value={`${longest}s`} />
              ) : (
                <>
                  <Stat label="Most reps" value={String(mostReps)} />
                  <Stat label="Sessions" value={String(hist.length)} />
                </>
              )}
            </View>
            {weighted && (
              <>
                <Segmented
                  options={[{ label: 'Est. 1RM', value: 'e1rm' }, { label: 'Top set', value: 'top' }, { label: 'Volume', value: 'volume' }]}
                  value={metric}
                  onChange={setMetric}
                />
                <LineChart points={points} format={(v) => `${Math.round(v * 10) / 10} ${units}`} />
              </>
            )}
          </Card>
        )}

        {weighted && bestE1 > 0 && (
          <Section title="Your rep maxes (estimated)" footer="Based on your best set. Handy for picking a weight for a new rep range.">
            {[1, 3, 5, 8, 10, 12].map((r) => (
              <Row key={r} title={`${r} rep${r > 1 ? 's' : ''}`} value={fmtWeight(fromDisplay(Math.round(toDisplay(weightFor(bestE1, r), units) * 2) / 2, units), units)} />
            ))}
          </Section>
        )}

        {user && weighted && <FriendsBoard exerciseId={id} meId={user.id} />}

        <Section title="Settings for this exercise">
          <Row
            title="Rest timer"
            value={`${prefs?.restSec ?? defRest}s`}
            onPress={() => {
              const opts = [45, 60, 90, 120, 150, 180, 240];
              const cur = prefs?.restSec ?? defRest;
              const next = opts[(opts.indexOf(cur) + 1) % opts.length] ?? 90;
              useStore.getState().setPrefs(id, { restSec: next });
            }}
          />
          {weighted && (
            <Row
              title="Weight jump when you progress"
              value={prefs?.incrementKg ? fmtWeight(prefs.incrementKg, units) : 'Auto'}
              onPress={() => {
                const opts = units === 'kg' ? [0, 1, 1.25, 2, 2.5, 5] : [0, 2.5, 5, 10].map((v) => fromDisplay(v, 'lb'));
                const cur = prefs?.incrementKg ?? 0;
                const i = opts.findIndex((v) => Math.abs(v - cur) < 0.01);
                useStore.getState().setPrefs(id, { incrementKg: opts[(i + 1) % opts.length] || undefined });
              }}
            />
          )}
        </Section>

        {ex.steps.length > 0 && (
          <Card>
            <T v="headline">How to</T>
            {ex.steps.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
                <T v="subhead" color={c.text2}>{i + 1}.</T>
                <T v="subhead" style={{ flex: 1 }}>{s}</T>
              </View>
            ))}
          </Card>
        )}

        {hist.length > 0 && (
          <Section title="History">
            {hist.slice(0, 30).map((h) => (
              <Row
                key={h.workoutId + h.date}
                title={new Date(h.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                subtitle={h.sets
                  .filter((s) => s.type !== 'warmup')
                  .map((s) => (s.durationSec ? `${s.durationSec}s` : `${s.weightKg ? fmtWeight(s.weightKg, units, false) + '×' : ''}${s.reps}`))
                  .join('  ')}
                value={h.e1rm ? fmtWeight(h.e1rm, units) : undefined}
              />
            ))}
          </Section>
        )}
      </Screen>
    </>
  );
}

function FriendsBoard({ exerciseId, meId }: { exerciseId: string; meId: string }) {
  const units = useStore((s) => s.settings.units);
  const { data } = useLoad(async () => {
    const rows = await liftBoard(exerciseId);
    const profiles = rows.length ? await profilesByIds(rows.map((r) => r.user_id)) : [];
    const pm = new Map(profiles.map((p) => [p.id, p]));
    return rows.map((r) => ({ ...r, name: r.user_id === meId ? 'You' : pm.get(r.user_id)?.display_name || pm.get(r.user_id)?.username || '?' }));
  }, [exerciseId, meId]);
  if (!data || data.length < 2) return null;
  return (
    <Section title="Friends leaderboard · est. 1RM">
      {data.map((r, i) => <Row key={r.user_id} title={`${i + 1}. ${r.name}`} value={fmtWeight(r.e1rm_kg, units)} />)}
    </Section>
  );
}
