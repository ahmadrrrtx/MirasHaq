// Server-side Firestore reader — public legal content ONLY (R2: no case data, ever).
// Uses the firebase web SDK with publishable config (NEXT_PUBLIC_FIREBASE_*). The API
// key is a publishable identifier, not a secret; security lives in firestore.rules
// (content: world-readable, everything else: denied) + read-time shape validation.
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, doc, getDoc, type Firestore } from 'firebase/firestore';

export type ContentName = 'sources' | 'guides' | 'templates' | 'laws' | 'draft_templates';
export const CONTENT_COLLECTIONS: ContentName[] = ['sources', 'guides', 'templates', 'laws', 'draft_templates'];

type Cfg = { apiKey: string; projectId: string; appId?: string; authDomain?: string };

function config(): Cfg | null {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.GCP_PROJECT_ID;
  if (!projectId) return null;
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'mirashaq-web-key';
  return {
    apiKey,
    projectId,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`
  };
}

let cached: FirebaseApp | null = null;
function fbApp(): FirebaseApp | null {
  const cfg = config();
  if (!cfg) return null;
  if (cached) return cached;
  cached = getApps().length
    ? getApp()
    : initializeApp({
        apiKey: cfg.apiKey,
        projectId: cfg.projectId,
        appId: cfg.appId,
        authDomain: cfg.authDomain
      });
  return cached;
}

export type ContentDoc = { items: unknown[]; updatedAt: string };

/** Firestore SDK can retry for minutes against a missing/blocked DB — cap waits hard (R5). */
async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  try {
    const out = await Promise.race([p, timeout]);
    return out;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Fetch `content/{name}` from Firestore. Returns null when unconfigured, missing,
 * or shape-invalid — callers MUST fall back to the bundled JSON (R5 offline floor).
 */
export async function fetchContentDoc(name: ContentName): Promise<ContentDoc | null> {
  try {
    const app = fbApp();
    if (!app) return null;
    const db: Firestore = getFirestore(app);
    const snap = await withTimeout(getDoc(doc(db, 'content', name)), 4000);
    if (!snap || !snap.exists()) return null;
    const data = snap.data() as { items?: unknown[]; updatedAt?: unknown };
    if (!Array.isArray(data.items) || data.items.length === 0) return null;
    return { items: data.items, updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '' };
  } catch {
    return null; // network/rules/perm failure → bundle fallback, never 500
  }
}

/** Firestore write handle for the seed script (client SDK, rules-gated `seededBy`). */
export function writeHandle(): { db: Firestore; app: FirebaseApp } | null {
  const app = fbApp();
  if (!app) return null;
  return { app, db: getFirestore(app) };
}
