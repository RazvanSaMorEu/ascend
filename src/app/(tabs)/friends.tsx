import { router, useFocusEffect } from 'expo-router';
import { useNow } from '@/ui/rest';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fmtDuration, fmtVolume, fmtWeight } from '@/lib/math';
import { rankFromScore } from '@/lib/standards';
import { MUSCLE_LABEL, MUSCLES, type Muscle } from '@/lib/types';
import { useAuthUser, useLoad } from '@/sync/hooks';
import {
  acceptFriend, challenges, feed, findByUsername, friendships, leaderboard, react, requestFriend, type FeedItem, type PublicProfile,
} from '@/sync/social';
import { useStore } from '@/store/store';
import { Button, Card, Chip, Empty, Field, Icon, Row, Section, Segmented, T } from '@/ui/kit';
import { RankBadge } from '@/ui/rank';
import { Flame, Trophy } from '@/ui/art';
import { plural, tr, uiLocale } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

type Tab = 'feed' | 'board' | 'challenges';

export default function Friends() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, ready, configured } = useAuthUser();
  const [tab, setTab] = useState<Tab>('feed');

  const header = (
    <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: space.lg, gap: space.md, backgroundColor: c.bg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T v="largeTitle">Friends</T>
        {user && (
          <Pressable onPress={() => router.push('/cloud')} accessibilityRole="button" accessibilityLabel="Cloud settings" hitSlop={8}>
            <Icon ios="icloud" web="cloud" size={24} color={c.tint} />
          </Pressable>
        )}
      </View>
      {user && (
        <Segmented
          options={[{ label: 'Feed', value: 'feed' }, { label: 'Leaderboard', value: 'board' }, { label: 'Challenges', value: 'challenges' }]}
          value={tab}
          onChange={setTab}
        />
      )}
    </View>
  );

  if (!ready) return <View style={{ flex: 1, backgroundColor: c.bg }}>{header}<ActivityIndicator style={{ marginTop: 40 }} /></View>;

  if (!configured || !user) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingBottom: 120 }}>
        {header}
        <View style={{ padding: space.lg }}>
          <Empty
            ios="person.2.fill"
            web="group"
            title="Train with friends"
            body={
              configured
                ? 'Sign in to see your friends’ workouts and PRs, compare ranks on the leaderboard and run weekly challenges.'
                : 'Friends, leaderboards, challenges and cloud backup use a free Supabase project. Setup takes about 3 minutes; your logs stay on this phone until you turn it on.'
            }
            action={
              configured ? <Button title="Sign in or create account" onPress={() => router.push('/auth')} /> : <Button title="Set up cloud & friends" onPress={() => router.push('/cloud')} />
            }
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {header}
      {tab === 'feed' && <Feed meId={user.id} />}
      {tab === 'board' && <Board meId={user.id} />}
      {tab === 'challenges' && <Challenges />}
    </View>
  );
}

// Stored reaction codes stay as before (server schema); they render as Ascend's own drawn icons.
const EMOJI = ['💪', '🔥', '👏', '🏆'];
function ReactionIcon({ code, on }: { code: string; on: boolean }) {
  const col = on ? '#09090B' : '#F4F4F0';
  if (code === '🔥') return <Flame size={16} />;
  if (code === '🏆') return <Trophy size={18} />;
  if (code === '💪') return <Icon ios="dumbbell.fill" web="fitness_center" size={16} color={col} />;
  return <Icon ios="hands.clap.fill" web="thumb_up" size={16} color={col} />;
}

function Feed({ meId }: { meId: string }) {
  const c = useColors();
  const units = useStore((s) => s.settings.units);
  const { data, error, loading, reload } = useLoad(feed);
  const [local, setLocal] = useState<Record<string, string | null>>({});
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  return (
    <ScrollView
      contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 120, maxWidth: 720, width: '100%', alignSelf: 'center' }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}>
      {error && <T color={c.red}>{error}</T>}
      {data && !data.length && (
        <Empty ios="newspaper" web="newspaper" title="Quiet in here" body="Add friends from the Leaderboard tab. Their finished workouts and PRs show up here." />
      )}
      {data?.map((item) => <FeedCard key={item.id} item={item} meId={meId} units={units} mine={local[item.id]} onReact={async (e) => {
        setLocal((x) => ({ ...x, [item.id]: e }));
        try { await react(item.id, e); } catch { /* shown on next refresh */ }
      }} />)}
    </ScrollView>
  );
}

function FeedCard({ item, meId, units, mine, onReact }: { item: FeedItem; meId: string; units: 'kg' | 'lb'; mine?: string | null; onReact: (e: string | null) => void }) {
  const c = useColors();
  const myReaction = mine !== undefined ? mine : item.reactions.find((r) => r.user_id === meId)?.emoji ?? null;
  const others = item.reactions.filter((r) => r.user_id !== meId);
  const counts = new Map<string, number>();
  for (const r of others) counts.set(r.emoji, (counts.get(r.emoji) ?? 0) + 1);
  if (myReaction) counts.set(myReaction, (counts.get(myReaction) ?? 0) + 1);
  const rank = rankFromScore(item.profile?.overall_score ?? 0);
  return (
    <Card>
      <Pressable onPress={() => router.push({ pathname: '/user/[id]', params: { id: item.user_id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <RankBadge rank={rank} size={36} />
        <View style={{ flex: 1 }}>
          <T v="headline">{item.user_id === meId ? 'You' : item.profile?.display_name || item.profile?.username}</T>
          <T v="footnote" color={c.text2}>
            {new Date(item.started_at).toLocaleDateString(uiLocale(), { weekday: 'short', day: 'numeric', month: 'short' })} · {fmtDuration(item.duration_sec)}
          </T>
        </View>
      </Pressable>
      <T v="title3">{item.title}</T>
      <View style={{ flexDirection: 'row', gap: space.lg }}>
        <T v="subhead" color={c.text2}>{fmtVolume(item.volume_kg, units)}</T>
        <T v="subhead" color={c.text2}>{tr('{n} sets', { n: item.sets })}</T>
        <T v="subhead" color={c.text2}>{item.exercises.length} exercises</T>
      </View>
      {item.prs.length > 0 && (
        <View style={{ backgroundColor: c.greenSoft, borderRadius: 10, padding: 10, gap: 2 }}>
          {item.prs.slice(0, 4).map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Trophy size={14} /><T v="footnote" color={c.green} weight="600" style={{ flex: 1 }}>{p.name}: {p.kind === 'reps' ? `${p.value} reps` : p.kind === 'volume' ? fmtVolume(p.value, units) : fmtWeight(p.value, units)}{p.kind === 'e1rm' ? ' est. 1RM' : ''}</T></View>
          ))}
        </View>
      )}
      <View style={{ gap: 2 }}>
        {item.exercises.slice(0, 5).map((e, i) => (
          <T key={i} v="footnote" color={c.text2} numberOfLines={1}>{e.sets} × {e.name}{e.kg ? ` · ${fmtWeight(e.kg, units)} × ${e.reps}` : ''}</T>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {EMOJI.map((e) => (
          <Chip key={e} left={<ReactionIcon code={e} on={myReaction === e} />} label={counts.get(e) ? String(counts.get(e)) : ''} selected={myReaction === e} onPress={() => onReact(myReaction === e ? null : e)} />
        ))}
      </View>
    </Card>
  );
}

function Board({ meId }: { meId: string }) {
  const c = useColors();
  const units = useStore((s) => s.settings.units);
  const [metric, setMetric] = useState<'overall' | Muscle | 'volume' | 'streak'>('overall');
  const board = useLoad(leaderboard);
  const fr = useLoad(friendships);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<PublicProfile[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const refreshBoard = board.reload, refreshFriends = fr.reload;
  useFocusEffect(useCallback(() => { refreshBoard(); refreshFriends(); }, [refreshBoard, refreshFriends]));

  const sorted = useMemo(() => {
    const list = [...(board.data ?? [])];
    const val = (p: PublicProfile) =>
      metric === 'overall' ? p.overall_score : metric === 'volume' ? p.weekly_volume_kg : metric === 'streak' ? p.streak_weeks : (p.muscle_scores?.[metric] ?? 0);
    return list.sort((a, b) => val(b) - val(a)).map((p) => ({ p, v: val(p) }));
  }, [board.data, metric]);

  const search = async () => {
    setMsg(null);
    try {
      const r = await findByUsername(q.trim().toLowerCase());
      setResults(r.filter((p) => p.id !== meId));
      if (!r.length) setMsg('No one with that username.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Search failed');
    }
  };

  const friendIds = new Set([...(fr.data?.friends ?? []), ...(fr.data?.outgoing ?? [])].map((p) => p.id));

  return (
    <ScrollView
      contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 120, maxWidth: 720, width: '100%', alignSelf: 'center' }}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={board.loading} onRefresh={() => { board.reload(); fr.reload(); }} />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        <Chip label="Overall" selected={metric === 'overall'} onPress={() => setMetric('overall')} />
        <Chip label="Volume this week" selected={metric === 'volume'} onPress={() => setMetric('volume')} />
        <Chip label="Streak" selected={metric === 'streak'} onPress={() => setMetric('streak')} />
        {MUSCLES.map((m) => <Chip key={m} label={MUSCLE_LABEL[m]} selected={metric === m} onPress={() => setMetric(m)} />)}
      </ScrollView>

      {board.error && <T color={c.red}>{board.error}</T>}
      <Section title={metric === 'volume' ? 'This week' : 'You and your friends'}>
        {sorted.map(({ p, v }, i) => (
          <Row
            key={p.id}
            title={`${i + 1}. ${p.id === meId ? tr('You (me)') : p.display_name || p.username}`}
            subtitle={`@${p.username}`}
            left={<RankBadge rank={rankFromScore(metric === 'volume' || metric === 'streak' ? p.overall_score : v)} size={32} />}
            value={metric === 'volume' ? fmtVolume(v, units) : metric === 'streak' ? `${v} wk` : rankFromScore(v).label}
            onPress={p.id === meId ? undefined : () => router.push({ pathname: '/user/[id]', params: { id: p.id } })}
          />
        ))}
      </Section>

      {(fr.data?.incoming.length ?? 0) > 0 && (
        <Section title="Friend requests">
          {fr.data!.incoming.map((p) => (
            <Row key={p.id} title={p.display_name || p.username} subtitle={`@${p.username}`} right={<Button title="Accept" small onPress={async () => { await acceptFriend(p.id); fr.reload(); board.reload(); }} />} />
          ))}
        </Section>
      )}

      <View style={{ gap: space.sm }}>
        <T v="footnote" color={c.text2} style={{ marginLeft: space.lg }}>ADD FRIENDS</T>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Field value={q} onChangeText={setQ} placeholder="Search username" style={{ flex: 1 }} onSubmitEditing={search} />
          <Button title="Find" onPress={search} disabled={q.trim().length < 2} />
        </View>
        {msg && <T v="footnote" color={c.text2}>{msg}</T>}
        {results.length > 0 && (
          <Section>
            {results.map((p) => (
              <Row
                key={p.id}
                title={p.display_name || p.username}
                subtitle={`@${p.username} · ${rankFromScore(p.overall_score).label}`}
                right={
                  friendIds.has(p.id) ? <T v="footnote" color={c.text2}>Added</T> : (
                    <Button title="Add" small onPress={async () => { await requestFriend(p.id); fr.reload(); }} />
                  )
                }
              />
            ))}
          </Section>
        )}
        {(fr.data?.outgoing.length ?? 0) > 0 && (
          <T v="footnote" color={c.text2}>Waiting on: {fr.data!.outgoing.map((p) => '@' + p.username).join(', ')}</T>
        )}
      </View>
    </ScrollView>
  );
}

function Challenges() {
  const c = useColors();
  const now = useNow(true, 60000);
  const { data, error, loading, reload } = useLoad(challenges);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  const active = (data ?? []).filter((ch) => new Date(ch.ends_at).getTime() >= now);
  const past = (data ?? []).filter((ch) => new Date(ch.ends_at).getTime() < now);
  const metricLabel = { volume: 'Most volume', sessions: 'Most sessions', sets: 'Most hard sets' };
  return (
    <ScrollView
      contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 120, maxWidth: 720, width: '100%', alignSelf: 'center' }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}>
      <Button title="New challenge" icon={{ ios: 'flag.checkered', web: 'flag' }} onPress={() => router.push('/challenge/new')} />
      {error && <T color={c.red}>{error}</T>}
      {data && !data.length && <Empty ios="flag.checkered" web="flag" title="No challenges yet" body="Start a 7-day volume battle or a sessions race. Friends can join from here." />}
      {active.length > 0 && (
        <Section title="Active">
          {active.map((ch) => (
            <Row
              key={ch.id}
              title={ch.title}
              subtitle={`${tr(metricLabel[ch.metric])} · ${tr('ends {d}', { d: new Date(ch.ends_at).toLocaleDateString(uiLocale(), { weekday: 'short', day: 'numeric', month: 'short' }) })}${ch.joined ? '' : ' · ' + tr('tap to join')}`}
              onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: ch.id } })}
            />
          ))}
        </Section>
      )}
      {past.length > 0 && (
        <Section title="Finished">
          {past.slice(0, 10).map((ch) => (
            <Row key={ch.id} title={ch.title} subtitle={metricLabel[ch.metric]} onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: ch.id } })} />
          ))}
        </Section>
      )}
    </ScrollView>
  );
}
