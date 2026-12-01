// Guides hub — cards into the SSG guide pages (rendered from knowledge JSON).
import Link from 'next/link';
import { Shell, NoticeBar } from '@/components/shell';
import { GUIDES } from '@/lib/guides';

export const metadata = { title: 'Guides — routes, papers & fees · MirasHaq' };

export default function GuidesIndex() {
  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Guides' }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Guides <span className="font-normal text-[#0f766e]">رہنمائی</span></h1>
        <p className="mt-1 text-gray-600">Har asset ka rasta, kaghazat aur official fees — sourced, date-stamped guides.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((g, i) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-[#0f766e]">
              <span className="inline-block rounded-md bg-[#0f4c46] px-2 py-0.5 text-xs font-bold text-white tabular">{String(i + 1).padStart(2, '0')}</span>
              <h2 className="mt-3 font-semibold text-[#1a1a1a] group-hover:text-[#0f766e]">{g.title}</h2>
              <p className="text-sm text-[#0f766e]">{g.titleUrdu}</p>
              <p className="mt-2 line-clamp-3 text-sm text-gray-600">{g.intro}</p>
              <span className="mt-3 inline-block text-sm font-medium text-[#0f4c46]">Padhein →</span>
            </Link>
          ))}
        </div>

        <div className="mt-6">
          <NoticeBar tone="gray">
            Every guide renders from the same bundled knowledge pack the report uses — one source of truth, re-verified with fetch dates on <Link href="/sources" className="underline">Sources</Link>.
          </NoticeBar>
        </div>
      </div>
    </Shell>
  );
}
