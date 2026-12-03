// Phase-4 draft template loader — Firestore `content/draft_templates` first,
// bundled knowledge/draft-templates.json as the offline floor (R5).
// Read-time shape validation (R5); never throws — falls back on any failure.

import { fetchContentDoc } from '@/lib/server/firebase';
import { isDraftTemplate, type DraftTemplate } from '@/lib/drafts/schema';
import bundle from '../../../knowledge/draft-templates.json';

let cached: DraftTemplate[] | null = null;

export function bundledTemplates(): DraftTemplate[] {
  const t = (bundle as { templates: unknown[] }).templates;
  return t.filter(isDraftTemplate);
}

/**
 * Templates for rendering: Firestore (versioned, seed-updatable) with the
 * bundled JSON as fallback. Cached per server process.
 */
export async function loadDraftTemplates(): Promise<DraftTemplate[]> {
  if (cached) return cached;
  try {
    const doc = await fetchContentDoc('draft_templates');
    if (doc) {
      const items = doc.items.filter(isDraftTemplate);
      if (items.length > 0) {
        cached = items;
        return cached;
      }
    }
  } catch { /* fall through to bundle */ }
  cached = bundledTemplates();
  return cached;
}

/** Test seam — drop the cache so a test can re-resolve. */
export function resetTemplateCache(): void {
  cached = null;
}
