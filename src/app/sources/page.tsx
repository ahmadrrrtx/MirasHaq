// Sources index — every citation with publisher + fetched date (NITB: site-wide search target).
import { Shell, NoticeBar } from '@/components/shell';
import { ALL_SOURCES } from '@/components/source-chip';

export const metadata = { title: 'Sources — MirasHaq', description: 'Every claim in MirasHaq traces to one of these dated sources.' };

export default function SourcesPage() {
  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Sources' }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Sources <span className="font-normal text-[#0f766e]">ماخذ</span></h1>
        <p className="mt-1 text-gray-600">
          Every fee, route and right shown in MirasHaq traces to one of these {ALL_SOURCES.length} sources — fetched dates included so you can re-verify.
        </p>
        <ol className="mt-6 space-y-3">
          {ALL_SOURCES.map((s, i) => (
            <li key={s.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <span className="mr-2 inline-block rounded bg-[#0f4c46] px-2 py-0.5 text-xs font-bold text-white tabular">{String(i + 1).padStart(2, '0')}</span>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[#0f766e] hover:underline">
                {s.title}
              </a>
              <p className="mt-1 text-sm text-gray-600">{s.publisher} · fetched {s.fetchedAt}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          <NoticeBar>
            Sources are bundled at build time — MirasHaq never scrapes government sites at runtime. Found a link dead or a figure changed? Tell us on Discord so we can re-fetch and re-date it.
          </NoticeBar>
        </div>
      </div>
    </Shell>
  );
}
