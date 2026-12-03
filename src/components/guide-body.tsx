'use client';
// Client body for SSG guide pages — picks EN/UR strings from the bilingual Guide data.
import Link from 'next/link';
import { Shell, NoticeBar } from '@/components/shell';
import { SourceChip } from '@/components/source-chip';
import { useLang } from '@/components/lang';
import type { Guide } from '@/lib/guides';

const ROW_LABEL_UR: Record<string, string> = {
  'Authority': 'ادارہ',
  'NADRA helpline': 'NADRA ہیلپ لائن',
  'What it proves': 'کیا ثابت کرتا ہے',
  'Succession Certificate needed?': 'جاویدانی سرٹیفکیٹ چاہیے؟',
  'Yes': 'ہاں', 'No — PLRA route': 'نہیں — PLRA راستہ'
};

export default function GuideBody({ guide }: { guide: Guide }) {
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  const title = ur ? guide.titleUrdu : guide.title;
  const titleAlt = ur ? guide.title : guide.titleUrdu;
  const intro = ur && guide.introUr ? guide.introUr : guide.intro;
  const steps = ur && guide.stepsUr ? guide.stepsUr : guide.steps;
  const feeNote = ur && guide.feeNoteUr ? guide.feeNoteUr : guide.feeNote;
  const caveat = ur && guide.caveatUr ? guide.caveatUr : guide.caveat;

  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Guides', href: '/guides' }, { label: title }]}>
      <article className="mx-auto max-w-3xl px-4 py-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0f766e]">{t.guides.title} · {guide.titleUrdu}</p>
        <h1 className={`mt-1 text-2xl font-semibold ${ur ? 'nastaliq' : ''}`}>{title}</h1>
        {!ur && <p className="text-sm text-[#0f766e]">{titleAlt}</p>}
        <p className="mt-2 leading-relaxed text-gray-600">{intro}</p>

        {steps && steps.length > 0 && (
          <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">{t.guides.steps}</h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
              {steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
          </section>
        )}

        {guide.rows && guide.rows.length > 0 && (
          <section className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <caption className="sr-only">{t.guides.label}</caption>
              <tbody>
                {guide.rows.map((r) => (
                  <tr key={r.label} className="border-b border-gray-100 last:border-0">
                    <th scope="row" className="w-2/5 bg-gray-50 px-4 py-2.5 text-start font-medium text-gray-700">
                      {ur ? ROW_LABEL_UR[r.label] ?? r.label : r.label}
                    </th>
                    <td className="px-4 py-2.5 text-gray-800 tabular">{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {feeNote && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">💰 {feeNote}</p>
        )}
        {caveat && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">⚠ {caveat}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {guide.sourceIds.map((id) => <SourceChip key={id} sourceId={id} />)}
        </div>

        <div className="mt-6">
          <NoticeBar>{ur ? t.guides.noticeUr : t.guides.noticeEn}</NoticeBar>
        </div>

        <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Guide pagination">
          <Link href="/guides" className="text-[#0f766e] hover:underline">{t.guides.prev}</Link>
          <Link href="/hisse" className="text-[#0f766e] hover:underline">{t.guides.next}</Link>
        </nav>
      </article>
    </Shell>
  );
}
