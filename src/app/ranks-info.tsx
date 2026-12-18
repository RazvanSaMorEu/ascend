import { View } from 'react-native';

import { REFERENCE, TIER_COLOR, TIERS } from '@/lib/standards';
import { exerciseName } from '@/lib/exercises';
import { MUSCLE_LABEL, MUSCLES } from '@/lib/types';
import { Card, Screen, T } from '@/ui/kit';
import { space, useColors } from '@/ui/theme';

const MEANING: Record<string, string> = {
  Iron: 'Getting started',
  Bronze: 'Beginner standard',
  Silver: 'Novice: a few months of consistent training',
  Gold: 'Intermediate: stronger than most gym-goers',
  Platinum: 'Between intermediate and advanced',
  Diamond: 'Advanced: years of serious training',
  Ascendant: 'Elite: competitive-lifter territory',
};

export default function RanksInfo() {
  const c = useColors();
  return (
    <Screen>
      <T color={c.text2}>
        Each muscle is ranked by your best estimated one-rep max on lifts that train it, compared with strength standards for your bodyweight, sex and age. Warm-up sets and sets over 20 reps don’t count.
      </T>
      <Card>
        {TIERS.map((t) => (
          <View key={t} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
            <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: TIER_COLOR[t] }} />
            <View style={{ flex: 1 }}>
              <T v="headline">{t}{t !== 'Ascendant' ? ' III · II · I' : ''}</T>
              <T v="footnote" color={c.text2}>{MEANING[t]}</T>
            </View>
          </View>
        ))}
      </Card>
      <T v="headline">Reference lifts</T>
      <T v="footnote" color={c.text2}>
        Other exercises convert to these with a factor (dumbbells count per hand). Lifts without a known factor use an equipment estimate and are marked “estimated”.
      </T>
      <Card>
        {MUSCLES.map((m) => (
          <View key={m} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
            <T v="subhead">{MUSCLE_LABEL[m]}</T>
            <T v="subhead" color={c.text2} numberOfLines={1} style={{ flexShrink: 1, textAlign: 'right' }}>{exerciseName(REFERENCE[m].lift)}</T>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
