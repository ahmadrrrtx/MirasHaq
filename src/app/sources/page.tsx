'use client';
// Sources index — every citation grouped by kind, with publisher + fetched date.
// Phase 6: legal sources are kept apart from law-firm/news commentary, community
// reports (OBSERVED, never a legal basis) and engineering references (MDN etc.).
import { Shell, NoticeBar } from '@/components/shell';
import { useLang } from '@/components/lang';
import { ALL, KIND_ORDER, isStale, type SourceKind } from '@/lib/source-index';

const GROUP_LABEL: Record<SourceKind, { en: string; ur: string }> = {
  legal: { en: 'Legal sources — statutes, official portals, case reporting', ur: 'قانونی ماخذ — قوانین، سرکاری پورٹل، فیصلے' },
  commentary: { en: 'Commentary & reporting — law-firm explainers and press', ur: 'تبصرہ اور رپورٹنگ — وکلا کے مضامین اور اخبارات' },
  dataset: { en: 'Bundled statute corpus', ur: 'شامل کردہ قانونی ڈیٹاسیٹ' },
  observed: { en: 'OBSERVED — community reports, never used as a legal basis', ur: 'مشاہدہ — عوامی تجربات، قانونی بنیاد کبھی نہیں' },
  engineering: { en: 'Engineering references — not law', ur: 'تکنیکی حوالے — قانون نہیں' }
};

export default function SourcesPage() {
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  const groups = KIND_ORDER.map((k) => ({ kind: k, items: ALL.filter((s) => (s.kind ?? 'commentary') === k) })).filter((g) => g.items.length > 0);

  return (
    <Shell crumbs={[{ label: t.shell.home, href: '/' }, { label: t.sources.crumb }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className={`text-2xl font-semibold ${ur ? 'nastaliq' : ''}`}>{t.sources.title}</h1>
        <p className="mt-1 leading-relaxed text-gray-600">{t.sources.sub.replace('{n}', String(ALL.length))}</p>

        {groups.map((g) => (
          <section key={g.kind} className="mt-8" data-kind={g.kind}>
            <h2 className={`text-sm font-bold uppercase tracking-wide ${g.kind === 'observed' ? 'text-amber-800' : g.kind === 'engineering' ? 'text-gray-500' : 'text-[#0f4c46]'}`}>
              {ur ? GROUP_LABEL[g.kind].ur : GROUP_LABEL[g.kind].en} · {g.items.length}
            </h2>
            <ol className="mt-3 space-y-3">
              {g.items.map((s, i) => (
                <li key={s.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 inline-block rounded bg-[#0f4c46] px-2 py-0.5 text-xs font-bold text-white tabular">{String(i + 1).padStart(2, '0')}</span>
                    <div className="min-w-0">
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[#0f766e] hover:underline">
                        {s.title}
                      </a>
                      <p className="mt-1 text-sm text-gray-600">
                        {s.publisher} · {t.sources.fetched} {s.fetchedAt}
                      </p>
                      {s.relevance && <p className="mt-1 text-[12px] leading-relaxed text-gray-500">{s.relevance}</p>}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-[10px] text-gray-500">{s.id}</span>
                        {isStale(s.fetchedAt) && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            {ur ? '90 دن سے پرانا — دوبارہ تصدیق' : 'older than 90 days — re-verify'}
                          </span>
                        )}
                        {s.note && <span className="text-[10px] text-gray-400">{s.note}</span>}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}

        <div className="mt-8">
          <NoticeBar>{ur ? t.sources.noticeUr : t.sources.noticeEn}</NoticeBar>
        </div>
      </div>
    </Shell>
  );
}
