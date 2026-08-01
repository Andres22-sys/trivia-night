export type Category = "SCIENCE" | "HISTORY" | "GEOGRAPHY" | "MOVIES" | "SPORTS" | "MUSIC";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type GameStatus = "IN_PROGRESS" | "AWAITING_HANDOFF" | "COMPLETED";

export interface Question {
  id: number;
  text: string;
  category: Category;
  difficulty: Difficulty;
  options: string[];
  correctOptionIndex: number;
}

/** What actually gets sent to the client -- correctOptionIndex is deliberately absent. */
export type PublicQuestion = Omit<Question, "correctOptionIndex">;

export interface PlayerAnswers {
  name: string;
  score: number;
  answeredQuestionIds: number[];
}

export interface GameSession {
  id: string;
  questionIds: number[];
  players: PlayerAnswers[];
  /** Index into `players` of whoever is answering right now. */
  currentPlayerIndex: number;
  status: GameStatus;
  createdAt: string;
  completedAt?: string;
}

export interface StartGameRequest {
  playerName: string;
  /** Presence of this field (non-empty) turns the game into a 2-player match. */
  player2Name?: string;
  questionCount: number;
  category?: Category;
}

export interface StartGameResponse {
  sessionId: string;
  questions: PublicQuestion[];
  /** Player names in turn order -- length 1 for solo, 2 for a match. */
  players: string[];
}

export interface SubmitAnswerRequest {
  questionId: number;
  selectedOptionIndex: number;
}

export interface SubmitAnswerResponse {
  correct: boolean;
  correctOptionIndex: number;
  /** Updated score of the player who just answered. */
  currentScore: number;
  totalQuestions: number;
  status: GameStatus;
  /** Index of the player who just answered. */
  scoringPlayerIndex: number;
  /** Index of the player who answers next. Equals scoringPlayerIndex unless a handoff just happened. */
  nextPlayerIndex: number;
}

export interface GameSessionResponse {
  sessionId: string;
  players: { name: string; score: number; questionsAnswered: number }[];
  totalQuestions: number;
  status: GameStatus;
}

export interface ApiErrorBody {
  error: string;
  message: string;
}

export const CATEGORIES: Category[] = ["SCIENCE", "HISTORY", "GEOGRAPHY", "MOVIES", "SPORTS", "MUSIC"];
