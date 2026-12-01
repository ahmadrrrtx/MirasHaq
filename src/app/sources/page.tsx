'use client';
// Sources index — every citation with publisher + fetched date, bilingual chrome.
import { Shell, NoticeBar } from '@/components/shell';
import { ALL_SOURCES } from '@/components/source-chip';
import { useLang } from '@/components/lang';

export default function SourcesPage() {
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  return (
    <Shell crumbs={[{ label: t.shell.home, href: '/' }, { label: t.sources.crumb }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className={`text-2xl font-semibold ${ur ? 'nastaliq' : ''}`}>{t.sources.title}</h1>
        <p className="mt-1 leading-relaxed text-gray-600">{t.sources.sub.replace('{n}', String(ALL_SOURCES.length))}</p>
        <ol className="mt-6 space-y-3">
          {ALL_SOURCES.map((s, i) => (
            <li key={s.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <span className="me-2 inline-block rounded bg-[#0f4c46] px-2 py-0.5 text-xs font-bold text-white tabular">{String(i + 1).padStart(2, '0')}</span>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[#0f766e] hover:underline">
                {s.title}
              </a>
              <p className="mt-1 text-sm text-gray-600">{s.publisher} · {t.sources.fetched} {s.fetchedAt}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          <NoticeBar>{ur ? t.sources.noticeUr : t.sources.noticeEn}</NoticeBar>
        </div>
      </div>
    </Shell>
  );
}
