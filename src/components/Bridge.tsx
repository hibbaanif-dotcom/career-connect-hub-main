export function Bridge({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 17c4-6 14-6 18 0" />
      <path d="M5 17v3" />
      <path d="M19 17v3" />
      <path d="M9 12V8" />
      <path d="M15 12V8" />
      <path d="M3 8h18" />
    </svg>
  );
}
