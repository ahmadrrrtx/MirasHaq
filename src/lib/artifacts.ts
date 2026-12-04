// MirasHaq artifact store — local documents made by the agent / hisse-agent.
// No CNIC, no document uploads stored: artifacts are agent-GENERATED text only
// (drafts, action documents) in browser localStorage, capped. Privacy page §3.

export type Artifact = {
  id: string;
  title: string;
  kind: 'draft' | 'action-doc';
  body: string;
  ts: number;
  /** F1: artifacts belong to the case they were produced for. */
  caseId?: string;
  /** F1/F3: an artifact built from the demo case is always labelled DEMO. */
  demo?: boolean;
};

const KEY = 'mirashaq:artifacts';
const CAP = 30;

export function loadArtifacts(): Artifact[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as Artifact[];
    return Array.isArray(arr) ? arr.filter((a) => a && typeof a.body === 'string') : [];
  } catch { return []; }
}

export function saveArtifacts(list: Artifact[]): Artifact[] {
  const capped = list.slice(0, CAP);
  try { localStorage.setItem(KEY, JSON.stringify(capped)); } catch { /* quota */ }
  return capped;
}

export function addArtifact(list: Artifact[], a: Omit<Artifact, 'id' | 'ts'>): Artifact[] {
  const item: Artifact = { ...a, id: `a${Date.now().toString(36)}`, ts: Date.now() };
  // de-dupe by title (keep latest)
  const rest = list.filter((x) => x.title !== a.title);
  return saveArtifacts([item, ...rest]);
}

export function removeArtifact(list: Artifact[], id: string): Artifact[] {
  return saveArtifacts(list.filter((x) => x.id !== id));
}

/** Chat threads (history browsing only — a fresh open still starts a new chat). */
export type Thread = { id: string; title: string; msgs: unknown[]; ts: number };
const TKEY = 'mirashaq:threads';
const TCAP = 20;

export function loadThreads(): Thread[] {
  try {
    const raw = localStorage.getItem(TKEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as Thread[];
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

export function pushThread(list: Thread[], title: string, msgs: unknown[]): Thread[] {
  if (!title) return list;
  const rest = list.filter((t) => t.title !== title);
  const next = [{ id: `t${Date.now().toString(36)}`, title: title.slice(0, 60), msgs, ts: Date.now() }, ...rest].slice(0, TCAP);
  try { localStorage.setItem(TKEY, JSON.stringify(next)); } catch { /* quota */ }
  return next;
}
