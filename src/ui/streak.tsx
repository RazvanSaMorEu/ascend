import { View } from 'react-native';

import { Flame } from './art';
import { Card, Glow, Icon, Pill, T, withAlpha } from './kit';
import { getLang, plural, tr } from '@/lib/i18n';
import { space, useColors } from './theme';

type Day = { ts: number; trained: boolean };

const LABEL = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const LABEL_RO = ['DU', 'LU', 'MA', 'MI', 'JO', 'VI', 'SÂ'];

/** Flame streak hero: big day count, status line, and a joined week of day nodes (trained / rest / today). */
export function StreakHero({
  streak, days, weekDone, weekTarget,
}: {
  streak: { days: number; alive: boolean; restLeft: number; trainedToday: boolean };
  days: Day[];
  weekDone: number;
  weekTarget: number;
}) {
  const c = useColors();
  const lit = streak.alive && streak.days > 0;
  const status = !lit
    ? 'Train today to start a streak'
    : streak.trainedToday
      ? 'Trained today. Streak safe.'
      : streak.restLeft > 0
        ? tr('Rest day. {n} allowed.', { n: plural(streak.restLeft, ['more rest day', 'more rest days'], ['zi de odihnă rămasă', 'zile de odihnă rămase', 'de zile de odihnă rămase']) })
        : 'Train today to keep your streak';
  const urgent = lit && !streak.trainedToday && streak.restLeft === 0;
  const todayIdx = days.length - 1;

  return (
    <Card glow={lit ? c.fire : undefined} style={{ gap: space.lg, alignItems: 'center', paddingTop: space.xl }}>
      {lit && <Glow color={c.fire} size={260} opacity={0.35} style={{ top: -60 }} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Flame size={58} lit={lit} />
        <View>
          <T style={{ fontSize: 56, lineHeight: 60, fontWeight: '800', color: lit ? c.fireHi : c.text3, fontVariant: ['tabular-nums'] }}>{streak.days}</T>
          <T v="caption" color={c.text2} weight="700" style={{ letterSpacing: 1.2 }}>DAY STREAK</T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <Pill label={status.toUpperCase()} color={urgent ? c.red : lit ? c.fire : c.text3} />
      </View>

      <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.xs }}>
        {days.map((d, i) => {
          const today = i === todayIdx;
          // A rest day counts as "rest" when it sits between trained days in the live chain.
          const prevTrained = days.slice(0, i).some((x) => x.trained);
          const rest = !d.trained && prevTrained && (!today || lit);
          const fill = d.trained ? c.fire : 'transparent';
          return (
            <View key={d.ts} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', justifyContent: 'center' }}>
                {i > 0 && <View style={{ position: 'absolute', left: 0, right: '50%', height: 3, borderRadius: 2, backgroundColor: d.trained || rest ? withAlpha(c.fire, 0.55) : c.fill }} />}
                {i < days.length - 1 && <View style={{ position: 'absolute', left: '50%', right: 0, height: 3, borderRadius: 2, backgroundColor: days[i + 1].trained || (d.trained && !days[i + 1].trained) ? withAlpha(c.fire, 0.55) : c.fill }} />}
                <View
                  style={{
                    width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: d.trained ? fill : c.card2,
                    borderWidth: today ? 2 : 1, borderColor: d.trained ? c.fireHi : today ? c.text2 : c.border,
                    shadowColor: c.fire, shadowOpacity: d.trained ? 0.6 : 0, shadowRadius: 10, shadowOffset: { width: 0, height: 0 },
                  }}>
                  {d.trained ? (
                    <Icon ios="checkmark" web="check" size={16} color="#1A0A00" weight="bold" />
                  ) : rest ? (
                    <Icon ios="moon.fill" web="dark_mode" size={14} color={c.blue} />
                  ) : null}
                </View>
              </View>
              <T v="caption" weight="700" color={today ? c.text : c.text3}>{(getLang() === 'ro' ? LABEL_RO : LABEL)[new Date(d.ts).getDay()]}</T>
            </View>
          );
        })}
      </View>

      <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: space.sm, borderTopWidth: 1, borderTopColor: c.separator }}>
        <T v="footnote" color={c.text2}>Rest up to 2 days in a row</T>
        <T v="footnote" weight="700" color={weekDone >= weekTarget ? c.green : c.text}>{tr('{a}/{b} this week', { a: weekDone, b: weekTarget })}</T>
      </View>
    </Card>
  );
}
