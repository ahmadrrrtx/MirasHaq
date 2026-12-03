// GET /api/content/[collection] — public legal content: Firestore first, bundled JSON
// as the offline floor (R5). Collections: sources | guides | templates | laws | draft_templates.
// Read-time shape validation: a vandalized/invalid Firestore doc falls back to the bundle.
import { NextResponse } from 'next/server';
import { fetchContentDoc, CONTENT_COLLECTIONS, type ContentName } from '@/lib/server/firebase';
import sourcesPkg from '@k/sources.json';
import lawsPkg from '@k/laws-trilingual.json';
import appsPkg from '@k/applications.json';
import draftTemplatesPkg from '@k/draft-templates.json';
import { GUIDES } from '@/lib/guides';

export const dynamic = 'force-dynamic';

type Source = { id: string; publisher: string; title: string; url: string; fetchedAt: string };

function bundleItems(name: ContentName): unknown[] {
  switch (name) {
    case 'sources':
      return (sourcesPkg as { sources: Source[] }).sources;
    case 'guides':
      return GUIDES;
    case 'templates':
      return (appsPkg as { kinds: unknown[] }).kinds;
    case 'laws':
      return (lawsPkg as { entries: unknown[] }).entries;
    case 'draft_templates':
      return (draftTemplatesPkg as { templates: unknown[] }).templates;
  }
}

function shapeOk(name: ContentName, items: unknown[]): boolean {
  if (!Array.isArray(items) || items.length === 0) return false;
  if (name === 'sources') {
    return items.every((s) => {
      const x = s as Partial<Source>;
      return typeof x?.id === 'string' && typeof x?.publisher === 'string' &&
        typeof x?.url === 'string' && typeof x?.fetchedAt === 'string';
    });
  }
  return items.every((x) => x && typeof x === 'object');
}

export async function GET(_req: Request, ctx: { params: Promise<{ collection: string }> }) {
  const { collection } = await ctx.params;
  if (!CONTENT_COLLECTIONS.includes(collection as ContentName)) {
    return NextResponse.json(
      { ok: false, error: 'unknown_collection', allowed: CONTENT_COLLECTIONS },
      { status: 404 }
    );
  }
  const name = collection as ContentName;

  const remote = await fetchContentDoc(name);
  if (remote && shapeOk(name, remote.items)) {
    return NextResponse.json({
      ok: true, collection: name, source: 'firestore',
      updatedAt: remote.updatedAt, count: remote.items.length, items: remote.items
    });
  }

  const items = bundleItems(name);
  return NextResponse.json({
    ok: true, collection: name, source: 'bundle',
    updatedAt: null, count: items.length, items
  });
}
