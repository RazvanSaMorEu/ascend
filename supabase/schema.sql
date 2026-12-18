-- Ascend cloud schema. Paste into Supabase → SQL Editor → Run. Safe to re-run.
-- Everyone reads only their own data plus accepted friends' public stats.


-- Public profile (one per auth user)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '',
  overall_score real not null default 0,
  muscle_scores jsonb not null default '{}',
  weekly_volume_kg real not null default 0,
  weekly_sessions int not null default 0,
  streak_weeks int not null default 0,
  total_workouts int not null default 0,
  updated_at timestamptz not null default now()
);

-- Full workout documents, private to the owner (backup + multi-device)
create table if not exists public.workouts (
  id text primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  doc jsonb not null,
  started_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false
);
create index if not exists workouts_user_updated on public.workouts (user_id, updated_at);

-- Shareable summary of a finished workout, used by the friends feed
create table if not exists public.workout_summaries (
  id text primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  title text not null,
  started_at timestamptz not null,
  duration_sec int not null default 0,
  volume_kg real not null default 0,
  sets int not null default 0,
  exercises jsonb not null default '[]',
  prs jsonb not null default '[]',
  deleted boolean not null default false
);
create index if not exists summaries_user_started on public.workout_summaries (user_id, started_at desc);

-- Best estimated 1RM per lift, for per-lift leaderboards
create table if not exists public.lift_bests (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  exercise_id text not null,
  e1rm_kg real not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

create table if not exists public.friendships (
  requester uuid not null references auth.users on delete cascade default auth.uid(),
  addressee uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);

create table if not exists public.reactions (
  summary_id text not null references public.workout_summaries on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  emoji text not null check (char_length(emoji) <= 8),
  created_at timestamptz not null default now(),
  primary key (summary_id, user_id)
);

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  creator uuid not null references auth.users on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 1 and 60),
  metric text not null check (metric in ('volume', 'sessions', 'sets')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.challenge_members (
  challenge_id uuid not null references public.challenges on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  joined_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

-- Helper: are two users accepted friends?
create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted' and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  );
$$;

create or replace function public.can_see(owner uuid) returns boolean
language sql stable as $$ select owner = auth.uid() or public.are_friends(auth.uid(), owner) $$;

alter table public.profiles enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_summaries enable row level security;
alter table public.lift_bests enable row level security;
alter table public.friendships enable row level security;
alter table public.reactions enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_members enable row level security;

-- profiles: anyone signed in can look up a username (to add friends); only you write yours
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using (true);
drop policy if exists profiles_write on public.profiles;
create policy profiles_write on public.profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists workouts_own on public.workouts;
create policy workouts_own on public.workouts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists summaries_read on public.workout_summaries;
create policy summaries_read on public.workout_summaries for select to authenticated using (public.can_see(user_id));
drop policy if exists summaries_write on public.workout_summaries;
create policy summaries_write on public.workout_summaries for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists bests_read on public.lift_bests;
create policy bests_read on public.lift_bests for select to authenticated using (public.can_see(user_id));
drop policy if exists bests_write on public.lift_bests;
create policy bests_write on public.lift_bests for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists friendships_read on public.friendships;
create policy friendships_read on public.friendships for select to authenticated using (auth.uid() in (requester, addressee));
drop policy if exists friendships_request on public.friendships;
create policy friendships_request on public.friendships for insert to authenticated with check (requester = auth.uid() and status = 'pending');
drop policy if exists friendships_accept on public.friendships;
create policy friendships_accept on public.friendships for update to authenticated using (addressee = auth.uid()) with check (addressee = auth.uid());
drop policy if exists friendships_delete on public.friendships;
create policy friendships_delete on public.friendships for delete to authenticated using (auth.uid() in (requester, addressee));

drop policy if exists reactions_read on public.reactions;
create policy reactions_read on public.reactions for select to authenticated
  using (exists (select 1 from public.workout_summaries s where s.id = summary_id and public.can_see(s.user_id)));
drop policy if exists reactions_write on public.reactions;
create policy reactions_write on public.reactions for all to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.workout_summaries s where s.id = summary_id and public.can_see(s.user_id)));

-- challenges: visible to the creator, members, and the creator's friends (so they can join).
-- Helpers are security definer so the two tables' policies don't recurse into each other.
create or replace function public.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.challenge_members m where m.challenge_id = cid and m.user_id = auth.uid());
$$;
create or replace function public.challenge_visible(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.challenges c where c.id = cid and public.can_see(c.creator)) or public.is_member(cid);
$$;

drop policy if exists challenges_read on public.challenges;
create policy challenges_read on public.challenges for select to authenticated using (public.can_see(creator) or public.is_member(id));
drop policy if exists challenges_write on public.challenges;
create policy challenges_write on public.challenges for all to authenticated using (creator = auth.uid()) with check (creator = auth.uid());

drop policy if exists members_read on public.challenge_members;
create policy members_read on public.challenge_members for select to authenticated using (public.challenge_visible(challenge_id));
drop policy if exists members_join on public.challenge_members;
create policy members_join on public.challenge_members for insert to authenticated with check (
  user_id = auth.uid() and public.challenge_visible(challenge_id)
);
drop policy if exists members_leave on public.challenge_members;
create policy members_leave on public.challenge_members for delete to authenticated using (user_id = auth.uid());

-- Challenge standings, computed from members' summaries in the window (security definer so members
-- who aren't friends with each other still see each other's totals for this challenge only).
create or replace function public.challenge_standings(cid uuid)
returns table (user_id uuid, username text, display_name text, score real)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.username, p.display_name,
    coalesce(case c.metric
      when 'volume' then sum(s.volume_kg)
      when 'sessions' then count(s.id)::real
      else sum(s.sets)::real end, 0) as score
  from public.challenges c
  join public.challenge_members m on m.challenge_id = c.id
  join public.profiles p on p.id = m.user_id
  left join public.workout_summaries s on s.user_id = m.user_id and not s.deleted
    and s.started_at between c.starts_at and c.ends_at
  where c.id = cid
    and exists (select 1 from public.challenge_members me where me.challenge_id = cid and me.user_id = auth.uid())
  group by m.user_id, p.username, p.display_name, c.metric
  order by score desc;
$$;
