'use client';
// Client body for SSG guide pages — picks EN/UR strings from the bilingual Guide data.
// Phase-6 sections: overview · who it's for (and who it is NOT for) · legal basis ·
// steps (office/token/fees/timeline) · printable checklist · costs split STATUTORY vs
// OBSERVED · pitfalls · FAQ · related drafts · sources with fetch dates · last reviewed.
import Link from 'next/link';
import { Shell, NoticeBar } from '@/components/shell';
import { SourceChip } from '@/components/source-chip';
import { useLang } from '@/components/lang';
import { sourceById } from '@/lib/source-index';
import type { Guide } from '@/lib/guides';

const ROW_LABEL_UR: Record<string, string> = {
  'Authority': 'ادارہ',
  'NADRA helpline': 'NADRA ہیلپ لائن',
  'What it proves': 'کیا ثابت کرتا ہے',
  'Succession Certificate needed?': 'جاویدانی سرٹیفکیٹ چاہیے؟',
  'Yes': 'ہاں', 'No — PLRA route': 'نہیں — PLRA راستہ'
};

/** Section shell — one visual language for every guide section. */
function Section({
  title, titleUr, ur, children, tone = 'plain'
}: { title: string; titleUr: string; ur: boolean; children: React.ReactNode; tone?: 'plain' | 'warn' | 'quiet' }) {
  const border = tone === 'warn' ? 'border-amber-200 bg-amber-50/60' : tone === 'quiet' ? 'border-gray-200 bg-gray-50/60' : 'border-gray-200 bg-white';
  return (
    <section className={`mt-5 rounded-xl border p-5 ${border}`} data-section={title}>
      <h2 className={`font-semibold text-[#1a1a1a] ${ur ? 'nastaliq' : ''}`}>{ur ? titleUr : title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Provenance({ sourceIds }: { sourceIds?: string[] }) {
  if (!sourceIds || sourceIds.length === 0) return null;
  return (
    <span className="ms-1 inline-flex flex-wrap gap-1 align-middle">
      {sourceIds.map((id) => {
        const s = sourceById(id);
        return s ? (
          <a
            key={id}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`${s.title} — fetched ${s.fetchedAt}`}
            className="rounded border border-gray-200 bg-gray-50 px-1 py-[1px] text-[10px] font-medium text-gray-500 hover:border-teal-400 hover:text-teal-700"
          >
            {id.replace('src-', '')} · {s.fetchedAt}
          </a>
        ) : (
          <span key={id} className="rounded border border-amber-200 bg-amber-50 px-1 py-[1px] text-[10px] text-amber-800">
            {id} · unverified
          </span>
        );
      })}
    </span>
  );
}

export default function GuideBody({ guide }: { guide: Guide }) {
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  const title = ur ? guide.titleUrdu : guide.title;
  const titleAlt = ur ? guide.title : guide.titleUrdu;
  const intro = ur && guide.introUr ? guide.introUr : guide.intro;
  const steps = ur && guide.stepsUr ? guide.stepsUr : guide.steps;
  const feeNote = ur && guide.feeNoteUr ? guide.feeNoteUr : guide.feeNote;
  const caveat = ur && guide.caveatUr ? guide.caveatUr : guide.caveat;
  const flagship = guide.depth === 'flagship';
  const L = t.guides;

  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Guides', href: '/guides' }, { label: title }]}>
      <article className="mx-auto max-w-3xl px-4 py-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0f766e]">
          {L.title} · {guide.titleUrdu}
          {flagship && <span className="ms-2 rounded-full bg-[#0f4c46] px-2 py-0.5 text-[10px] font-bold text-white">{L.flagship}</span>}
        </p>
        <h1 className={`mt-1 text-2xl font-semibold ${ur ? 'nastaliq' : ''}`}>{title}</h1>
        {!ur && <p className="text-sm text-[#0f766e]">{titleAlt}</p>}
        <p className="mt-2 leading-relaxed text-gray-600">{intro}</p>
        {guide.lastReviewed && (
          <p className="mt-2 text-xs text-gray-500">
            {L.lastReviewed}: {guide.lastReviewed}
          </p>
        )}

        {!flagship && (
          <p className="mt-4 rounded-xl border border-dashed border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
            {L.inProgress}
          </p>
        )}

        {guide.overview && (
          <Section title={L.overview} titleUr={L.overviewUr} ur={ur}>
            <p className="leading-relaxed text-gray-700">{ur ? guide.overview.ur : guide.overview.en}</p>
          </Section>
        )}

        {guide.whoFor && (
          <Section title={L.whoFor} titleUr={L.whoForUr} ur={ur}>
            {guide.whoFor.list && guide.whoFor.list.length > 0 && (
              <ul className="list-disc space-y-1.5 ps-5 text-sm leading-relaxed text-gray-700">
                {(ur && guide.whoFor.listUr ? guide.whoFor.listUr : guide.whoFor.list).map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            )}
            {(ur ? guide.whoFor.notForUr : guide.whoFor.notFor) && (
              <p className="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm leading-relaxed text-gray-700">
                <span className="font-semibold text-gray-800">{ur ? L.notForUr : L.notFor}: </span>
                {ur ? guide.whoFor.notForUr : guide.whoFor.notFor}
              </p>
            )}
          </Section>
        )}

        {guide.legalBasis && (
          <Section title={L.legalBasis} titleUr={L.legalBasisUr} ur={ur} tone="quiet">
            <p className="leading-relaxed text-gray-700">{ur ? guide.legalBasis.ur : guide.legalBasis.en}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {guide.sourceIds.map((id) => <SourceChip key={id} sourceId={id} />)}
            </div>
            <p className="mt-2 text-[11px] text-gray-500">
              <Link href="/laws" className="text-[#0f766e] hover:underline">{L.openLaws}</Link>
            </p>
          </Section>
        )}

        {steps && steps.length > 0 && (
          <Section title={L.steps} titleUr={L.stepsUr} ur={ur}>
            {guide.stepsDetail && guide.stepsDetail.length > 0 ? (
              <ol className="space-y-3">
                {guide.stepsDetail.map((s, i) => (
                  <li key={i} className="rounded-lg border border-gray-200 bg-white p-3 print-step">
                    <p className="text-sm font-semibold text-[#0f4c46]">
                      <span className="tabular">{i + 1}. </span>
                      {s.office}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-700">{ur ? s.action.ur : s.action.en}</p>
                    <dl className="mt-2 grid gap-1 text-[11px] text-gray-600 sm:grid-cols-2">
                      {s.token && (<><dt className="font-semibold">{L.token}</dt><dd>{s.token}</dd></>)}
                      {s.fees && (<><dt className="font-semibold">{L.feesLabel}</dt><dd>{s.fees}</dd></>)}
                      {s.timeline && (<><dt className="font-semibold">{L.timeline}</dt><dd>{ur ? s.timeline.ur : s.timeline.en}</dd></>)}
                    </dl>
                    <Provenance sourceIds={s.sourceIds} />
                  </li>
                ))}
              </ol>
            ) : (
              <ol className="list-decimal space-y-2 ps-5 text-sm leading-relaxed text-gray-700">
                {steps.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            )}
          </Section>
        )}

        {guide.checklist && guide.checklist.length > 0 && (
          <Section title={L.checklist} titleUr={L.checklistUr} ur={ur}>
            <p className="mb-2 text-[11px] text-gray-500">{L.checklistHint}</p>
            <ul className="space-y-1.5 text-sm leading-relaxed text-gray-700">
              {guide.checklist.map((c, i) => (
                <li key={i} className="flex items-start gap-2 break-inside-avoid">
                  <span aria-hidden className="mt-[3px] inline-block h-3.5 w-3.5 shrink-0 rounded-sm border border-gray-400" />
                  <span>
                    {ur ? c.ur : c.en}
                    <Provenance sourceIds={c.sourceIds} />
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-3 rounded-full border border-[#0f4c46] px-3 py-1.5 text-xs font-semibold text-[#0f4c46] hover:bg-[#0f4c46] hover:text-white print:hidden"
            >
              {L.printChecklist}
            </button>
          </Section>
        )}

        {guide.costs && guide.costs.length > 0 && (
          <Section title={L.costs} titleUr={L.costsUr} ur={ur}>
            <ul className="space-y-2 text-sm">
              {guide.costs.map((x, i) => (
                <li key={i} className="rounded-lg border border-gray-200 bg-white p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-medium text-gray-800">{ur ? x.label.ur : x.label.en}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${x.kind === 'STATUTORY' ? 'bg-[#0f4c46] text-white' : 'border border-gray-300 bg-gray-100 text-gray-700'}`}>
                      {x.kind === 'STATUTORY' ? L.statutory : L.observed}
                    </span>
                  </div>
                  <p className="mt-1 tabular text-gray-900">
                    {x.amount}
                    {x.unverified && <span className="ms-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">{L.unverified}</span>}
                  </p>
                  {x.note && <p className="mt-1 text-[11px] leading-relaxed text-gray-500">{ur ? x.note.ur : x.note.en}</p>}
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {x.sourceId && <SourceChip sourceId={x.sourceId} />}
                    {x.fetchedAt && <span className="text-[10px] text-gray-400">{L.fetched} {x.fetchedAt}</span>}
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {guide.rows && guide.rows.length > 0 && (
          <section className="mt-5 overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <caption className="sr-only">{L.label}</caption>
              <tbody>
                {guide.rows.map((x) => (
                  <tr key={x.label} className="border-b border-gray-100 last:border-0">
                    <th scope="row" className="w-2/5 bg-gray-50 px-4 py-2.5 text-start font-medium text-gray-700">
                      {ur ? ROW_LABEL_UR[x.label] ?? x.label : x.label}
                    </th>
                    <td className="px-4 py-2.5 text-gray-800 tabular">{x.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {guide.pitfalls && guide.pitfalls.length > 0 && (
          <Section title={L.pitfalls} titleUr={L.pitfallsUr} ur={ur} tone="warn">
            <ul className="space-y-2 text-sm leading-relaxed text-gray-800">
              {guide.pitfalls.map((x, i) => (
                <li key={i} className="border-s-2 border-amber-400 ps-3">
                  {ur ? x.ur : x.en}
                  <Provenance sourceIds={x.sourceIds} />
                </li>
              ))}
            </ul>
          </Section>
        )}

        {guide.faq && guide.faq.length > 0 && (
          <Section title={L.faq} titleUr={L.faqUr} ur={ur}>
            <div className="divide-y divide-gray-100">
              {guide.faq.map((x, i) => (
                <details key={i} className="group py-2" open={i === 0}>
                  <summary className="cursor-pointer text-sm font-semibold text-gray-800">
                    {ur ? x.q.ur : x.q.en}
                  </summary>
                  <p className="mt-1.5 text-sm leading-relaxed text-gray-700">
                    {ur ? x.a.ur : x.a.en}
                    <Provenance sourceIds={x.sourceIds} />
                  </p>
                </details>
              ))}
            </div>
          </Section>
        )}

        {guide.relatedDrafts && guide.relatedDrafts.length > 0 && (
          <Section title={L.relatedDrafts} titleUr={L.relatedDraftsUr} ur={ur} tone="quiet">
            <ul className="space-y-2 text-sm">
              {guide.relatedDrafts.map((d) => (
                <li key={d.id} className="rounded-lg border border-gray-200 bg-white p-3">
                  <Link href={`/drafts?template=${encodeURIComponent(d.id)}`} className="font-medium text-[#0f766e] hover:underline">
                    {d.id} →
                  </Link>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-gray-600">{ur ? d.why.ur : d.why.en}</p>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-gray-500">{L.draftsNote}</p>
          </Section>
        )}

        {feeNote && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
            <span className="font-semibold">{L.feesLabel}: </span>{feeNote}
          </p>
        )}
        {caveat && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
            <span className="font-semibold">{L.caveatLabel}: </span>{caveat}
          </p>
        )}

        {!guide.legalBasis && (
          <>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#0f766e]">{L.sourcesTitle}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {guide.sourceIds.map((id) => <SourceChip key={id} sourceId={id} />)}
            </div>
          </>
        )}

        <div className="mt-6">
          <NoticeBar>{ur ? t.guides.noticeUr : t.guides.noticeEn}</NoticeBar>
        </div>

        <nav className="mt-6 flex items-center justify-between text-sm print:hidden" aria-label="Guide pagination">
          <Link href="/guides" className="text-[#0f766e] hover:underline">{t.guides.prev}</Link>
          <Link href="/hisse" className="text-[#0f766e] hover:underline">{t.guides.next}</Link>
        </nav>
      </article>
    </Shell>
  );
}
