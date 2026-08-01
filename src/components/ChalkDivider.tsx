export function ChalkDivider({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 300 12"
      className={className}
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M2 8 Q40 2 80 7 T160 6 T240 8 T298 5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
