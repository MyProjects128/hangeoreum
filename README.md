# 한걸음 · Hangeoreum

A calm, full-featured alternative to Duolingo for Korean: a 28-lesson course from
Hangul to B1 conversation, with mixed exercises, spaced-repetition review, XP,
streaks, achievements and a weekly leaderboard.

## What's inside

- **한글 unit** — four lessons for the alphabet, a reference page with audio and a
  letter trainer.
- **Eight course units** — 356 words, grammar points with examples, and a dialogue
  per lesson. Content is in Korean with Russian translations.
- **Exercise engine** — multiple choice both directions, listening, word-bank
  sentence building, particle cloze and pair matching. Wrong answers come back at
  the end of the lesson.
- **Spaced repetition** — every lesson word is scheduled (10 min / 1 day / weeks),
  rated with four buttons.
- **Progress** — XP and levels, daily goal, streak, 14-day activity, achievements.
- **Accounts** — Supabase email/password auth, cloud progress sync and a weekly
  leaderboard. The app works fully offline as a guest (localStorage).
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

- `profiles` — public username, daily goal, RLS (readable by signed-in users,
  writable only by its owner).
- `progress` — one JSON snapshot per user, owner-only RLS.
- `weekly_xp` — per-week XP for the leaderboard, owner writes, signed-in reads.
- `leaderboard_week` — view of the current week, `security_invoker`.
- `handle_new_user` trigger creates a profile from the sign-up metadata.
- `username_available(text)` RPC for a friendly, race-safe username check.

Sign-up uses email/password. Email autoconfirm should stay enabled for a smooth
demo; with confirmation on, users must click the link in their inbox before
their session exists.

## Structure

```
src/data/        Hangul tables, units, assembled course + word index
src/lib/         store (auth + sync), SRS, exercise generator, speech, helpers
src/app/pages/   Home, Path, Lesson, Review, Hangul, Leagues, Stats, Profile, Auth
src/worker/      static asset Worker
```

GitHub: <https://github.com/MyProjects128/hangeoreum>
