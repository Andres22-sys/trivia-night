"use client";

import { motion, AnimatePresence } from "framer-motion";

export function AnswerFlash({ state }: { state: "correct" | "incorrect" | null }) {
  return (
    <AnimatePresence>
      {state && (
        <motion.div
          key={state}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.16 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className={`pointer-events-none fixed inset-0 z-40 ${state === "correct" ? "bg-gold" : "bg-rust"}`}
          aria-hidden="true"
        />
      )}
    </AnimatePresence>
  );
}
