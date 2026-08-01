"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { PublicQuestion } from "@/lib/types";

interface QuestionCardProps {
  question: PublicQuestion;
  selectedIndex: number | null;
  correctIndex: number | null; // revealed only after an answer is submitted
  onSelect: (index: number) => void;
  disabled: boolean;
}

export function QuestionCard({ question, selectedIndex, correctIndex, onSelect, disabled }: QuestionCardProps) {
  return (
    <motion.div
      key={question.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="w-full max-w-xl"
    >
      <div className="mb-4 flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-chalk-muted">
        <span className="rounded border border-chalk-muted/40 px-2 py-1">{question.category}</span>
        <span className="rounded border border-chalk-muted/40 px-2 py-1">{question.difficulty}</span>
      </div>

      <h2 className="font-display text-3xl leading-snug text-chalk sm:text-4xl">{question.text}</h2>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {question.options.map((option, index) => {
          const isSelected = selectedIndex === index;
          const isCorrectOption = correctIndex === index;
          const isRevealed = correctIndex !== null;

          return (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(index)}
              className={cn(
                "rounded-lg border-2 px-5 py-4 text-left font-sans text-base transition-colors duration-150",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold",
                !isRevealed &&
                  "border-board-card bg-board-raised text-chalk hover:border-gold/50 hover:bg-board-card disabled:opacity-60",
                isRevealed && isCorrectOption && "border-gold bg-gold/15 text-gold-soft",
                isRevealed && isSelected && !isCorrectOption && "border-rust bg-rust/15 text-rust-soft",
                isRevealed && !isSelected && !isCorrectOption && "border-board-card bg-board-raised text-chalk-muted/60",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
