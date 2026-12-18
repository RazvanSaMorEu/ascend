import { AnatomyMap } from './body-map';
import { useStore } from '@/store/store';

import { Text, View } from 'react-native';

import { TIER_COLOR, TIERS, type Rank, type Tier } from '@/lib/standards';
import type { Muscle } from '@/lib/types';
import { Shield } from './art';

/** Rank badge: metallic shield with tier ornaments. */
export function RankBadge({ rank, size = 44 }: { rank: Rank; size?: number }) {
  return <Shield rank={rank} size={size} />;
}

export function tierColor(t: Tier) {
  return TIER_COLOR[t];
}

type Fill = Partial<Record<Muscle, string>>;

/** Simple front/back figure with muscles shaded by rank colour. */
export function BodyMap({ fills, width = 300, onPress }: { fills: Fill; width?: number; onPress?: (m: Muscle) => void }) {
  const sex = useStore((st) => st.profile.sex);
  return <AnatomyMap fills={fills} width={width} sex={sex === 'female' ? 'female' : 'male'} onPress={onPress} />;
}


const SHORT: Record<Tier, string> = { Iron: 'IRON', Bronze: 'BRONZE', Silver: 'SILVER', Gold: 'GOLD', Platinum: 'PLAT', Diamond: 'DIAM', Ascendant: 'ASC' };

/** Seven-tier journey track: nodes per tier, filled up to the current score, a marker where you are now. */
export function RankJourney({ rank }: { rank: Rank }) {
  const pct = Math.min(1, Math.max(0, rank.score / TIERS.length));
  const col = TIER_COLOR[rank.tier];
  return (
    <View style={{ gap: 8 }}>
      <View style={{ height: 22, justifyContent: 'center' }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: '#26262C' }} />
        <View style={{ position: 'absolute', left: 0, width: `${pct * 100}%`, height: 4, borderRadius: 2, backgroundColor: col }} />
        {TIERS.map((t, i) => {
          const reached = rank.score >= i;
          return (
            <View
              key={t}
              style={{
                position: 'absolute', left: `${(i / TIERS.length) * 100}%`, marginLeft: -5, width: 10, height: 10, borderRadius: 5,
                backgroundColor: reached ? TIER_COLOR[t] : '#1B1B20', borderWidth: 1.5, borderColor: reached ? TIER_COLOR[t] : '#3A3A42',
              }}
            />
          );
        })}
        <View
          style={{
            position: 'absolute', left: `${pct * 100}%`, marginLeft: -11, width: 22, height: 22, borderRadius: 11, backgroundColor: '#070708',
            borderWidth: 3, borderColor: col, shadowColor: col, shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 },
          }}
        />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {TIERS.map((t) => (
          <Text key={t} numberOfLines={1} style={{ flex: 1, fontSize: 9, fontWeight: '700', letterSpacing: 0.3, color: t === rank.tier ? TIER_COLOR[t] : '#6E6E69' }}>
            {SHORT[t]}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Row of all tier shields, the current one full size and lit. */
export function TierRow({ current }: { current: Tier }) {
  const idx = TIERS.indexOf(current);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 4 }}>
      {TIERS.map((t, i) => (
        <View key={t} style={{ opacity: i === idx ? 1 : i < idx ? 0.75 : 0.3 }}>
          <Shield rank={{ score: i + 0.5, tier: t, division: '', label: t, progress: 0, nextLabel: null }} size={i === idx ? 40 : 28} />
        </View>
      ))}
    </View>
  );
}
