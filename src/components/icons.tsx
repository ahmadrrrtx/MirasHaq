// MirasHaq designed inline SVG icons — replace ALL UI emojis (plan-agent-product §4).
// 16px grid, stroke 1.7, currentColor — no emoji, no icon fonts, no external assets.

import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;

const base = (p: P) => ({
  width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const, 'aria-hidden': true as const, ...p
});

/** Quick mode — single clean bolt */
export function IconBolt(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z" />
    </svg>
  );
}

/** Deep mode — lens with inner focus ring */
export function IconLens(p: P) {
  return (
    <svg {...base(p)}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <circle cx="10.5" cy="10.5" r="2.6" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

/** Research mode — open book with a source marker */
export function IconBook(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M12 6.5C10.5 5 8.2 4.4 5 4.7A1.7 1.7 0 0 0 3.3 6.4v11.4c0 .9.8 1.6 1.7 1.5 3-.3 5.3.3 7 1.8 1.7-1.5 4-2.1 7-1.8.9.1 1.7-.6 1.7-1.5V6.4c0-.9-.8-1.6-1.7-1.5-3.2-.3-5.5.3-7 1.8Z" />
      <path d="M12 6.5v14.4" />
      <path d="M7 9h2.5M7 12h2.5" />
    </svg>
  );
}

/** Paperclip — attach file */
export function IconClip(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M20.4 11.6 12 20a5 5 0 0 1-7.1-7.1l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8l-8.5 8.5a1.8 1.8 0 0 1-2.5-2.5l7.8-7.8" />
    </svg>
  );
}

/** New chat — refresh arc */
export function IconRefresh(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M20 11.5A8 8 0 1 0 18.4 16" />
      <path d="M20 4.5v6h-6" />
    </svg>
  );
}

/** Thinking spark */
export function IconSpark(p: P) {
  return (
    <svg {...base(p)} fill="currentColor" stroke="none">
      <path d="M12 2.5c.7 4.6 2.9 6.8 7.5 7.5-4.6.7-6.8 2.9-7.5 7.5-.7-4.6-2.9-6.8-7.5-7.5 4.6-.7 6.8-2.9 7.5-7.5Z" />
      <path d="M19 15.5c.3 1.9 1.2 2.8 3 3-1.8.3-2.7 1.2-3 3-.3-1.8-1.2-2.7-3-3 1.8-.2 2.7-1.1 3-3Z" opacity=".7" />
    </svg>
  );
}

/** Jump to latest */
export function IconDown(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M12 4v14" />
      <path d="m6 13 6 6 6-6" />
    </svg>
  );
}

/** Sidebar toggle (mobile) */
export function IconMenu(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
