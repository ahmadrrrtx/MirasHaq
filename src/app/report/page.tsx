'use client';
// MirasHaq Report — Hisse · Raasta · Papers · Haqooq · Sources (design-spec §2/§3.4)
// Engine computes (server); UI only renders + cites. Every claim → source chip.
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { HeirGraph, ReportOutput } from '@/engine/types';
import { DEMO_GRAPH, DEMO_LABEL } from '@/lib/demo';
import sourcesData from '@k/sources.json';
import routesData from '@k/plra-intiqal.json';
import rightsData from '@k/rights-rules.json';
import ombudData from '@k/ombudsperson.json';
import nadraData from '@k/nadra-route.json';
import costsData from '@k/costs.json';

type Source = { id: string; publisher: string; title: string; url: string; fetchedAt: string };
const SOURCES = (sourcesData as { sources: Source[] }).sources;
const sourceById = (id: string) => SOURCES.find((s) => s.id === id);

const LABELS: Record<string, { en: string; roman: string }> = {
  wife: { en: 'Wife', roman: 'biwi' },
  husband: { en: 'Husband', roman: 'shohar' },
  son: { en: 'Son', roman: 'beta' },
  daughter: { en: 'Daughter', roman: 'beti' },
  father: { en: 'Father', roman: 'walid' },
  mother: { en: 'Mother', roman: 'walida' },
  grandfather: { en: 'Grandfather', roman: 'dada' },
  grandmother: { en: 'Grandmother', roman: 'dadi/nani' },
  full_brother: { en: 'Brother', roman: 'bhai' },
  full_sister: { en: 'Sister', roman: 'behen' },
  paternal_brother: { en: 'Paternal brother', roman: 'abba ka bhai' },
  paternal_sister: { en: 'Paternal sister', roman: 'abba ki behen' },
  maternal_brother: { en: 'Maternal brother', roman: 'maa ka bhai' },
  maternal_sister: { en: 'Maternal sister', roman: 'maa ki behen' },
  uncle: { en: 'Uncle', roman: 'chacha' },
  cousin: { en: 'Cousin', roman: 'chacha ka beta' }
};

const OBAKE = ['#0072B2', '#009E73', '#E69F00', '#CC79A7', '#56B4E9', '#0f766e']; // Okabe-Ito + brand teal

function pct(n: number, d: number): string {
  return `${((n / d) * 100).toFixed(1)}%`;
}

function Chip({ children, tone = 'teal' }: { children: React.ReactNode; tone?: 'teal' | 'amber' | 'gray' | 'red' }) {
  const tones = {
    teal: 'bg-teal-50 text-teal-800 border-teal-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    gray: 'bg-gray-100 text-gray-600 border-gray-200',
    red: 'bg-red-50 text-red-700 border-red-200'
  };
  return <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

function SourceChip({ sourceId }: { sourceId: string }) {
  const s = sourceById(sourceId);
  if (!s) return <Chip tone="amber">source missing — offline step</Chip>;
  const domain = new URL(s.url).hostname.replace('www.', '');
  return (
    <a
      href={s.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-600 hover:border-teal-400 hover:text-teal-700"
      title={`${s.title} — fetched ${s.fetchedAt}`}
    >
      {domain} · {s.fetchedAt} ↗
    </a>
  );
}

function Section({ title, titleUrdu, children }: { title: string; titleUrdu: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-[#1a1a1a]">
        {title} <span className="font-normal text-[#0f766e]">{titleUrdu}</span>
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function ReportPage() {
  const [report, setReport] = useState<ReportOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(DEMO_GRAPH)
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || data.error) setError(data.message ?? 'Report unavailable');
        else setReport(data as ReportOutput);
      } catch {
        if (!cancelled) setError('Network error — could not reach the engine');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const graph: HeirGraph = DEMO_GRAPH;
  const assetProcedure: Record<string, string> = {
    bank: 'bank-sc',
    land: 'punjab-intiqal',
    society: 'society-transfer',
    vehicle: 'vehicle-transfer'
  };
  const procedures = (routesData as { procedures: { id: string; name: string; authority: string; needsSc: boolean | string; steps: string[]; sourceId: string; feeNote?: string; caveat?: string }[] }).procedures;
  const rights = (rightsData as { flags: { id: string; severity: string; text: string; sourceId: string }[] }).flags;
  const ombud = (ombudData as { jurisdictions: { id: string; status: string; headline: string; cadence: string; sourceId: string; caveat?: string }[] }).jurisdictions;
  const punjabOmbud = ombud.find((o) => o.id === 'PUNJAB');
  const scRoute = (nadraData as { routes: { id: string; name: string; steps: string[]; feeNote: string; sourceId: string; helpline?: string[] }[] }).routes.find((r) => r.id === 'nadra-sc-loa')!;
  const frc = (nadraData as { routes: { id: string; name: string; feeNote: string; sourceId: string }[] }).routes.find((r) => r.id === 'frc')!;
  const fees = (costsData as { fees: { id: string; label: string; amountPkr: number; sourceId: string; confidence?: string; note?: string }[] }).fees;

  const heirById = new Map(graph.heirs.map((h) => [h.id, h]));
  const awardable = report?.shares.filter((s) => !s.blocked && s.fraction) ?? [];

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      {/* Header */}
      <header className="flex flex-wrap items-center gap-3">
        <Image src="/icon-192.png" alt="" width={44} height={44} />
        <div className="flex-1">
          <h1 className="text-xl font-semibold">MirasHaq Report</h1>
          <p className="text-sm text-gray-500">{DEMO_LABEL}</p>
        </div>
        {report && <Chip tone="gray">engine {report.engineVersion}</Chip>}
      </header>

      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
        <strong>Educational guidance only — not legal advice.</strong> Every claim below shows its source and date.
        Official confirmation is required before acting.
      </div>

      {error && !report && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error} — <Link className="underline" href="/">go back and try the guided flow</Link>
        </div>
      )}

      {!report && !error && (
        <div className="mt-8 animate-pulse space-y-4" aria-busy="true" aria-label="Computing report">
          <div className="h-40 rounded-2xl bg-gray-100" />
          <div className="h-32 rounded-2xl bg-gray-100" />
        </div>
      )}

      {report && (
        <div className="mt-5 space-y-5">
          {/* HISSE */}
          <Section title="Hisse" titleUrdu="ہسّہ — your shares">
            {report.flags.aulRadd && (
              <div className="mb-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
                Special adjustment applied: <strong>{report.flags.aulRadd}</strong> — the engine followed the classical rule for this combination.
              </div>
            )}
            {/* stacked bar */}
            <div className="flex h-8 w-full overflow-hidden rounded-lg border border-gray-200" role="img" aria-label="Share distribution bar">
              {awardable.map((s, i) => (
                <div
                  key={s.heirId}
                  style={{ width: pct(s.fraction!.n, s.fraction!.d), backgroundColor: OBAKE[i % OBAKE.length] }}
                  className="h-full"
                  title={`${heirById.get(s.heirId)?.rel ?? s.heirId}: ${pct(s.fraction!.n, s.fraction!.d)}`}
                />
              ))}
            </div>
            <ul className="mt-4 divide-y divide-gray-100">
              {awardable.map((s, i) => {
                const heir = heirById.get(s.heirId);
                const lbl = LABELS[s.heirId] ?? { en: s.heirId, roman: '' };
                const count = heir && heir.count > 1 ? ` ×${heir.count}` : '';
                return (
                  <li key={s.heirId} className="flex items-center gap-3 py-2.5">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: OBAKE[i % OBAKE.length] }} />
                    <span className="flex-1">
                      <span className="font-medium">{lbl.en}{count}</span>{' '}
                      <span className="text-sm text-gray-500">{lbl.roman}</span>
                    </span>
                    <span className="font-mono text-sm">
                      {s.fraction!.n}/{s.fraction!.d} <span className="text-gray-500">({pct(s.fraction!.n, s.fraction!.d)})</span>
                    </span>
                    {s.asaba ? <Chip>asaba · residue</Chip> : <Chip tone="gray">fard</Chip>}
                  </li>
                );
              })}
              {report.shares
                .filter((s) => s.blocked)
                .map((s) => {
                  const lbl = LABELS[s.heirId] ?? { en: s.heirId, roman: '' };
                  return (
                    <li key={s.heirId} className="flex items-center gap-3 py-2.5 opacity-60">
                      <span className="h-3 w-3 shrink-0 rounded-full bg-gray-300" />
                      <span className="flex-1">
                        <span className="font-medium line-through">{lbl.en}</span>{' '}
                        <span className="text-sm text-gray-500">{lbl.roman}</span>
                      </span>
                      <Chip tone="red">
                        blocked{s.blockReason === 'father_present' ? ' · father alive' : ''}
                      </Chip>
                    </li>
                  );
                })}
            </ul>
            <p className="mt-3 text-xs text-gray-500">
              Fractions are exact — no rounding until display. Estate net:{' '}
              {report.estateNetPkr ? `PKR ${report.estateNetPkr.toLocaleString()}` : 'as declared'}.
            </p>
          </Section>

          {/* RAASTA */}
          <Section title="Raasta" titleUrdu="راستہ — the road for every asset">
            <div className="space-y-3">
              {graph.assets.map((a) => {
                const proc = procedures.find((p) => p.id === assetProcedure[a.type]);
                if (!proc) return null;
                return (
                  <div key={a.id} className="rounded-xl border border-gray-200 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{a.label}</span>
                      {a.valuePkr && <Chip tone="gray">PKR {a.valuePkr.toLocaleString()}</Chip>}
                      {proc.needsSc === true && <Chip tone="amber">needs Succession Certificate</Chip>}
                      {proc.needsSc === false && <Chip>no SC for this one</Chip>}
                    </div>
                    <p className="mt-1.5 text-sm text-gray-700">
                      <strong>{proc.name}</strong> → {proc.authority}
                    </p>
                    <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-gray-600">
                      {proc.steps.map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ol>
                    {proc.feeNote && <p className="mt-2 text-sm text-amber-800">💰 {proc.feeNote}</p>}
                    {proc.caveat && <p className="mt-1 text-xs text-amber-700">⚠ {proc.caveat}</p>}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <SourceChip sourceId={proc.sourceId} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          {/* PAPERS */}
          <Section title="Papers" titleUrdu="کاغذات — what to collect">
            <div className="rounded-xl border border-gray-200 p-4">
              <p className="font-medium">{scRoute.name}</p>
              <ul className="mt-2 space-y-1.5">
                {scRoute.steps.map((st, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#0f766e]" aria-label={st} />
                    {st}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-gray-700">📄 {scRoute.feeNote}</p>
              {scRoute.helpline && (
                <p className="mt-1 text-sm text-gray-600">📞 NADRA helpline: {scRoute.helpline.join(' · ')}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <SourceChip sourceId={scRoute.sourceId} />
              </div>
              <p className="mt-3 text-sm text-gray-700">🌳 {frc.feeNote} — {frc.name} (proves the heir list)</p>
              <div className="mt-1.5">
                <SourceChip sourceId={frc.sourceId} />
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {fees.slice(0, 4).map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-sm">
                  <span className="text-gray-700">{f.label}</span>
                  <span className="font-medium">Rs {f.amountPkr.toLocaleString()}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-gray-500">Fees effective {costsData._meta.effective} — date-stamped, re-verify before paying.</p>
          </Section>

          {/* HAQOOQ */}
          <Section title="Haqooq" titleUrdu="حقوق — your rights">
            <ul className="space-y-3">
              {rights.map((r) => (
                <li key={r.id} className={`rounded-xl border p-4 text-sm ${r.severity === 'caution' ? 'border-amber-200 bg-amber-50' : 'border-teal-100 bg-teal-50'}`}>
                  <p className="text-gray-800">{r.text}</p>
                  <div className="mt-2">
                    <SourceChip sourceId={r.sourceId} />
                  </div>
                </li>
              ))}
            </ul>
            {punjabOmbud && (
              <div className="mt-4 rounded-xl border border-gray-200 p-4">
                <p className="font-medium">Ombudsperson — {punjabOmbud.id}</p>
                <Chip tone={punjabOmbud.status === 'active' ? 'teal' : 'amber'}>{punjabOmbud.status.replace(/_/g, ' ')}</Chip>
                <p className="mt-2 text-sm text-gray-700">{punjabOmbud.headline}</p>
                <p className="mt-1 text-sm text-gray-600">{punjabOmbud.cadence}</p>
                {punjabOmbud.caveat && <p className="mt-1 text-xs text-amber-700">⚠ {punjabOmbud.caveat}</p>}
                <div className="mt-2">
                  <SourceChip sourceId={punjabOmbud.sourceId} />
                </div>
              </div>
            )}
          </Section>

          {/* SOURCES */}
          <Section title="Sources" titleUrdu="ماخذ — every citation">
            <ul className="space-y-2.5">
              {SOURCES.map((s) => (
                <li key={s.id} className="text-sm">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[#0f766e] hover:underline">
                    {s.title}
                  </a>
                  <span className="text-gray-500"> — {s.publisher} · fetched {s.fetchedAt}</span>
                </li>
              ))}
            </ul>
          </Section>

          <footer className="pb-10 text-center text-xs text-gray-500">
            <p>
              MirasHaq · educational guidance only, not legal advice · engine {report.engineVersion} · disclaimer{' '}
              {report.disclaimerId}
            </p>
            <p className="mt-1">Demo data is fictional. No CNICs, documents, or audio are stored.</p>
          </footer>
        </div>
      )}
    </main>
  );
}
