'use client';
// Site search (NITB common element) — client-side over guides + sources (no runtime scraping).
import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Shell, NoticeBar } from '@/components/shell';
import { GUIDES } from '@/lib/guides';
import { ALL_SOURCES } from '@/components/source-chip';

type Hit = { kind: 'Guide' | 'Source'; title: string; sub: string; href?: string; url?: string };

function SearchResults() {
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
      <h1 className="text-2xl font-semibold">Search</h1>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4">
        <label htmlFor="q" className="sr-only">Search query</label>
        <input
          id="q" value={q} onChange={(e) => setQ(e.target.value)} autoFocus
          placeholder="e.g. intiqal, fee, ombudsperson, FRC…"
          className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm"
        />
      </form>

      {query.length < 2 && (
        <p className="mt-4 text-sm text-gray-500">Type at least 2 characters — guides aur sources dono search hote hain.</p>
      )}

      {query.length >= 2 && hits.length === 0 && (
        <p className="mt-4 text-sm text-gray-500">Kuch nahi mila — “intiqal”, “fee”, “ombudsperson” ya “FRC” try karein.</p>
      )}

      <ul className="mt-5 space-y-3">
        {hits.map((h) => (
          <li key={`${h.kind}-${h.title}`} className="rounded-xl border border-gray-200 bg-white p-4">
            <span className="mr-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-600">{h.kind}</span>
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
        <p className="mt-4 text-xs text-gray-500">{hits.length} result(s) · bundled index, last reviewed 1 Dec 2026</p>
      )}

      <div className="mt-6">
        <NoticeBar tone="gray">Search runs entirely in your browser over the bundled guide + source index — nothing is sent to a server.</NoticeBar>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Search' }]}>
      <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-8 text-sm text-gray-500">Loading search…</div>}>
        <SearchResults />
      </Suspense>
    </Shell>
  );
}
