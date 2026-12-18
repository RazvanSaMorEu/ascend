import { currentUser, supa } from './client';

export type PublicProfile = {
  id: string; username: string; display_name: string; overall_score: number; muscle_scores: Record<string, number>;
  weekly_volume_kg: number; weekly_sessions: number; streak_weeks: number; total_workouts: number; updated_at: string;
};
export type Summary = {
  id: string; user_id: string; title: string; started_at: string; duration_sec: number; volume_kg: number; sets: number;
  exercises: { name: string; sets: number; kg: number; reps: number }[]; prs: { name: string; kind: string; value: number }[];
};
export type FeedItem = Summary & { profile?: PublicProfile; reactions: { user_id: string; emoji: string }[] };
export type Friendship = { requester: string; addressee: string; status: 'pending' | 'accepted'; created_at: string };
export type Challenge = { id: string; creator: string; title: string; metric: 'volume' | 'sessions' | 'sets'; starts_at: string; ends_at: string };

function need() {
  const c = supa();
  if (!c) throw new Error('Cloud is not set up');
  return c;
}
async function me() {
  const u = await currentUser();
  if (!u) throw new Error('Not signed in');
  return u;
}

export async function signUp(email: string, password: string) {
  const { data, error } = await need().auth.signUp({ email, password });
  if (error) throw error;
  return data;
}
export async function signIn(email: string, password: string) {
  const { data, error } = await need().auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}
export async function signOut() {
  await supa()?.auth.signOut();
}

export async function usernameTaken(username: string, selfId?: string) {
  const { data } = await need().from('profiles').select('id').eq('username', username).maybeSingle();
  return !!data && data.id !== selfId;
}

export async function claimProfile(username: string, displayName: string) {
  const u = await me();
  const { error } = await need().from('profiles').upsert({ id: u.id, username, display_name: displayName });
  if (error) throw error;
}

export async function getProfile(id: string) {
  const { data, error } = await need().from('profiles').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as PublicProfile | null;
}

export async function findByUsername(q: string) {
  const { data, error } = await need().from('profiles').select('*').ilike('username', `${q.replace(/[%_]/g, '')}%`).limit(10);
  if (error) throw error;
  return (data ?? []) as PublicProfile[];
}

export async function friendships() {
  const u = await me();
  const { data, error } = await need().from('friendships').select('*');
  if (error) throw error;
  const rows = (data ?? []) as Friendship[];
  const otherIds = rows.map((r) => (r.requester === u.id ? r.addressee : r.requester));
  const profiles = otherIds.length ? await profilesByIds(otherIds) : [];
  const pmap = new Map(profiles.map((p) => [p.id, p]));
  return {
    me: u.id,
    friends: rows.filter((r) => r.status === 'accepted').map((r) => pmap.get(r.requester === u.id ? r.addressee : r.requester)).filter(Boolean) as PublicProfile[],
    incoming: rows.filter((r) => r.status === 'pending' && r.addressee === u.id).map((r) => pmap.get(r.requester)).filter(Boolean) as PublicProfile[],
    outgoing: rows.filter((r) => r.status === 'pending' && r.requester === u.id).map((r) => pmap.get(r.addressee)).filter(Boolean) as PublicProfile[],
  };
}

export async function profilesByIds(ids: string[]) {
  const { data, error } = await need().from('profiles').select('*').in('id', ids);
  if (error) throw error;
  return (data ?? []) as PublicProfile[];
}

export async function requestFriend(id: string) {
  const u = await me();
  // If they already asked us, accept instead.
  const { data } = await need().from('friendships').select('*').eq('requester', id).eq('addressee', u.id).maybeSingle();
  if (data) return acceptFriend(id);
  const { error } = await need().from('friendships').insert({ requester: u.id, addressee: id });
  if (error && !/duplicate/i.test(error.message)) throw error;
}
export async function acceptFriend(id: string) {
  const u = await me();
  const { error } = await need().from('friendships').update({ status: 'accepted' }).eq('requester', id).eq('addressee', u.id);
  if (error) throw error;
}
export async function removeFriend(id: string) {
  const u = await me();
  const c = need();
  await c.from('friendships').delete().eq('requester', u.id).eq('addressee', id);
  await c.from('friendships').delete().eq('requester', id).eq('addressee', u.id);
}

export async function feed(limit = 40): Promise<FeedItem[]> {
  const c = need();
  const { data, error } = await c.from('workout_summaries').select('*').eq('deleted', false).order('started_at', { ascending: false }).limit(limit);
  if (error) throw error;
  const items = (data ?? []) as Summary[];
  if (!items.length) return [];
  const [profiles, reacts] = await Promise.all([
    profilesByIds([...new Set(items.map((i) => i.user_id))]),
    c.from('reactions').select('summary_id, user_id, emoji').in('summary_id', items.map((i) => i.id)),
  ]);
  const pmap = new Map(profiles.map((p) => [p.id, p]));
  const rmap = new Map<string, { user_id: string; emoji: string }[]>();
  for (const r of (reacts.data ?? []) as { summary_id: string; user_id: string; emoji: string }[]) {
    rmap.set(r.summary_id, [...(rmap.get(r.summary_id) ?? []), { user_id: r.user_id, emoji: r.emoji }]);
  }
  return items.map((i) => ({ ...i, profile: pmap.get(i.user_id), reactions: rmap.get(i.id) ?? [] }));
}

export async function react(summaryId: string, emoji: string | null) {
  const u = await me();
  const c = need();
  if (!emoji) {
    await c.from('reactions').delete().eq('summary_id', summaryId).eq('user_id', u.id);
    return;
  }
  const { error } = await c.from('reactions').upsert({ summary_id: summaryId, user_id: u.id, emoji });
  if (error) throw error;
}

export async function userSummaries(userId: string, limit = 20) {
  const { data, error } = await need().from('workout_summaries').select('*').eq('user_id', userId).eq('deleted', false).order('started_at', { ascending: false }).limit(limit);
  if (error) throw error;
  return (data ?? []) as Summary[];
}

/** Leaderboard of you + friends. RLS limits rows to people you can see. */
export async function leaderboard(): Promise<PublicProfile[]> {
  const { friends, me: myId } = await friendships();
  const mine = await getProfile(myId);
  return [...(mine ? [mine] : []), ...friends];
}

export async function liftBoard(exerciseId: string) {
  const { data, error } = await need().from('lift_bests').select('user_id, e1rm_kg').eq('exercise_id', exerciseId).order('e1rm_kg', { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []) as { user_id: string; e1rm_kg: number }[];
}

export async function popularLifts() {
  const { data, error } = await need().from('lift_bests').select('exercise_id').limit(1000);
  if (error) throw error;
  const count = new Map<string, number>();
  for (const r of data ?? []) count.set(r.exercise_id, (count.get(r.exercise_id) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

export async function challenges() {
  const u = await me();
  const c = need();
  const { data, error } = await c.from('challenges').select('*').order('ends_at', { ascending: false }).limit(50);
  if (error) throw error;
  const list = (data ?? []) as Challenge[];
  const { data: mem } = await c.from('challenge_members').select('challenge_id').eq('user_id', u.id);
  const joined = new Set((mem ?? []).map((m) => m.challenge_id as string));
  return list.map((ch) => ({ ...ch, joined: joined.has(ch.id) }));
}

export async function createChallenge(title: string, metric: Challenge['metric'], days: number) {
  const u = await me();
  const c = need();
  const starts = new Date();
  starts.setHours(0, 0, 0, 0);
  const ends = new Date(starts.getTime() + days * 864e5 - 1000);
  const { data, error } = await c.from('challenges').insert({ creator: u.id, title, metric, starts_at: starts.toISOString(), ends_at: ends.toISOString() }).select().single();
  if (error) throw error;
  await joinChallenge((data as Challenge).id);
  return data as Challenge;
}

export async function joinChallenge(id: string) {
  const u = await me();
  const { error } = await need().from('challenge_members').insert({ challenge_id: id, user_id: u.id });
  if (error && !/duplicate/i.test(error.message)) throw error;
}
export async function leaveChallenge(id: string) {
  const u = await me();
  await need().from('challenge_members').delete().eq('challenge_id', id).eq('user_id', u.id);
}
export async function getChallenge(id: string) {
  const { data, error } = await need().from('challenges').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as Challenge | null;
}
export async function standings(id: string) {
  const { data, error } = await need().rpc('challenge_standings', { cid: id });
  if (error) throw error;
  return (data ?? []) as { user_id: string; username: string; display_name: string; score: number }[];
}
