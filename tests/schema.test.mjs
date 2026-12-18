// Runs supabase/schema.sql in PGlite with a stubbed auth schema and checks the access rules.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
const C = '00000000-0000-0000-0000-00000000000c';

async function setup() {
  const db = new PGlite();
  await db.exec(`
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
    grant execute on function auth.uid() to authenticated;
    insert into auth.users values ('${A}'), ('${B}'), ('${C}');
  `);
  await db.exec(fs.readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
  await db.exec(`grant usage on schema public to authenticated; grant all on all tables in schema public to authenticated; grant execute on all functions in schema public to authenticated;`);
  return db;
}
async function as(db, uid, sql, params) {
  await db.exec(`reset role; set app.uid = '${uid}'; set role authenticated;`);
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec('reset role;');
  }
}

test('schema runs twice (idempotent) and RLS isolates users', async () => {
  const db = await setup();
  await db.exec(fs.readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
  for (const [u, n] of [[A, 'alice'], [B, 'bob'], [C, 'cara']]) await as(db, u, `insert into profiles (id, username) values ($1, $2)`, [u, n]);
  await assert.rejects(as(db, A, `insert into profiles (id, username) values ($1, 'evil')`, [B]));
  await assert.rejects(as(db, A, `insert into profiles (id, username) values ($1, 'Bad Name!')`, [A]));

  // Private workouts
  await as(db, A, `insert into workouts (id, doc, started_at, updated_at) values ('wa', '{}', now(), now())`);
  assert.equal((await as(db, B, `select * from workouts`)).rows.length, 0);
  assert.equal((await as(db, A, `select * from workouts`)).rows.length, 1);

  // Summaries hidden until friends
  await as(db, A, `insert into workout_summaries (id, title, started_at, volume_kg, sets) values ('wa', 'Push', now(), 5000, 15)`);
  assert.equal((await as(db, B, `select * from workout_summaries`)).rows.length, 0);
  await as(db, B, `insert into friendships (requester, addressee) values ($1, $2)`, [B, A]);
  assert.equal((await as(db, B, `select * from workout_summaries`)).rows.length, 0, 'pending is not friends');
  // B cannot accept their own request
  await as(db, B, `update friendships set status = 'accepted' where requester = $1`, [B]);
  assert.equal((await as(db, B, `select status from friendships`)).rows[0].status, 'pending');
  await as(db, A, `update friendships set status = 'accepted' where requester = $1 and addressee = $2`, [B, A]);
  assert.equal((await as(db, B, `select * from workout_summaries`)).rows.length, 1);
  assert.equal((await as(db, C, `select * from workout_summaries`)).rows.length, 0);
  assert.equal((await as(db, B, `select * from workouts`)).rows.length, 0, 'full workouts stay private');

  // Reactions only on visible summaries
  await as(db, B, `insert into reactions (summary_id, emoji) values ('wa', '🔥')`);
  await assert.rejects(as(db, C, `insert into reactions (summary_id, emoji) values ('wa', '🔥')`));

  // Challenges: C can't see or join A's challenge; B (friend) can
  const ch = (await as(db, A, `insert into challenges (title, metric, starts_at, ends_at) values ('Week', 'volume', now() - interval '1 day', now() + interval '6 days') returning id`)).rows[0].id;
  await as(db, A, `insert into challenge_members (challenge_id) values ($1)`, [ch]);
  assert.equal((await as(db, C, `select * from challenges`)).rows.length, 0);
  await assert.rejects(as(db, C, `insert into challenge_members (challenge_id) values ($1)`, [ch]));
  await as(db, B, `insert into challenge_members (challenge_id) values ($1)`, [ch]);
  const st = (await as(db, B, `select * from challenge_standings($1)`, [ch])).rows;
  assert.equal(st.length, 2);
  assert.equal(st[0].username, 'alice');
  assert.equal(Number(st[0].score), 5000);
  assert.equal((await as(db, C, `select * from challenge_standings($1)`, [ch])).rows.length, 0, 'non-members get nothing');

  // Lift bests follow friendship
  await as(db, A, `insert into lift_bests (exercise_id, e1rm_kg) values ('Barbell_Squat', 140)`);
  assert.equal((await as(db, B, `select * from lift_bests`)).rows.length, 1);
  assert.equal((await as(db, C, `select * from lift_bests`)).rows.length, 0);
});
