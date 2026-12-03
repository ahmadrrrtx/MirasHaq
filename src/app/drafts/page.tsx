// Phase-4 /drafts (brief §4) — server component: Firestore-first templates
// with the bundled JSON floor, handed to the client studio. No case data here
// (R2: case stays on device — the studio reads localStorage).

import { loadDraftTemplates } from '@/lib/server/draft-templates';
import { DraftsStudio } from '@/components/drafts-studio';

export const dynamic = 'force-dynamic';

export default async function DraftsPage() {
  const templates = await loadDraftTemplates();
  return <DraftsStudio templates={templates} />;
}
