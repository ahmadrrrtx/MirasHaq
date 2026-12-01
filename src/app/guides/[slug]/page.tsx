// SSG guide page — one route per knowledge-pack guide (plan-portal-v2 §3).
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Shell, NoticeBar } from '@/components/shell';
import { SourceChip } from '@/components/source-chip';
import { GUIDES, GUIDE_SLUGS, getGuide } from '@/lib/guides';

export function generateStaticParams() {
  return GUIDE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  return { title: g ? `${g.title} — MirasHaq` : 'Guide — MirasHaq' };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Guides', href: '/guides' }, { label: guide.title }]}>
      <article className="mx-auto max-w-3xl px-4 py-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0f766e]">Guide · {guide.titleUrdu}</p>
        <h1 className="mt-1 text-2xl font-semibold">{guide.title}</h1>
        <p className="mt-2 text-gray-600">{guide.intro}</p>

        {guide.steps && guide.steps.length > 0 && (
          <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">Steps</h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-gray-700">
              {guide.steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
          </section>
        )}

        {guide.rows && guide.rows.length > 0 && (
          <section className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <caption className="sr-only">Details</caption>
              <tbody>
                {guide.rows.map((r) => (
                  <tr key={r.label} className="border-b border-gray-100 last:border-0">
                    <th scope="row" className="w-2/5 bg-gray-50 px-4 py-2.5 text-left font-medium text-gray-700">{r.label}</th>
                    <td className="px-4 py-2.5 text-gray-800 tabular">{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {guide.feeNote && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">💰 {guide.feeNote}</p>
        )}
        {guide.caveat && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">⚠ {guide.caveat}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {guide.sourceIds.map((id) => <SourceChip key={id} sourceId={id} />)}
        </div>

        <div className="mt-6">
          <NoticeBar>
            Educational guidance only — not legal advice. Re-confirm fees and formats with the issuing office before you pay or sign.
          </NoticeBar>
        </div>

        <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Guide pagination">
          <Link href="/guides" className="text-[#0f766e] hover:underline">← Sab guides</Link>
          <Link href="/flow" className="text-[#0f766e] hover:underline">Apna hissa nikalein →</Link>
        </nav>
      </article>
    </Shell>
  );
}
