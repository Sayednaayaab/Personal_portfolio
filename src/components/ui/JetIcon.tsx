/** Airliner seen from above, nose to the right (the same one that crosses the hero) */
export function JetIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="-54 -52 108 104" className={className} fill="currentColor" aria-hidden="true">
      <path d="M50 0C48-4 42-5 36-5L-34-4.5Q-46-3-50 0Q-46 3-34 4.5L36 5C42 5 48 4 50 0Z" />
      {[1, -1].map((s) => (
        <g key={s} transform={`scale(1 ${s})`}>
          <path d="M16 4L-13 47L-19 48L-9 14L-10 4ZM-34 3L-46 17L-51 17L-46 2Z" />
          <rect x="2" y="14.6" width="13" height="4.8" rx="2" />
        </g>
      ))}
    </svg>
  );
}
