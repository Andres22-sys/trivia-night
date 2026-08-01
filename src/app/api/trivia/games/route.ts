import { NextRequest, NextResponse } from "next/server";
import { ApiError, startGame } from "@/lib/store";
import { CATEGORIES, type StartGameRequest } from "@/lib/types";

export async function POST(request: NextRequest) {
  let body: Partial<StartGameRequest>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "VALIDATION_FAILED", message: "Request body must be valid JSON" }, { status: 400 });
  }

  const playerName = body.playerName?.trim();
  if (!playerName) {
    return NextResponse.json({ error: "VALIDATION_FAILED", message: "playerName is required" }, { status: 400 });
  }

  const questionCount = body.questionCount ?? 5;
  if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 20) {
    return NextResponse.json(
      { error: "VALIDATION_FAILED", message: "questionCount must be an integer between 1 and 20" },
      { status: 400 },
    );
  }

  if (body.category && !CATEGORIES.includes(body.category)) {
    return NextResponse.json(
      { error: "VALIDATION_FAILED", message: `category must be one of: ${CATEGORIES.join(", ")}` },
      { status: 400 },
    );
  }

  const player2Name = body.player2Name?.trim() || undefined;
  if (player2Name && player2Name.toLowerCase() === playerName.toLowerCase()) {
    return NextResponse.json(
      { error: "VALIDATION_FAILED", message: "player2Name must be different from playerName" },
      { status: 400 },
    );
  }

  try {
    const result = startGame(playerName, questionCount, body.category, player2Name);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: err.status });
    }
    throw err;
  }
}
