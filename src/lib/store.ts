import { randomUUID } from "crypto";
import { QUESTIONS } from "./questions";
import type {
  Category,
  GameSession,
  GameSessionResponse,
  GameStatus,
  PublicQuestion,
  Question,
  StartGameResponse,
  SubmitAnswerResponse,
} from "./types";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/**
 * A plain Map would be wiped on every hot-reload in dev (each reload re-runs
 * this module). Stashing it on `globalThis` survives reloads the same way a
 * Prisma client singleton does. In production this is one server instance's
 * memory -- fine for a demo, but a real deployment would swap this for
 * Postgres/Redis so sessions survive restarts and work across instances.
 */
const globalForStore = globalThis as unknown as { gameSessions?: Map<string, GameSession> };
const sessions = globalForStore.gameSessions ?? new Map<string, GameSession>();
globalForStore.gameSessions = sessions;

function toPublic(question: Question): PublicQuestion {
  return {
    id: question.id,
    text: question.text,
    category: question.category,
    difficulty: question.difficulty,
    options: question.options,
  };
}

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function startGame(
  playerName: string,
  questionCount: number,
  category?: Category,
  player2Name?: string,
): StartGameResponse {
  const pool = category ? QUESTIONS.filter((q) => q.category === category) : QUESTIONS;

  if (pool.length === 0) {
    throw new ApiError(409, "INVALID_ACTION", "No questions available for the requested category");
  }

  const dealt = shuffled(pool).slice(0, Math.min(questionCount, pool.length));
  const questionIds = dealt.map((q) => q.id);

  const players = [{ name: playerName, score: 0, answeredQuestionIds: [] as number[] }];
  if (player2Name) {
    players.push({ name: player2Name, score: 0, answeredQuestionIds: [] });
  }

  const session: GameSession = {
    id: randomUUID(),
    questionIds,
    players,
    currentPlayerIndex: 0,
    status: "IN_PROGRESS",
    createdAt: new Date().toISOString(),
  };
  sessions.set(session.id, session);

  return {
    sessionId: session.id,
    questions: dealt.map(toPublic),
    players: players.map((p) => p.name),
  };
}

export function submitAnswer(
  sessionId: string,
  questionId: number,
  selectedOptionIndex: number,
): SubmitAnswerResponse {
  const session = sessions.get(sessionId);
  if (!session) {
    throw new ApiError(404, "NOT_FOUND", `Game session not found with id: ${sessionId}`);
  }
  if (session.status === "COMPLETED") {
    throw new ApiError(409, "INVALID_ACTION", `Game session ${sessionId} has already finished`);
  }
  if (!session.questionIds.includes(questionId)) {
    throw new ApiError(409, "INVALID_ACTION", `Question ${questionId} is not part of this game session`);
  }

  const scoringPlayerIndex = session.currentPlayerIndex;
  const player = session.players[scoringPlayerIndex]!;

  if (player.answeredQuestionIds.includes(questionId)) {
    throw new ApiError(
      409,
      "INVALID_ACTION",
      `Question ${questionId} has already been answered by ${player.name}`,
    );
  }

  const question = QUESTIONS.find((q) => q.id === questionId);
  if (!question) {
    throw new ApiError(404, "NOT_FOUND", `Question not found with id: ${questionId}`);
  }

  const correct = selectedOptionIndex === question.correctOptionIndex;
  player.answeredQuestionIds.push(questionId);
  if (correct) player.score += 1;

  let status: GameStatus = "IN_PROGRESS";
  if (player.answeredQuestionIds.length >= session.questionIds.length) {
    if (scoringPlayerIndex + 1 < session.players.length) {
      session.currentPlayerIndex = scoringPlayerIndex + 1;
      status = "AWAITING_HANDOFF";
    } else {
      status = "COMPLETED";
      session.completedAt = new Date().toISOString();
    }
  }
  session.status = status;

  return {
    correct,
    correctOptionIndex: question.correctOptionIndex,
    currentScore: player.score,
    totalQuestions: session.questionIds.length,
    status,
    scoringPlayerIndex,
    nextPlayerIndex: session.currentPlayerIndex,
  };
}

export function getCategoryCounts(): { total: number; byCategory: Record<Category, number> } {
  const byCategory = {} as Record<Category, number>;
  for (const q of QUESTIONS) {
    byCategory[q.category] = (byCategory[q.category] ?? 0) + 1;
  }
  return { total: QUESTIONS.length, byCategory };
}

export function getSession(sessionId: string): GameSessionResponse {
  const session = sessions.get(sessionId);
  if (!session) {
    throw new ApiError(404, "NOT_FOUND", `Game session not found with id: ${sessionId}`);
  }
  return {
    sessionId: session.id,
    players: session.players.map((p) => ({
      name: p.name,
      score: p.score,
      questionsAnswered: p.answeredQuestionIds.length,
    })),
    totalQuestions: session.questionIds.length,
    status: session.status,
  };
}
