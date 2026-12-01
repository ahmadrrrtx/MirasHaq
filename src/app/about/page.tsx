// About — how it works (rules do math, agents do language), team, FAQ.
import Link from 'next/link';
import { Shell, NoticeBar } from '@/components/shell';

export const metadata = { title: 'About & how it works — MirasHaq' };

export default function AboutPage() {
  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'About' }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">About MirasHaq <span className="font-normal text-[#0f766e]">تعارف</span></h1>

        <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">How it works</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-gray-700">
            <li><strong>You speak or type</strong> the family facts (Roman Urdu / Urdu / English) — PII like CNIC numbers is masked before any AI sees the text.</li>
            <li><strong>AI only parses</strong> your sentence into a structured family graph — it never does the maths (LLMs hallucinate aul/radd; we don’t let them near the numbers).</li>
            <li><strong>A deterministic faraid engine</strong> (vendored from MIT-licensed islamic-utils, 36 tested vectors, Hanafi rules incl. hijab, aul, radd, umariyyatain) computes exact fractions.</li>
            <li><strong>The knowledge pack</strong> (bundled, dated sources) turns those shares into routes, papers, fees and rights — each card stamped with its source.</li>
            <li><strong>If AI is offline,</strong> the guided flow and the engine still work — the core never depends on any vendor.</li>
          </ol>
        </section>

        <section className="mt-4 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">FAQ</h2>
          <dl className="mt-2 space-y-3 text-sm">
            <div><dt className="font-medium">Is this a government website?</dt><dd className="text-gray-700">No. MirasHaq is an independent educational platform. It is not affiliated with NADRA, any court, or any government body. It links to official sources so you can confirm everything yourself.</dd></div>
            <div><dt className="font-medium">Is this legal advice?</dt><dd className="text-gray-700">No — educational guidance only. Contested or large estates should go to a lawyer; some routes go to the ombudsperson (see Haqooq).</dd></div>
            <div><dt className="font-medium">Do you store my family’s data?</dt><dd className="text-gray-700">No accounts, no servers for case data. Saved cases live in your browser’s storage on this device only. CNIC-like numbers are masked before any AI call.</dd></div>
          </dl>
        </section>

        <section className="mt-4 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">Project</h2>
          <p className="mt-1 text-sm text-gray-700">
            Built for Buildathon ’26 (Google Cloud credits proof attached in submission). Engine: vendored{' '}
            <code className="rounded bg-gray-100 px-1">islamic-utils</code> (MIT, attribution in NOTICE) + Pakistan-specific patches (sole-spouse policy).
            Docs: PRD · TRD · design-spec · research corpus — all in the repository.
          </p>
          <p className="mt-2 text-sm">
            <Link href="/disclaimer" className="text-[#0f766e] underline-offset-2 hover:underline">Full disclaimer & privacy →</Link>
            {' · '}
            <Link href="/sources" className="text-[#0f766e] underline-offset-2 hover:underline">Sources →</Link>
          </p>
        </section>

        <div className="mt-5">
          <NoticeBar tone="teal">
            Built by a small team with AI agents doing the heavy lifting — but <strong>rules do the math</strong>, and every claim carries a source. Correctness over theatre.
          </NoticeBar>
        </div>
      </div>
    </Shell>
  );
}
