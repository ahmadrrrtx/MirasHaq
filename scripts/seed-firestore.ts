// Seed Firestore from the bundled knowledge JSON (Phase 1 · R2: public content only).
// Usage:  npx -y tsx scripts/seed-firestore.ts
// Needs:  NEXT_PUBLIC_FIREBASE_API_KEY + NEXT_PUBLIC_FIREBASE_PROJECT_ID (or GCP_PROJECT_ID)
//         in .env.local, and firestore.rules deployed (content writes allowed for seed stamp).
// Writes: content/{sources,guides,templates,laws,draft_templates} = { items, updatedAt, seededBy }.
// Phase 6: guide documents now carry the full flagship schema (overview, legal basis, steps
// with office/token/timeline, checklist, STATUTORY vs OBSERVED costs, pitfalls, FAQ, related
// drafts, per-claim sourceIds, lastReviewed) and every source carries kind: legal | commentary
// | observed | dataset | engineering. Re-running this seed is what publishes reviewed content.
import { readFileSync, existsSync } from 'node:fs';
// Load .env.local (symlink to the secrets file) without adding a dotenv dependency:
for (const p of ['.env.local', '.env']) {
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function json<T>(rel: string): T {
  return JSON.parse(readFileSync(join(ROOT, rel), 'utf8')) as T;
}

async function main() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.GCP_PROJECT_ID;
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'mirashaq-web-key';
  if (!projectId) {
    console.error('NEXT_PUBLIC_FIREBASE_PROJECT_ID (or GCP_PROJECT_ID) missing — aborting.');
    process.exit(1);
  }

  const sources = json<{ sources: unknown[] }>('knowledge/sources.json').sources;
  const apps = json<{ kinds: unknown[] }>('knowledge/applications.json').kinds;
  const laws = json<{ entries: unknown[] }>('knowledge/laws-trilingual.json').entries;
  const draftTemplates = json<{ templates: unknown[] }>('knowledge/draft-templates.json').templates;
  // Guides come from src/lib/guides.ts (TS) — imported via tsx path-alias support:
  const { GUIDES } = await import('../src/lib/guides');

  const app = initializeApp({ apiKey, projectId, authDomain: `${projectId}.firebaseapp.com` });
  const db = getFirestore(app);
  const updatedAt = new Date().toISOString();
  // firestore.rules accepts only this exact seed stamp ('mirashaq-phase1'),
  // and the rule is deployed separately from this repo. Keep the constant in
  // sync with the rule — the meaningful provenance is the content itself
  // (every source carries kind + fetchedAt; guides carry lastReviewed).
  const stampedBy = 'mirashaq-phase1';

  const payload: Record<string, unknown[]> = {
    sources,
    guides: GUIDES as unknown[],
    templates: apps,
    laws,
    draft_templates: draftTemplates
  };

  // Firestore rejects `undefined` — strip it recursively (JSON-shaped data only):
  const clean = (v: unknown): unknown => {
    if (v === undefined) return null;
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        if (val !== undefined) out[k] = clean(val);
      }
      return out;
    }
    return v;
  };

  for (const [name, items] of Object.entries(payload)) {
    await setDoc(doc(db, 'content', name), clean({ items, updatedAt, seededBy: stampedBy }));
    console.log(`seeded content/${name}: ${items.length} items`);
  }
  console.log('DONE', { projectId, updatedAt });
}

main().catch((e) => {
  console.error('SEED FAILED:', e instanceof Error ? e.message : e);
  process.exit(1);
});
