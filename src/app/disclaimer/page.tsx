// Full disclaimer + not-a-government notice + privacy summary (print/export keeps pointing here).
import { Shell, NoticeBar } from '@/components/shell';

export const metadata = { title: 'Disclaimer & privacy — MirasHaq' };

export default function DisclaimerPage() {
  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Disclaimer' }]}>
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Disclaimer & privacy <span className="font-normal text-[#0f766e]">ڈسکلیمر</span></h1>

        <div className="mt-5 space-y-4 text-sm text-gray-800">
          <NoticeBar>
            <strong>Educational guidance only — not legal advice.</strong> MirasHaq explains statutory processes and classical faraid rules with sources. It does not replace a lawyer, a court, NADRA, or any authority. Confirm everything official before acting.
          </NoticeBar>
          <NoticeBar tone="gray">
            <strong>Not a government website.</strong> MirasHaq is an independent educational project. It is not affiliated with, endorsed by, or operated by any government body of Pakistan. Official sites end in <strong>.gov.pk</strong> — always confirm on the official domain.
          </NoticeBar>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">No legal relationship</h2>
            <p className="mt-1">Use of MirasHaq creates no lawyer–client relationship. Estate disputes, wills, and contested successions require qualified counsel.</p>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">Sources & accuracy</h2>
            <p className="mt-1">
              Every claim card shows its source and fetch date. Laws, fees and procedures change — figures here are date-stamped and must be re-verified with the issuing office. Where sources conflict (e.g., land mutation practice vs general guides), both are shown with a resolution note.
            </p>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">Privacy</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>No accounts. No case data leaves your device (saved cases = browser storage only).</li>
              <li>CNIC-like numbers and mobile numbers are <strong>masked before</strong> any AI provider call.</li>
              <li>No documents, no audio recordings are stored (voice files are transcribed and discarded).</li>
              <li>Usage of AI providers: Gemini → Groq → offline fallback; prompts contain only masked, non-identifying family facts.</li>
            </ul>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">Engine</h2>
            <p className="mt-1">
              Shares are computed by a deterministic engine (36 tested vectors), not by an AI model. AI is used only for parsing your sentence and explaining results. Engine version and disclaimer ID are stamped on every report.
            </p>
          </section>
        </div>
      </div>
    </Shell>
  );
}
