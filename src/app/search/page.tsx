'use client';
// Site search (NITB common element) — client-side over guides + sources (no runtime scraping).
import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Shell, NoticeBar } from '@/components/shell';
import { GUIDES } from '@/lib/guides';
import { ALL_SOURCES } from '@/components/source-chip';
import { useLang } from '@/components/lang';

type Hit = { kind: 'Guide' | 'Source'; title: string; sub: string; href?: string; url?: string };

function SearchResults() {
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  const params = useSearchParams();
  const q0 = params.get('q') ?? '';
  const [q, setQ] = useState(q0);
  const query = q.trim().toLowerCase();

  const hits: Hit[] = useMemo(() => {
    if (query.length < 2) return [];
    const g: Hit[] = GUIDES
      .filter((x) => `${x.title} ${x.intro} ${x.titleUrdu}`.toLowerCase().includes(query))
      .map((x) => ({ kind: 'Guide', title: x.title, sub: x.intro, href: `/guides/${x.slug}` }));
    const s: Hit[] = ALL_SOURCES
      .filter((x) => `${x.title} ${x.publisher}`.toLowerCase().includes(query))
      .map((x) => ({ kind: 'Source', title: x.title, sub: `${x.publisher} · fetched ${x.fetchedAt}`, url: x.url }));
    return [...g, ...s];
  }, [query]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className={`text-2xl font-semibold ${ur ? 'nastaliq' : ''}`}>{t.search.title}</h1>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4">
        <label htmlFor="q" className="sr-only">{t.search.label}</label>
        <input
          id="q" value={q} onChange={(e) => setQ(e.target.value)} autoFocus
          placeholder={t.search.ph}
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm"
        />
      </form>

      {query.length < 2 && (
        <p className="mt-4 text-sm text-gray-500">{t.search.hint}</p>
      )}

      {query.length >= 2 && hits.length === 0 && (
        <p className="mt-4 text-sm text-gray-500">{t.search.noHits}</p>
      )}

      <ul className="mt-5 space-y-3">
        {hits.map((h) => (
          <li key={`${h.kind}-${h.title}`} className="rounded-xl border border-gray-200 bg-white p-4">
            <span className="me-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-600">{h.kind === 'Guide' ? t.search.kindGuide : t.search.kindSource}</span>
            {h.href ? (
              <Link href={h.href} className="font-medium text-[#0f766e] hover:underline">{h.title}</Link>
            ) : (
              <a href={h.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[#0f766e] hover:underline">{h.title} ↗</a>
            )}
            <p className="mt-1 text-sm text-gray-600">{h.sub}</p>
          </li>
        ))}
      </ul>

      {query.length >= 2 && hits.length > 0 && (
        <p className="mt-4 text-xs text-gray-500">{hits.length} {t.search.results}</p>
      )}

      <div className="mt-6">
        <NoticeBar tone="gray">{t.search.notice}</NoticeBar>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Search', labelUr: 'تلاش' }]}>
      <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-8 text-sm text-gray-500">…</div>}>
        <SearchResults />
      </Suspense>
    </Shell>
  );
}
