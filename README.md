# Trivia Night

A full-stack trivia game — Next.js 15 (App Router), TypeScript, Tailwind CSS v4, and
Framer Motion. The server owns scoring and validates every answer; the client is a
state machine on top of real API routes. Supports solo play and a 2-player hot-seat
match on the same device.

## Stack

- **Next.js 15** (App Router, Route Handlers, async `params`)
- **React 19**
- **TypeScript 5**, strict mode
- **Tailwind CSS v4** (CSS-first config via `@theme`, no `tailwind.config.js` needed)
- **Framer Motion** for the answer flash, screen transitions, and tally-mark strokes

## Design direction

Trivia night at a pub, not another dark-mode SaaS gradient page. Chalkboard green
background, a hand-marker display face (Kalam) for headlines, IBM Plex Mono for
anything numeric (it reads like scoreboard type), and a brass-gold / rust pairing
for correct/incorrect instead of the generic lime-on-black combo.

The one deliberate signature move: **score is shown as literal chalk tally marks**
(four strokes + a diagonal strike for every five), not a number badge. It's the
thing this app is remembered by; everything else — buttons, cards, spacing — stays
quiet on purpose.

## Running it

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Playing

- **Solo** — pick a category (or "ALL"), pick a round count, play through your
  tally.
- **2 Players** — toggle "2 Players" on the setup screen and enter both names. Both
  players get the *same* shuffled question set, played one after the other: Player 1
  plays their full round, a handoff screen ("pass the device") hands off to Player 2,
  then a shared results screen compares both scores and declares a winner (or a tie).

Each category currently ships 20 questions, so every round-count option (5/10/15/20)
is available in every category — the setup screen automatically hides options a
category can't fill and shows how many questions are actually available.

## Architecture

```
app/page.tsx (client)  →  app/api/trivia/*  →  lib/store.ts  →  lib/questions.ts
   UI state machine         Route Handlers      game rules       seed data
```

- `lib/store.ts` holds an in-memory `Map<sessionId, GameSession>` and enforces the
  game rules: a submitted answer must belong to the session, can't be answered twice
  *by the same player*, and can't be submitted after the game's done. Each session
  tracks a `players[]` array and a `currentPlayerIndex` — solo games have one player,
  2-player matches have two who take turns through the same question list. It's
  stashed on `globalThis` so it survives Next.js's dev-mode hot reloads.
  **This is in-memory, single-instance storage** — fine for a demo, but a real
  deployment would swap it for Postgres (Vercel Postgres, Supabase) or Redis so
  sessions survive restarts and work across multiple server instances, plus add
  eviction/TTL for old sessions.
- `PublicQuestion` (the type sent to the client) omits `correctOptionIndex` at the
  type level, not just by convention — the API route can't accidentally leak it.

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/trivia/categories` | Question counts per category (and total) |
| POST | `/api/trivia/games` | Start a new game session (solo or 2-player) |
| POST | `/api/trivia/games/{sessionId}/answers` | Submit an answer to one question |
| GET | `/api/trivia/games/{sessionId}` | Get current score/status for every player |

### Start a game

```bash
curl -X POST http://localhost:3000/api/trivia/games \
  -H "Content-Type: application/json" \
  -d '{"playerName": "Andres", "questionCount": 5, "category": "SCIENCE"}'
```

`category` is optional — omit it to pull from every category. Add `player2Name` to
start a 2-player match; both players are dealt the same question set.

```json
{
  "sessionId": "…",
  "questions": [ /* PublicQuestion[] */ ],
  "players": ["Andres", "Sam"]
}
```

### Submit an answer

```bash
curl -X POST http://localhost:3000/api/trivia/games/<sessionId>/answers \
  -H "Content-Type: application/json" \
  -d '{"questionId": 4, "selectedOptionIndex": 1}'
```

```json
{
  "correct": true,
  "correctOptionIndex": 1,
  "currentScore": 1,
  "totalQuestions": 5,
  "status": "IN_PROGRESS",
  "scoringPlayerIndex": 0,
  "nextPlayerIndex": 0
}
```

`status` is one of `IN_PROGRESS`, `AWAITING_HANDOFF` (current player just finished
their round but a teammate is still up), or `COMPLETED`. A duplicate or
out-of-session answer returns `409` with a plain-English message.

## What this project demonstrates

- Full-stack TypeScript: shared types between the API and the UI, no `any`
- Next.js Route Handlers as a real backend — validation, error codes, server-owned
  game state — not just static pages
- A UI state machine (`setup` → `playing` → `handoff` → `results`) driven by real
  network requests, with loading and error states handled explicitly
- Turn-based multiplayer modeled server-side (per-player answer tracking and
  scoring) without a database, just a well-shaped in-memory session
- Framer Motion used with intent (screen transitions, answer feedback) and gated
  behind `useReducedMotion`, not animation for its own sake
- A visual identity considered from the ground up rather than a template default

## Possible next steps

- Swap the in-memory store for Postgres via Prisma or Drizzle, with session TTLs
- Add a leaderboard page ranking past sessions by score
- Expand beyond 2 players (round-robin turn order already generalizes)
- Deploy to Vercel — this is a zero-config deploy target as-is
