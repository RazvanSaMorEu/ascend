import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { exerciseName } from '@/lib/exercises';
import { fmtWeight } from '@/lib/math';
import { nextStep } from '@/lib/next-step';
import { computeRanks, overallRank, TIER_COLOR } from '@/lib/standards';
import { MUSCLE_LABEL, MUSCLES, type Muscle } from '@/lib/types';
import { age, useStore } from '@/store/store';
import { Card, Icon, ProgressBar, Screen, T } from '@/ui/kit';
import { BodyMap, RankBadge, RankJourney, TierRow } from '@/ui/rank';
import { Ring } from '@/ui/ring';
import { space, useColors } from '@/ui/theme';

export default function Ranks() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const profile = useStore((s) => s.profile);
  const workouts = useStore((s) => s.workouts);
  const units = useStore((s) => s.settings.units);
  const [open, setOpen] = useState<Muscle | null>(null);
  const body = useMemo(() => ({ sex: profile.sex, bodyweightKg: profile.bodyweightKg, age: age(profile) }), [profile]);
  const ranks = useMemo(() => computeRanks(workouts, body), [workouts, body]);
  const overall = overallRank(ranks);
  const fills = Object.fromEntries(MUSCLES.map((m) => [m, ranks[m].score > 0 ? TIER_COLOR[ranks[m].tier] : undefined])) as Partial<Record<Muscle, string>>;
  const sorted = [...MUSCLES].sort((a, b) => ranks[b].score - ranks[a].score);
  const strongest = sorted[0];
  const weakest = [...MUSCLES].filter((m) => ranks[m].score > 0).sort((a, b) => ranks[a].score - ranks[b].score).slice(0, 2);

  return (
    <Screen>
      <View style={{ paddingTop: insets.top + space.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T v="largeTitle">Ranks</T>
        <Pressable onPress={() => router.push('/ranks-info')} accessibilityRole="button" accessibilityLabel="How ranks work" hitSlop={8}>
          <Icon ios="info.circle" web="info" size={24} color={c.tint} />
        </Pressable>
      </View>

      <Card style={{ alignItems: 'center' }}>
        <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm }}>
          <View style={{ position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: TIER_COLOR[overall.tier], opacity: 0.18, shadowColor: TIER_COLOR[overall.tier], shadowOpacity: 0.9, shadowRadius: 40, shadowOffset: { width: 0, height: 0 } }} />
          <RankBadge rank={overall} size={104} />
        </View>
        <T v="title1" center>{overall.label}</T>
        <T v="footnote" color={c.text2} center>Overall · weighted across all muscles</T>
        <View style={{ alignSelf: 'stretch', gap: space.md, marginTop: space.sm }}>
          <RankJourney rank={overall} />
          {overall.nextLabel && (
            <T v="caption" color={c.text2} center>{Math.round(overall.progress * 100)}% of the way to {overall.nextLabel}</T>
          )}
        </View>
        <TierRow current={overall.tier} />
      </Card>

      <Card>
        <BodyMap fills={fills} width={320} onPress={(m) => setOpen(m)} />
        {weakest.length > 0 && (
          <T v="footnote" color={c.text2} center>
            Weakest: {weakest.map((m) => MUSCLE_LABEL[m]).join(' & ')}. Add them as focus muscles in your program to bring them up.
          </T>
        )}
      </Card>

      {strongest && ranks[strongest].score > 0 && (
        <Card glow={TIER_COLOR[ranks[strongest].tier]} style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Ring value={ranks[strongest].progress} size={84} stroke={5} color={TIER_COLOR[ranks[strongest].tier]}>
            <RankBadge rank={ranks[strongest]} size={50} />
          </Ring>
          <View style={{ flex: 1, gap: 4 }}>
            <T v="caption" color={c.text3} weight="700" style={{ letterSpacing: 1 }}>STRONGEST</T>
            <T v="title2">{MUSCLE_LABEL[strongest]}</T>
            <T v="footnote" color={TIER_COLOR[ranks[strongest].tier]} weight="700">{ranks[strongest].label}</T>
            {ranks[strongest].bestLift && (
              <T v="caption" color={c.text2} numberOfLines={1}>
                {exerciseName(ranks[strongest].bestLift!.exerciseId)} · {fmtWeight(ranks[strongest].bestLift!.e1rmKg, units)} est. 1RM
              </T>
            )}
          </View>
        </Card>
      )}

      <View style={{ gap: space.sm }}>
        {sorted.map((m) => {
          const r = ranks[m];
          const expanded = open === m;
          const step = nextStep(r, body, units);
          return (
            <Card key={m} onPress={() => setOpen(expanded ? null : m)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <RankBadge rank={r} size={40} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T v="headline">{MUSCLE_LABEL[m]}</T>
                    <T v="subhead" color={r.score > 0 ? TIER_COLOR[r.tier] : c.text3} weight="600">{r.score > 0 ? r.label : 'Unranked'}</T>
                  </View>
                  <ProgressBar value={r.score > 0 ? r.progress : 0} color={TIER_COLOR[r.tier]} />
                </View>
              </View>
              {expanded && (
                <View style={{ gap: 6 }}>
                  {r.bestLift ? (
                    <T v="footnote" color={c.text2}>
                      Best: {exerciseName(r.bestLift.exerciseId)}, est. 1RM {fmtWeight(r.bestLift.e1rmKg, units)}
                      {r.bestLift.estimated ? ' (estimated conversion)' : ''}
                    </T>
                  ) : (
                    <T v="footnote" color={c.text2}>Log any {MUSCLE_LABEL[m].toLowerCase()} exercise with weight to get ranked.</T>
                  )}
                  {step && (
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', padding: space.md, borderRadius: 14, backgroundColor: c.tintSoft }}>
                      <Icon ios="arrow.up.right" web="north_east" size={14} color={c.tint} weight="bold" />
                      <T v="footnote" weight="700" color={c.tint} style={{ flex: 1 }}>{step}</T>
                    </View>
                  )}
                </View>
              )}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
