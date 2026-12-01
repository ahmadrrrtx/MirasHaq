// Haqooq — rights flags + ombudsperson jurisdictions (knowledge pack, source-stamped).
import { Shell, NoticeBar } from '@/components/shell';
import { SourceChip } from '@/components/source-chip';
import rightsData from '@k/rights-rules.json';
import ombudData from '@k/ombudsperson.json';

export const metadata = { title: 'Haqooq — your rights under Pakistani law · MirasHaq' };

type Rights = { flags: { id: string; severity: string; text: string; sourceId: string }[] };
type Ombud = { jurisdictions: { id: string; status: string; headline: string; law: string; cadence: string; sourceId: string; caveat?: string }[] };
const rights = rightsData as Rights;
const ombud = ombudData as Ombud;

export default function RightsPage() {
  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Haqooq' }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Haqooq — your rights <span className="font-normal text-[#0f766e]">حقوق</span></h1>
        <p className="mt-1 text-gray-600">What the law already gives you — each line with its statute or judgment and date.</p>

        <h2 className="mt-6 text-lg font-semibold">Rights & guarantees</h2>
        <ul className="mt-3 space-y-3">
          {rights.flags.map((f) => (
            <li key={f.id} className={`rounded-xl border p-4 text-sm ${f.severity === 'caution' ? 'border-amber-200 bg-amber-50' : 'border-teal-100 bg-teal-50'}`}>
              <p className="text-gray-800">{f.text}</p>
              <div className="mt-2"><SourceChip sourceId={f.sourceId} /></div>
            </li>
          ))}
        </ul>

        <h2 className="mt-8 text-lg font-semibold">Ombudsperson — provincial routes</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {ombud.jurisdictions.map((j) => (
            <section key={j.id} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{j.id}</h3>
                <span className={`rounded-full border px-2 py-0.5 text-xs ${j.status === 'active' ? 'border-teal-300 bg-teal-50 text-teal-800' : j.status === 'exists_but_office_vacant' ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-gray-300 bg-gray-50 text-gray-600'}`}>
                  {j.status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-gray-800">{j.headline}</p>
              <p className="mt-1 text-xs text-gray-600"><strong>Law:</strong> {j.law}</p>
              <p className="mt-1 text-xs text-gray-600">{j.cadence}</p>
              {j.caveat && <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1.5 text-xs text-amber-800">⚠ {j.caveat}</p>}
              <div className="mt-2"><SourceChip sourceId={j.sourceId} /></div>
            </section>
          ))}
        </div>

        <div className="mt-6">
          <NoticeBar>
            <strong>Not legal advice.</strong> Filing a complaint is free of lawyer fees under these statutes — but timelines and vacancies change; confirm current status with the relevant department before filing.
          </NoticeBar>
        </div>
      </div>
    </Shell>
  );
}
