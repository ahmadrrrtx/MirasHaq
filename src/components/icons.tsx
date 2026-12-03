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

/* ————— Phase-3 workspace icons (custom SVG only — no emoji) ————— */

/** Back to site — left arrow */
export function IconArrowLeft(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </svg>
  );
}

/** Device badge — padlock (case stays on device) */
export function IconLock(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
      <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
    </svg>
  );
}

/** Confirm / success check */
export function IconCheck(p: P) {
  return (
    <svg {...base(p)}>
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

/** Amber warning triangle (UNVERIFIED badge) */
export function IconWarn(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M12 3.5 22 20H2L12 3.5Z" />
      <path d="M12 10v4.5M12 17.2v.3" />
    </svg>
  );
}

/** Workspace panel toggle */
export function IconPanel(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M14 4v16" />
    </svg>
  );
}

/** Case tab — folder with fold */
export function IconCase(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
    </svg>
  );
}

/** Family tab — two-generation tree */
export function IconTree(p: P) {
  return (
    <svg {...base(p)}>
      <circle cx="12" cy="5" r="2.2" />
      <circle cx="5.5" cy="19" r="2.2" />
      <circle cx="18.5" cy="19" r="2.2" />
      <path d="M12 7.2v4.3M5.5 16.8v-3.1h13v3.1M12 11.5v2.2" />
    </svg>
  );
}

/** Shares tab — split bars */
export function IconShares(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M4 6h11M4 12h7M4 18h14" />
      <circle cx="18.5" cy="6" r="1.6" />
      <circle cx="14.5" cy="12" r="1.6" />
    </svg>
  );
}

/** Route tab — signpost arrows */
export function IconRoute(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M12 3v18M12 7h6l2-2.5M12 14H6l-2 2.5" />
    </svg>
  );
}

/** Drafts tab — document with fold */
export function IconDraft(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M6 3.5h8L18.5 8v12.5H6V3.5Z" />
      <path d="M14 3.5V8h4.5M9 12.5h6M9 16h6" />
    </svg>
  );
}

/** Sources tab — bookmark */
export function IconBookmark(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M6.5 3.5h11v17l-5.5-4-5.5 4v-17Z" />
    </svg>
  );
}

/** Engine compute — sigma in a chip */
export function IconEngine(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="M15.5 8.5H9.8l4.4 7H9" />
    </svg>
  );
}

/** Law check — scales */
export function IconScale(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M12 4v16M7 20h10M4 8l3-3 3 3M4 8c0 2.5 1.4 4 3 4s3-1.5 3-4M14 8l3-3 3 3M14 8c0 2.5 1.4 4 3 4s3-1.5 3-4" />
    </svg>
  );
}

/** Step done tick in circle */
export function IconDot(p: P) {
  return (
    <svg {...base(p)}>
      <circle cx="12" cy="12" r="7" />
    </svg>
  );
}

export function IconClose(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
