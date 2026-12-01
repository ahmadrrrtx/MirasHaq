// Shared SourceChip — domain · fetched date, links out. Used by report, guides, rights, sources.
import sourcesData from '@k/sources.json';

type Source = { id: string; publisher: string; title: string; url: string; fetchedAt: string };
const SOURCES = (sourcesData as { sources: Source[] }).sources;
const byId = new Map(SOURCES.map((s) => [s.id, s]));

export function SourceChip({ sourceId, title }: { sourceId: string; title?: string }) {
  const s = byId.get(sourceId);
  if (!s) return <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs text-amber-800">source pending</span>;
  let domain = s.url;
  try { domain = new URL(s.url).hostname.replace('www.', ''); } catch { /* keep raw */ }
  return (
    <a
      href={s.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-600 hover:border-teal-400 hover:text-teal-700"
      title={`${s.title} — fetched ${s.fetchedAt}`}
    >
      {domain} · {s.fetchedAt}{title ? '' : ' ↗'}
    </a>
  );
}

export { SOURCES as ALL_SOURCES };
export type { Source };
