import { useId } from 'react';

/** The Vizor logo as a line drawing, so it stays sharp at any size. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="7" x2="0" y2="25">
        <stop stopColor="#1A9FDA" />
        <stop offset="1" stopColor="#66C55A" />
      </linearGradient>
      <rect width="32" height="32" rx="7" fill="#081A20" />
      <path d="M6 7.5 16 24.5 26 7.5 16 15.5ZM16 15.5V24.5" fill="none" stroke={`url(#${id})`} strokeWidth="1.5" strokeLinejoin="round" />
      <g fill={`url(#${id})`}>
        <circle cx="6" cy="7.5" r="2.5" />
        <circle cx="26" cy="7.5" r="2.5" />
        <circle cx="16" cy="15.5" r="2.5" />
        <circle cx="16" cy="24.5" r="2.5" />
      </g>
    </svg>
  );
}
