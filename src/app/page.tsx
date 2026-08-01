"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChalkDivider } from "@/components/ChalkDivider";
import { ChalkChip } from "@/components/ChalkChip";
import { QuestionCard } from "@/components/QuestionCard";
import { AnswerFlash } from "@/components/AnswerFlash";
import { TallyScore } from "@/components/TallyScore";
import { CATEGORIES, type Category, type PublicQuestion, type GameStatus } from "@/lib/types";

type Screen = "setup" | "playing" | "handoff" | "results";

const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20];

export default function TriviaPage() {
  const [screen, setScreen] = useState<Screen>("setup");

  // Setup form state
  const [playerName, setPlayerName] = useState("");
  const [twoPlayer, setTwoPlayer] = useState(false);
  const [player2Name, setPlayer2Name] = useState("");
  const [category, setCategory] = useState<Category | undefined>(undefined);
  const [questionCount, setQuestionCount] = useState(5);
  const [startError, setStartError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [categoryCounts, setCategoryCounts] = useState<{ total: number; byCategory: Record<Category, number> } | null>(null);

  useEffect(() => {
    fetch("/api/trivia/categories")
      .then((res) => res.json())
      .then(setCategoryCounts)
      .catch(() => setCategoryCounts(null));
  }, []);

  const availableCount = categoryCounts
    ? category
      ? (categoryCounts.byCategory[category] ?? 0)
      : categoryCounts.total
    : undefined;

  const roundOptions = useMemo(() => {
    if (availableCount === undefined) return QUESTION_COUNT_OPTIONS;
    const options = QUESTION_COUNT_OPTIONS.filter((n) => n <= availableCount);
    return options.length > 0 ? options : [availableCount];
  }, [availableCount]);

  useEffect(() => {
    if (!roundOptions.includes(questionCount)) {
      setQuestionCount(roundOptions[roundOptions.length - 1] ?? QUESTION_COUNT_OPTIONS[0]!);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundOptions]);

  // Game state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [players, setPlayers] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [correctIndex, setCorrectIndex] = useState<number | null>(null);
  const [flash, setFlash] = useState<"correct" | "incorrect" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentQuestion = questions[currentIndex];
  const isMatch = players.length > 1;

  const resultHeadline = useMemo(() => {
    if (!isMatch) return "";
    const [s0, s1] = scores;
    if (s0 === s1) return "It's a tie!";
    const winnerIndex = (s0 ?? 0) > (s1 ?? 0) ? 0 : 1;
    return `${players[winnerIndex]} wins!`;
  }, [isMatch, players, scores]);

  async function handleStartGame() {
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setStartError("Enter a name to take the stage.");
      return;
    }

    const trimmedName2 = player2Name.trim();
    if (twoPlayer && !trimmedName2) {
      setStartError("Enter a name for Player 2.");
      return;
    }
    if (twoPlayer && trimmedName2.toLowerCase() === trimmedName.toLowerCase()) {
      setStartError("Player 2 needs a different name.");
      return;
    }

    setStartError(null);
    setIsStarting(true);
    try {
      const res = await fetch("/api/trivia/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: trimmedName,
          player2Name: twoPlayer ? trimmedName2 : undefined,
          questionCount,
          category,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message ?? "Couldn't start the game. Try again.");
      }

      setSessionId(data.sessionId);
      setQuestions(data.questions);
      setPlayers(data.players);
      setScores(new Array(data.players.length).fill(0));
      setActivePlayerIndex(0);
      setCurrentIndex(0);
      setSelectedIndex(null);
      setCorrectIndex(null);
      setScreen("playing");
    } catch (err) {
      setStartError(err instanceof Error ? err.message : "Couldn't start the game. Try again.");
    } finally {
      setIsStarting(false);
    }
  }

  async function handleAnswer(index: number) {
    if (!sessionId || !currentQuestion || isSubmitting || selectedIndex !== null) return;

    setSelectedIndex(index);
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/trivia/games/${sessionId}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: currentQuestion.id, selectedOptionIndex: index }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message ?? "Couldn't submit that answer.");
      }

      setCorrectIndex(data.correctOptionIndex);
      setScores((prev) => {
        const copy = [...prev];
        copy[data.scoringPlayerIndex] = data.currentScore;
        return copy;
      });
      setFlash(data.correct ? "correct" : "incorrect");

      const status: GameStatus = data.status;

      setTimeout(() => {
        setFlash(null);
        if (status === "COMPLETED") {
          setScreen("results");
        } else if (status === "AWAITING_HANDOFF") {
          setActivePlayerIndex(data.nextPlayerIndex);
          setCurrentIndex(0);
          setSelectedIndex(null);
          setCorrectIndex(null);
          setScreen("handoff");
        } else {
          setCurrentIndex((i) => i + 1);
          setSelectedIndex(null);
          setCorrectIndex(null);
        }
      }, 900);
    } catch (err) {
      // If the request itself failed, let the player try that question again.
      setSelectedIndex(null);
      setStartError(err instanceof Error ? err.message : "Something went wrong. Try that answer again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handlePlayAgain() {
    setScreen("setup");
    setSessionId(null);
    setQuestions([]);
    setPlayers([]);
    setScores([]);
    setActivePlayerIndex(0);
    setCurrentIndex(0);
    setSelectedIndex(null);
    setCorrectIndex(null);
    setFlash(null);
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <AnswerFlash state={flash} />

      <AnimatePresence mode="wait">
        {screen === "setup" && (
          <motion.section
            key="setup"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-md text-center"
          >
            <h1 className="font-display text-5xl text-chalk sm:text-6xl">Trivia Night</h1>
            <ChalkDivider className="mx-auto mt-3 h-3 w-48 text-gold" />
            <p className="mt-4 font-sans text-chalk-muted">Pull up a stool. Six categories, your pace.</p>

            <div className="mt-10 text-left">
              <p className="mb-2 font-mono text-xs uppercase tracking-widest text-chalk-muted">Players</p>
              <div className="flex flex-wrap gap-2">
                <ChalkChip label="Solo" selected={!twoPlayer} onClick={() => setTwoPlayer(false)} />
                <ChalkChip label="2 Players" selected={twoPlayer} onClick={() => setTwoPlayer(true)} />
              </div>
            </div>

            <div className="mt-6 text-left">
              <label htmlFor="playerName" className="mb-2 block font-mono text-xs uppercase tracking-widest text-chalk-muted">
                {twoPlayer ? "Player 1 name" : "Your name"}
              </label>
              <input
                id="playerName"
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="e.g. Andres"
                className="w-full rounded-md border-2 border-chalk-muted/40 bg-board-raised px-4 py-3 font-sans text-chalk placeholder:text-chalk-muted/50 focus:border-gold focus:outline-none"
              />
            </div>

            {twoPlayer && (
              <div className="mt-4 text-left">
                <label htmlFor="player2Name" className="mb-2 block font-mono text-xs uppercase tracking-widest text-chalk-muted">
                  Player 2 name
                </label>
                <input
                  id="player2Name"
                  type="text"
                  value={player2Name}
                  onChange={(e) => setPlayer2Name(e.target.value)}
                  placeholder="e.g. Sam"
                  className="w-full rounded-md border-2 border-chalk-muted/40 bg-board-raised px-4 py-3 font-sans text-chalk placeholder:text-chalk-muted/50 focus:border-gold focus:outline-none"
                />
              </div>
            )}

            <div className="mt-6 text-left">
              <p className="mb-2 font-mono text-xs uppercase tracking-widest text-chalk-muted">Category</p>
              <div className="flex flex-wrap gap-2">
                <ChalkChip label="ALL" selected={category === undefined} onClick={() => setCategory(undefined)} />
                {CATEGORIES.map((c) => (
                  <ChalkChip key={c} label={c} selected={category === c} onClick={() => setCategory(c)} />
                ))}
              </div>
            </div>

            <div className="mt-6 text-left">
              <p className="mb-2 font-mono text-xs uppercase tracking-widest text-chalk-muted">Rounds</p>
              <div className="flex flex-wrap gap-2">
                {roundOptions.map((n) => (
                  <ChalkChip key={n} label={String(n)} selected={questionCount === n} onClick={() => setQuestionCount(n)} />
                ))}
              </div>
              {availableCount !== undefined && availableCount < QUESTION_COUNT_OPTIONS[0]! && (
                <p className="mt-2 font-mono text-xs text-chalk-muted">
                  Only {availableCount} question{availableCount === 1 ? "" : "s"} available in this category.
                </p>
              )}
            </div>

            {startError && <p className="mt-4 text-sm text-rust-soft">{startError}</p>}

            <button
              type="button"
              onClick={handleStartGame}
              disabled={isStarting}
              className="mt-10 w-full rounded-md bg-gold px-6 py-3 font-display text-xl tracking-wide text-board transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
            >
              {isStarting ? "Setting the board…" : "Start the quiz →"}
            </button>
          </motion.section>
        )}

        {screen === "playing" && currentQuestion && (
          <motion.section
            key="playing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="flex w-full max-w-xl flex-col items-center"
          >
            <div className="mb-8 flex w-full items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-sm text-chalk-muted">
                  Round {currentIndex + 1} of {questions.length}
                </span>
                {isMatch && (
                  <span className="font-display text-lg text-gold-soft">{players[activePlayerIndex]}&rsquo;s turn</span>
                )}
              </div>
              <TallyScore score={scores[activePlayerIndex] ?? 0} />
            </div>

            <AnimatePresence mode="wait">
              <QuestionCard
                key={currentQuestion.id}
                question={currentQuestion}
                selectedIndex={selectedIndex}
                correctIndex={correctIndex}
                onSelect={handleAnswer}
                disabled={selectedIndex !== null || isSubmitting}
              />
            </AnimatePresence>
          </motion.section>
        )}

        {screen === "handoff" && (
          <motion.section
            key="handoff"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-md text-center"
          >
            <p className="font-mono text-xs uppercase tracking-widest text-chalk-muted">Pass the device</p>
            <h1 className="mt-2 font-display text-4xl text-chalk sm:text-5xl">
              {players[0]} scored {scores[0] ?? 0} / {questions.length}
            </h1>
            <p className="mt-4 font-sans text-chalk-muted">
              {players[activePlayerIndex]}, same questions, your turn.
            </p>

            <button
              type="button"
              onClick={() => setScreen("playing")}
              className="mt-10 w-full rounded-md bg-gold px-6 py-3 font-display text-xl tracking-wide text-board transition-opacity duration-150 hover:opacity-90"
            >
              Start {players[activePlayerIndex]}&rsquo;s round →
            </button>
          </motion.section>
        )}

        {screen === "results" && (
          <motion.section
            key="results"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-md text-center"
          >
            <p className="font-mono text-xs uppercase tracking-widest text-chalk-muted">Quiz complete</p>

            {isMatch ? (
              <>
                <h1 className="mt-2 font-display text-4xl text-chalk sm:text-5xl">{resultHeadline}</h1>
                <div className="mt-8 flex flex-col gap-8">
                  {players.map((name, i) => (
                    <div key={name} className="flex flex-col items-center gap-2">
                      <p className="font-mono text-sm text-chalk-muted">
                        {name}: {scores[i] ?? 0} / {questions.length}
                      </p>
                      <TallyScore score={scores[i] ?? 0} size="lg" />
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <h1 className="mt-2 font-display text-4xl text-chalk sm:text-5xl">
                  {playerName.trim()} scored {scores[0] ?? 0} / {questions.length}
                </h1>
                <div className="mt-8 flex justify-center">
                  <TallyScore score={scores[0] ?? 0} size="lg" />
                </div>
              </>
            )}

            <button
              type="button"
              onClick={handlePlayAgain}
              className="mt-12 w-full rounded-md border-2 border-dashed border-gold px-6 py-3 font-display text-xl tracking-wide text-gold-soft transition-colors duration-150 hover:bg-gold/10"
            >
              Play again
            </button>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
