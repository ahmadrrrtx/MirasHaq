'use client';
// Haqooq — rights flags + ombudsperson jurisdictions (knowledge pack, bilingual chrome).
import { Shell, NoticeBar } from '@/components/shell';
import { SourceChip } from '@/components/source-chip';
import { useLang } from '@/components/lang';
import rightsData from '@k/rights-rules.json';
import ombudData from '@k/ombudsperson.json';

type Rights = { flags: { id: string; severity: string; text: string; sourceId: string }[] };
type Ombud = { jurisdictions: { id: string; status: string; headline: string; law: string; cadence: string; sourceId: string; caveat?: string }[] };
const rights = rightsData as Rights;
const ombud = ombudData as Ombud;

const STATUS_UR: Record<string, string> = {
  active: 'فعال', exists_but_office_vacant: 'دفتر خالی', no_statute: 'قانون نہیں'
};

export default function RightsPage() {
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  return (
    <Shell crumbs={[{ label: t.shell.home, href: '/' }, { label: t.rights.crumb }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className={`text-2xl font-semibold ${ur ? 'nastaliq' : ''}`}>{t.rights.title}</h1>
        <p className="mt-1 leading-relaxed text-gray-600">{t.rights.sub}</p>

        <h2 className="mt-6 text-lg font-semibold">{t.rights.flagsHead}</h2>
        <ul className="mt-3 space-y-3">
          {rights.flags.map((f) => (
            <li key={f.id} className={`rounded-xl border p-4 text-sm leading-relaxed ${f.severity === 'caution' ? 'border-amber-200 bg-amber-50' : 'border-teal-100 bg-teal-50'}`}>
              <p className="text-gray-800">{f.text}</p>
              <div className="mt-2"><SourceChip sourceId={f.sourceId} /></div>
            </li>
          ))}
        </ul>

        <h2 className="mt-8 text-lg font-semibold">{t.rights.ombudHead}</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {ombud.jurisdictions.map((j) => (
            <section key={j.id} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{j.id}</h3>
                <span className={`rounded-full border px-2 py-0.5 text-xs ${j.status === 'active' ? 'border-teal-300 bg-teal-50 text-teal-800' : j.status === 'exists_but_office_vacant' ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-gray-300 bg-gray-50 text-gray-600'}`}>
                  {ur ? STATUS_UR[j.status] ?? j.status.replace(/_/g, ' ') : j.status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-gray-800">{j.headline}</p>
              <p className="mt-1 text-xs text-gray-600"><strong>Law:</strong> {j.law}</p>
              <p className="mt-1 text-xs text-gray-600">{j.cadence}</p>
              {j.caveat && <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1.5 text-xs leading-relaxed text-amber-800"><span className="font-semibold">Note: </span>{j.caveat}</p>}
              <div className="mt-2"><SourceChip sourceId={j.sourceId} /></div>
            </section>
          ))}
        </div>

        <div className="mt-6">
          <NoticeBar>{ur ? t.rights.noticeUr : t.rights.noticeEn}</NoticeBar>
        </div>
      </div>
    </Shell>
  );
}
