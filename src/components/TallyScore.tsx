"use client";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

function Stroke({ index }: { index: number }) {
  const reduce = useReducedMotion();
  const tilt = (index - 1.5) * 4;
  return (
    <motion.span
      initial={reduce ? false : { scaleY: 0, opacity: 0 }}
      animate={{ scaleY: 1, opacity: 1 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      style={{ rotate: `${tilt}deg` }}
      className="h-7 w-0.75 origin-bottom rounded-full bg-chalk/90"
    />
  );
}

function Strike() {
  const reduce = useReducedMotion();
  return (
    <motion.span
      initial={reduce ? false : { scaleX: 0, opacity: 0 }}
      animate={{ scaleX: 1, opacity: 1 }}
      transition={{ duration: 0.2, ease: "easeOut", delay: 0.1 }}
      className="absolute -left-0.75 bottom-0 h-0.75 w-10 origin-left rotate-[-44deg] rounded-full bg-gold"
    />
  );
}

function TallyGroup({ strokes }: { strokes: number }) {
  return (
    <span className="relative mr-3 inline-flex h-8 items-end gap-0.75">
      {Array.from({ length: Math.min(strokes, 4) }).map((_, i) => (
        <Stroke key={i} index={i} />
      ))}
      <AnimatePresence>{strokes === 5 && <Strike key="strike" />}</AnimatePresence>
    </span>
  );
}

export function TallyScore({ score, size = "md" }: { score: number; size?: "md" | "lg" }) {
  const fullGroups = Math.floor(score / 5);
  const remainder = score % 5;
  const groups = [...Array(fullGroups).fill(5), ...(remainder > 0 ? [remainder] : [])];
  if (groups.length === 0) groups.push(0);

  return (
    <div
      className={cnScale(size)}
      role="img"
      aria-label={`Score: ${score} tally mark${score === 1 ? "" : "s"}`}
    >
      {groups.map((g, i) => (
        <TallyGroup key={i} strokes={g} />
      ))}
    </div>
  );
}

function cnScale(size: "md" | "lg") {
  return size === "lg" ? "flex flex-wrap items-end scale-150 origin-left" : "flex flex-wrap items-end";
}
