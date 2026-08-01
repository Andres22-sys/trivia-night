# Trivia Night

A full-stack trivia game — Next.js 15 (App Router), TypeScript, Tailwind CSS v4, and
Framer Motion. Same game rules as the Spring Boot version (server owns scoring and
validates every answer), rebuilt as a single Next.js app with real API routes and a
UI on top.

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

## Architecture

```
app/page.tsx (client)  →  app/api/trivia/*  →  lib/store.ts  →  lib/questions.ts
   UI state machine         Route Handlers      game rules       seed data
```

- `lib/store.ts` holds an in-memory `Map<sessionId, GameSession>` and enforces the
  same rules the Spring Boot version did: a submitted answer must belong to the
  session, can't be answered twice, and can't be submitted after the game's done.
  It's stashed on `globalThis` so it survives Next.js's dev-mode hot reloads.
  **This is in-memory, single-instance storage** — fine for a demo, but a real
  deployment would swap it for Postgres (Vercel Postgres, Supabase) or Redis so
  sessions survive restarts and work across multiple server instances.
- `PublicQuestion` (the type sent to the client) omits `correctOptionIndex` at the
  type level, not just by convention — the API route can't accidentally leak it.

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/trivia/games` | Start a new game session |
| POST | `/api/trivia/games/{sessionId}/answers` | Submit an answer to one question |
| GET | `/api/trivia/games/{sessionId}` | Get current score/status |

### Start a game

```bash
curl -X POST http://localhost:3000/api/trivia/games \
  -H "Content-Type: application/json" \
  -d '{"playerName": "Andres", "questionCount": 5, "category": "SCIENCE"}'
```

`category` is optional — omit it to pull from every category.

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
  "status": "IN_PROGRESS"
}
```

A duplicate or out-of-session answer returns `409` with a plain-English message.

## What this project demonstrates

- Full-stack TypeScript: shared types between the API and the UI, no `any`
- Next.js Route Handlers as a real backend — validation, error codes, server-owned
  game state — not just static pages
- A UI state machine (`setup` → `playing` → `results`) driven by real network
  requests, with loading and error states handled explicitly
- Framer Motion used with intent (screen transitions, answer feedback) and gated
  behind `useReducedMotion`, not animation for its own sake
- A visual identity considered from the ground up rather than a template default

## Possible next steps

- Swap the in-memory store for Postgres via Prisma or Drizzle
- Add a leaderboard page ranking past sessions by score
- Deploy to Vercel — this is a zero-config deploy target as-is
