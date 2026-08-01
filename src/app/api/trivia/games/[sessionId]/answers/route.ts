import { NextRequest, NextResponse } from "next/server";
import { ApiError, submitAnswer } from "@/lib/store";
import type { SubmitAnswerRequest } from "@/lib/types";

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;

  let body: Partial<SubmitAnswerRequest>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "VALIDATION_FAILED", message: "Request body must be valid JSON" }, { status: 400 });
  }

  if (typeof body.questionId !== "number") {
    return NextResponse.json({ error: "VALIDATION_FAILED", message: "questionId is required" }, { status: 400 });
  }
  if (typeof body.selectedOptionIndex !== "number" || body.selectedOptionIndex < 0) {
    return NextResponse.json(
      { error: "VALIDATION_FAILED", message: "selectedOptionIndex must be 0 or greater" },
      { status: 400 },
    );
  }

  try {
    const result = submitAnswer(sessionId, body.questionId, body.selectedOptionIndex);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: err.status });
    }
    throw err;
  }
}
