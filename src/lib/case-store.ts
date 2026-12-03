// Phase-4 case store — the case travels from /agent to /drafts through
// localStorage (privacy: facts stay on device, same rule as artifacts).
// No CNICs, no uploads: CaseFacts + HeirGraph only.

import type { CaseFacts } from '@/lib/case-facts';
import type { HeirGraph } from '@/engine/types';

const KEY = 'mirashaq:case';

export type StoredCase = {
  facts: CaseFacts;
  graph: HeirGraph | null;
  ts: number;
};

export function saveCase(facts: CaseFacts, graph: HeirGraph | null): void {
  try {
    const payload: StoredCase = { facts, graph, ts: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(payload));
  } catch { /* quota */ }
}

export function loadCase(): StoredCase | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as StoredCase;
    if (!v || typeof v !== 'object' || !v.facts || typeof v.facts !== 'object') return null;
    return v;
  } catch { return null; }
}

export function clearCase(): void {
  try { localStorage.removeItem(KEY); } catch { /* noop */ }
}
