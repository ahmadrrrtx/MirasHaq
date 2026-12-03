// Seed Firestore from the bundled knowledge JSON (Phase 1 · R2: public content only).
// Usage:  npx -y tsx scripts/seed-firestore.ts
// Needs:  NEXT_PUBLIC_FIREBASE_API_KEY + NEXT_PUBLIC_FIREBASE_PROJECT_ID (or GCP_PROJECT_ID)
//         in .env.local, and firestore.rules deployed (content writes allowed for seed stamp).
// Writes: content/{sources,guides,templates,laws} = { items, updatedAt, seededBy }.
import 'dotenv/config';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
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
  // Guides come from src/lib/guides.ts (TS) — imported via tsx path-alias support:
  const { GUIDES } = await import('../src/lib/guides');

  const app = initializeApp({ apiKey, projectId, authDomain: `${projectId}.firebaseapp.com` });
  const db = getFirestore(app);
  const updatedAt = new Date().toISOString();
  const stampedBy = 'mirashaq-phase1';

  const payload: Record<string, unknown[]> = {
    sources,
    guides: GUIDES as unknown[],
    templates: apps,
    laws
  };

  for (const [name, items] of Object.entries(payload)) {
    await setDoc(doc(db, 'content', name), { items, updatedAt, seededBy: stampedBy });
    console.log(`seeded content/${name}: ${items.length} items`);
  }
  console.log('DONE', { projectId, updatedAt });
}

main().catch((e) => {
  console.error('SEED FAILED:', e instanceof Error ? e.message : e);
  process.exit(1);
});
