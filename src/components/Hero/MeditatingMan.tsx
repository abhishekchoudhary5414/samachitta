export default function MeditatingMan({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 240 240"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="120" cy="120" r="102" strokeDasharray="4 6" />
      <circle cx="120" cy="64" r="18" />
      <path d="M90 105 C96 86 144 86 150 105 L164 148 C144 156 96 156 76 148 Z" />
      <path d="M90 105 C72 118 66 134 76 148" />
      <path d="M150 105 C168 118 174 134 164 148" />
      <path d="M62 164 C90 150 150 150 178 164 C162 180 78 180 62 164 Z" />
    </svg>
  );
}
