export const Logo = ({ className = "h-8 w-8" }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect width="64" height="64" rx="16" fill="#0c0d12" stroke="rgba(255,255,255,0.12)" />
    <path d="M44 20c-3-3-7-4-12-4-7 0-12 4-12 9 0 11 24 6 24 17 0 5-5 9-12 9-5 0-9-1-12-4"
      fill="none" stroke="#D4FF3A" strokeWidth="5" strokeLinecap="round" />
    <circle cx="44" cy="20" r="4" fill="#5CE1FF" />
    <circle cx="20" cy="47" r="4" fill="#5CE1FF" />
  </svg>
);
