# 한걸음 · Hangeoreum

A calm, full-featured alternative to Duolingo for Korean: a 76-lesson course from
Hangul to B1, with mixed exercises, spaced-repetition review of words and grammar,
XP, streaks, achievements and a weekly league with cohorts.

## What's inside

- **한글 unit** — four lessons for the alphabet, a reference page with audio and a
  letter trainer.
- **Twenty-four units** — 1,028 words, 150 grammar points with examples, and a
  dialogue per lesson. Units 1–8 are A1–A2; units 9–24 are B1 (health, housing,
  work, opinions, relationships, education, technology, media, culture, ecology,
  money, transport, sport, cooking, society and plans). Content is in Korean with
  Russian translations. This is a broad B1 pass: an exam-level B1 vocabulary list
  is still roughly twice this size, so the course is honest about being B1 in
  range rather than in every word.
- **Exercise engine** — multiple choice both directions, listening, word-bank
  sentence building, particle cloze, pair matching and free typing (Korean or
  romanization). Every word in a lesson gets at least one exercise, mistakes come
  back at the end, and due words warm up the next lesson.
- **Grammar in context** — each lesson opens with its grammar and dialogue, and
  both are readable before the exercises start.
- **Spaced repetition** — words *and* grammar points are scheduled (10 min / 1 day /
  weeks), rated with four buttons. Review adds typed recall, a forecast for today /
  tomorrow / the week, review-ahead, and a «difficult cards» mode for leeches.
- **Progress** — XP and levels, daily goal, streak, 14-day activity, achievements.
  Repeating a finished lesson pays practice XP only, not the full reward.
- **Accounts** — Supabase email/password auth, cloud progress sync, and a weekly
  league split into divisions and cohorts of up to 30. The week boundary, cohort,
  rank and XP clamp are computed in Postgres; the browser no longer writes the
  leaderboard (full anti-cheat would require server-validated lesson events).
- **Design** — warm paper, ink and seal-red, Korean serif headings, no mascots.

## Run it

```sh
bun install
bun run dev        # http://127.0.0.1:5173
bun run typecheck
bun run build      # dist/client + dist/hangeoreum/index.js
```

Copy `.env.example` to `.env` and add the Supabase project URL and publishable
key. Without them the app still works locally; only auth and the leaderboard are
disabled.

## Supabase

The project `cclxzgdkphwlbcgztqla` (region `eu-central-1`) already has the schema:

- `profiles` — public username (case-insensitive unique), daily goal, RLS.
- `progress` — one JSON snapshot per user, owner-only RLS.
- `weekly_xp` — per-week XP with `division` (`paper` / `ink` / `seal`) and a
  `cohort` of up to 30. Direct table access is closed; the app uses RPCs.
- `server_week()` — Monday boundary in `Europe/Moscow`, one for everybody.
- `league_join()` — joins or creates this week's cohort, promoting the top three
  and demoting the bottom five when the previous cohort had at least ten people.
- `weekly_sync(xp)` — clamps and writes the week's XP for the signed-in user.
- `league_table()` — the caller's cohort with rank, username, XP and `is_me`.
- `handle_new_user` trigger creates a profile from the sign-up metadata.
- `username_available(text)` RPC backed by the unique index.

Sign-up uses email/password. Email autoconfirm is enabled for the demo; with
confirmation on, users must click the link in their inbox before their session
exists. Before a public launch, replace the localhost `site_url` and redirect
allow-list with the real domain.

### Mobile

The app is responsive and installable-ready: the lesson screen keeps its action bar
above the home indicator (`env(safe-area-inset-bottom)`), inputs use 16px on small
screens so iOS does not zoom, and typing exercises accept romanization when a Korean
keyboard is unavailable. Listening exercises show the word as text when the device
has no Korean voice.

## Structure

```
src/data/        Hangul tables, units, assembled course + word index
src/lib/         store (auth + sync), SRS, exercise generator, speech, helpers
src/app/pages/   Home, Path, Lesson, Review, Hangul, Leagues, Stats, Profile, Auth
src/worker/      static asset Worker
```

GitHub: <https://github.com/MyProjects128/hangeoreum>
