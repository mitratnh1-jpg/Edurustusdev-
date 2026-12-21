import type { GameGenre } from '../types';

export function GenreArt({ genre, className = 'w-16 h-12' }: { genre: GameGenre | 'petualangan'; className?: string }) {
  const common = { viewBox: '0 0 64 48', className, 'aria-hidden': true as const, focusable: 'false' as const };
  if (genre === 'petualangan') {
    return (
      <svg {...common}>
        <rect width="64" height="48" rx="10" fill="#7fd3f0" />
        <path d="M0 40 q16 -6 32 0 t32 0 v8 h-64z" fill="#38b2d6" />
        <ellipse cx="12" cy="34" rx="9" ry="5" fill="#f6dfa8" />
        <ellipse cx="12" cy="32.5" rx="6" ry="3" fill="#58c06a" />
        <ellipse cx="33" cy="22" rx="9" ry="5" fill="#f6dfa8" />
        <ellipse cx="33" cy="20.5" rx="6" ry="3" fill="#a78bfa" />
        <ellipse cx="53" cy="31" rx="8" ry="4.5" fill="#f6dfa8" />
        <ellipse cx="53" cy="29.5" rx="5.5" ry="2.7" fill="#fb923c" />
        <path d="M14 31 q8 -12 17 -10 M36 21 q10 1 15 7" stroke="#fff" strokeWidth="1.6" strokeDasharray="2.5 2.5" fill="none" strokeLinecap="round" />
        <rect x="52.6" y="17" width="1.3" height="12" fill="#1b216a" />
        <path d="M53.9 17 h7 l-2 2.5 l2 2.5 h-7z" fill="#e5484d" />
        <circle cx="12" cy="31" r="2.2" fill="#facc15" stroke="#1b216a" strokeWidth=".8" />
        <path d="M33 8 l1.4 2.9 l3.2 .4 l-2.3 2.2 l.6 3.1 l-2.9 -1.5 l-2.9 1.5 l.6 -3.1 l-2.3 -2.2 l3.2 -.4z" fill="#fde047" />
      </svg>
    );
  }
  if (genre === 'quiz-racing') {
    return (
      <svg {...common}>
        <rect width="64" height="48" rx="10" fill="#22a653" />
        <rect x="18" y="0" width="28" height="48" fill="#3b4a5f" />
        <rect x="31" y="4" width="2" height="8" fill="#fff" opacity=".8" />
        <rect x="31" y="18" width="2" height="8" fill="#fff" opacity=".8" />
        <rect x="31" y="32" width="2" height="8" fill="#fff" opacity=".8" />
        <path d="M24 14 l4 -9 l4 9z" fill="#fb923c" />
        <rect x="34" y="26" width="9" height="15" rx="3" fill="#0284c7" />
        <rect x="37.5" y="26" width="2" height="15" fill="#facc15" />
        <path d="M36 42 q2.5 5 5 0z" fill="#fde047" />
      </svg>
    );
  }
  if (genre === 'sort-match') {
    return (
      <svg {...common}>
        <rect width="64" height="48" rx="10" fill="#e0f2fe" />
        <rect x="6" y="30" width="22" height="13" rx="3" fill="#0369a1" />
        <rect x="36" y="30" width="22" height="13" rx="3" fill="#047857" />
        <rect x="9" y="6" width="16" height="11" rx="2" fill="#fff" stroke="#0369a1" strokeWidth="1.5" />
        <rect x="39" y="10" width="16" height="11" rx="2" fill="#fff" stroke="#047857" strokeWidth="1.5" transform="rotate(8 47 15)" />
        <path d="M17 19 v8" stroke="#0369a1" strokeWidth="2" strokeLinecap="round" />
        <path d="M14 24 l3 3 l3 -3" stroke="#0369a1" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (genre === 'mystery-escape') {
    return (
      <svg {...common}>
        <rect width="64" height="48" rx="10" fill="#25365a" />
        <rect x="0" y="34" width="64" height="14" fill="#4b5a70" />
        <path d="M44 34 v-20 a7 7 0 0 1 14 0 v20z" fill="#10b981" />
        <circle cx="54" cy="25" r="1.6" fill="#fbbf24" />
        <rect x="14" y="20" width="12" height="13" rx="3" fill="#fff" stroke="#38bdf8" strokeWidth="1.5" />
        <text x="20" y="30" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0369a1">?</text>
        <circle cx="12" cy="9" r="4" fill="#fde68a" opacity=".9" />
      </svg>
    );
  }
  if (genre === 'kart-racing') {
    return (
      <svg {...common}>
        <rect width="64" height="48" rx="10" fill="#7bd88f" />
        <path d="M-4 30 L32 10 L68 30 L32 50z" fill="#4b5563" />
        <path d="M6 30 L32 15.5 L58 30 L32 44.5z" fill="#6b7280" />
        <path d="M14 30 L32 20 L50 30" stroke="#fff" strokeWidth="1.4" strokeDasharray="3 3" fill="none" />
        <path d="M24 33 l10 -5.5 l8 4.5 l-10 5.5z" fill="#0ea5e9" />
        <path d="M28 32 l6 -3.3 l4 2.3 l-6 3.3z" fill="#e0f2fe" />
        <circle cx="26" cy="35" r="2" fill="#111827" />
        <circle cx="40" cy="33.5" r="2" fill="#111827" />
        <path d="M50 8 v10 M50 8 h7 v4 h-7" stroke="#fff" strokeWidth="1.2" fill="#e5484d" />
      </svg>
    );
  }
  if (genre === 'mystery-island-3d') {
    return (
      <svg {...common}>
        <rect width="64" height="48" rx="10" fill="#9edbf5" />
        <rect x="0" y="32" width="64" height="16" fill="#25b6d4" />
        <ellipse cx="32" cy="33" rx="22" ry="7" fill="#f6dfa8" />
        <ellipse cx="32" cy="31" rx="15" ry="5" fill="#58c06a" />
        <rect x="40" y="12" width="5" height="18" fill="#fbfdff" />
        <rect x="40" y="18" width="5" height="4" fill="#e5484d" />
        <path d="M39 12 h7 l-3.5 -5z" fill="#e5484d" />
        <path d="M22 30 q2 -10 6 -13" stroke="#a9713f" strokeWidth="2" fill="none" />
        <path d="M28 17 q-6 -2 -9 2 M28 17 q5 -3 8 0" stroke="#2fae5e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect width="64" height="48" rx="10" fill="#bfe8f8" />
      <rect x="0" y="36" width="64" height="12" fill="#58c06a" />
      <rect x="30" y="24" width="20" height="5" rx="2" fill="#a9713f" />
      <circle cx="14" cy="30" r="5" fill="#fdba8c" />
      <rect x="10" y="34" width="8" height="2" fill="#c2410c" />
      <path d="M40 10 l2 4 l4.5 .6 l-3.3 3.1 l.8 4.4 l-4 -2.1 l-4 2.1 l.8 -4.4 l-3.3 -3.1 l4.5 -.6z" fill="#fde047" />
    </svg>
  );
}
