'use client';
// Guides hub — cards into the SSG guide pages (bilingual chrome).
import Link from 'next/link';
import { Shell, NoticeBar } from '@/components/shell';
import { GUIDES } from '@/lib/guides';
import { useLang } from '@/components/lang';

export default function GuidesIndex() {
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  return (
    <Shell crumbs={[{ label: t.shell.home, href: '/' }, { label: t.guides.crumb }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className={`text-2xl font-semibold ${ur ? 'nastaliq' : ''}`}>{t.guides.title}</h1>
        <p className="mt-1 leading-relaxed text-gray-600">{t.guides.sub}</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((g, i) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-[#0f766e]">
              <span className="inline-block rounded-md bg-[#0f4c46] px-2 py-0.5 text-xs font-bold text-white tabular">{String(i + 1).padStart(2, '0')}</span>
              <h2 className="mt-3 font-semibold text-[#1a1a1a] group-hover:text-[#0f766e]">{ur ? g.titleUrdu : g.title}</h2>
              {g.depth === 'flagship' ? (
                <span className="mt-1 inline-block rounded-full bg-[#0f4c46] px-2 py-0.5 text-[10px] font-bold text-white">{t.guides.flagship}</span>
              ) : (
                <span className="mt-1 inline-block rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">{t.guides.lastReviewed} {g.lastReviewed}</span>
              )}
              <p className="text-sm text-[#0f766e]">{ur ? g.title : g.titleUrdu}</p>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">{ur && g.introUr ? g.introUr : g.intro}</p>
              <span className="mt-3 inline-block text-sm font-medium text-[#0f4c46]">{t.guides.read}</span>
            </Link>
          ))}
        </div>

        <div className="mt-6">
          <NoticeBar tone="gray">{t.guides.hubNotice}</NoticeBar>
        </div>
      </div>
    </Shell>
  );
}
