"use client";

import { cn } from "@/lib/utils";

interface ChalkChipProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

export function ChalkChip({ label, selected, onClick }: ChalkChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "rounded-md border-2 border-dashed px-4 py-2 font-mono text-sm tracking-wide transition-colors duration-150",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold",
        selected
          ? "border-gold bg-gold/10 text-gold-soft"
          : "border-chalk-muted/40 text-chalk-muted hover:border-chalk-muted/70 hover:text-chalk",
      )}
    >
      {label}
    </button>
  );
}
