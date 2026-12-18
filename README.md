# Ascend

A fast, offline-first gym tracker for iPhone, for you and your friends. Log sets in seconds, get told what to lift next, rank every muscle from Iron to Ascendant against real strength standards, and climb with your friends.

## Features

- **Logging:** pre-filled sets, tap-to-copy previous values, warm-up / drop / failure sets, RIR or RPE, supersets, notes, rest timer with a lock-screen notification, plate and warm-up calculators.
- **Smart progression:** double progression per exercise, small-plate aware for kg and lb, plateau detection with automatic deloads, and a deload every 6th program week.
- **Programs:** a quiz builds a 2–6 day plan around your schedule, session length, equipment, injuries and weak muscles. You can swap any exercise or adjust its sets and reps.
- **Ranks:** 11 muscles × 7 tiers × 3 divisions, scored from your best estimated 1RM relative to bodyweight, sex and age. A body map shows each muscle's tier, and the app tells you the exact lift you need for the next division.
- **Progress:** PRs (e1RM, weight, volume, reps), charts per exercise, weekly volume, a heatmap, sets per muscle, and bodyweight.
- **Friends (optional, Supabase):** feed with reactions, leaderboards, a board per lift, challenges, and profiles.
- **Your data:** stored on the phone, with JSON backup/restore and CSV export.

The 887 exercises come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain).

## Install on your iPhone (Sideloadly)

1. On GitHub, go to **Actions → iOS unsigned IPA → Run workflow**. It takes about 20 minutes.
2. Download the `Ascend-ipa` artifact and unzip it to get `Ascend.ipa`.
3. Open Sideloadly, plug in your iPhone, drop in `Ascend.ipa`, enter your Apple ID and press **Start**.
4. On the iPhone, go to **Settings → General → VPN & Device Management**, trust your Apple ID, and turn on **Developer Mode** (Settings → Privacy & Security) if you're asked to.

**Free Apple ID:** the app stops opening after 7 days. Re-run Sideloadly with the same IPA before then; with the same Apple ID and bundle id your data stays. Sideloadly's auto-refresh can do this for you while your PC is on. Export a backup now and then (You → Settings → Export backup) just in case.

## Friends & cloud (optional)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste in `supabase/schema.sql` and run it.
3. Under **Authentication → Sign In / Providers → Email**, turn off "Confirm email" if you don't want confirmation mails.
4. In the app go to **Friends → Set up**, then paste the Project URL and the anon (public) key from **Project Settings → API**.
5. Everyone in your group uses the same URL and key, creates an account, and adds each other by username.

Row-level security means friends see only workout summaries, ranks and lift bests, never your full logs. `tests/schema.test.mjs` checks these rules.

## Develop

```bash
npm install
npm run web        # browser preview on :8095
npm test           # logic tests and database access-rule tests
npm run typecheck
```

Expo SDK 58, Expo Router, zustand with AsyncStorage, react-native-svg and supabase-js. Native folders are generated in CI (`expo prebuild`), so don't commit `ios/`.

### Offline photos

Before running Expo or typechecking a fresh checkout, clone yuhonas/free-exercise-db at revision 1970b4a8326c2e2f65d289aca7f9b7420fddf48e into a sibling directory named photo-source. Run `node scripts/prepare-photos.mjs ../photo-source/exercises`. CI does this automatically. The 1,746 JPEGs are from free-exercise-db (see src/data/EXERCISES_LICENSE.txt). The other 14 movements use schematic diagrams.
