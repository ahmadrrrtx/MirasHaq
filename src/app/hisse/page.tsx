'use client';
// Phase-5 /hisse — the full-screen calculator (brief §1): left = family builder
// + estate inputs, right = live results (waterfall, shares, explanations).
// All math runs through the deterministic engine (src/engine/faraid.ts) — the
// renderer never invents a fraction (R4). Graph stays on device unless the user
// taps "Full report" (sessionStorage → /report) or "Send to Agent" (localStorage
// case-store → /agent).
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AgentShell } from '@/components/app-shell';
import { useLang } from '@/components/lang';
import { computeShares, heirGender } from '@/engine/faraid';
import { explainShares } from '@/engine/explain';
import type { Gender, Heir, HeirGraph, HeirRel, ReportOutput } from '@/engine/types';
import {
  REL_LIST,
  REL_LABELS,
  ASSET_TYPES,
  ASSET_LABELS,
  JURISDICTIONS,
  type AssetType
} from '@/lib/labels';
import { saveCase } from '@/lib/case-store';
import type { CaseFacts } from '@/lib/case-facts';

const ENGINE_FALLBACK = '0.1.0+islamic-utils-0.3.0';

type AssetRow = { type: AssetType; label: string; valuePkr: string };

export default function HissePage() {
  const router = useRouter();
  const { t, lang } = useLang();
  const relLabel = (rel: string) =>
    lang === 'ur' ? REL_LABELS[rel]?.urdu : REL_LABELS[rel]?.en;
  const assetLabel = (type: AssetType) =>
    lang === 'ur' ? ASSET_LABELS[type].urdu : ASSET_LABELS[type].en;

  const [gender, setGender] = useState<Gender>('M');
  const [heirs, setHeirs] = useState<Heir[]>([]);
  const [jurisdiction, setJurisdiction] = useState<HeirGraph['jurisdiction']>('PUNJAB');
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [funeral, setFuneral] = useState('');
  const [debts, setDebts] = useState('');
  const [wasiyyah, setWasiyyah] = useState('');
  const [wasiyyahToHeir, setWasiyyahToHeir] = useState(false);
  const [wasiyyahConsent, setWasiyyahConsent] = useState(false);
  const [mfloS4, setMfloS4] = useState(true); // default: law of Pakistan
  const [pickRel, setPickRel] = useState<string>('');
  const [pickAsset, setPickAsset] = useState<string>('bank');

  // hydrate a graph handed over by the agent or saved elsewhere
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('mirashaq:pending');
      if (!raw) return;
      const g = JSON.parse(raw) as HeirGraph;
      if (g?.marhum && Array.isArray(g.heirs) && g.heirs.length > 0) {
        setGender(g.marhum.gender);
        setHeirs(g.heirs);
        setJurisdiction(g.jurisdiction ?? 'PUNJAB');
        setAssets(
          (g.assets ?? []).map((a) => ({
            type: a.type as AssetType,
            label: a.label,
            valuePkr: a.valuePkr ? String(a.valuePkr) : ''
          }))
        );
        setFuneral(g.estate?.funeralPkr ? String(g.estate.funeralPkr) : '');
        setDebts(g.estate?.debtsPkr ? String(g.estate.debtsPkr) : '');
        setWasiyyah(g.estate?.wasiyyahPkr ? String(g.estate.wasiyyahPkr) : '');
        setWasiyyahToHeir(g.estate?.wasiyyahToHeir === true);
        setWasiyyahConsent(g.estate?.wasiyyahConsent === true);
        if (typeof g.mfloS4 === 'boolean') setMfloS4(g.mfloS4);
      }
    } catch { /* corrupt → start fresh */ }
    sessionStorage.removeItem('mirashaq:pending');
  }, []);

  const num = (s: string) => Number(s.replace(/[^\d.]/g, '')) || undefined;

  function buildGraph(): HeirGraph {
    return {
      marhum: { gender },
      heirs: heirs.map((h) => ({ ...h, id: h.rel })),
      assets: assets.map((a, i) => ({
        id: `a${i}`,
        type: a.type,
        label: a.label.trim() || ASSET_LABELS[a.type].en,
        valuePkr: num(a.valuePkr)
      })),
      estate: {
        funeralPkr: num(funeral),
        debtsPkr: num(debts),
        wasiyyahPkr: num(wasiyyah),
        wasiyyahToHeir,
        wasiyyahConsent
      },
      jurisdiction,
      mfloS4
    };
  }

  const graph = useMemo(buildGraph, [gender, heirs, assets, funeral, debts, wasiyyah, wasiyyahToHeir, wasiyyahConsent, jurisdiction, mfloS4]);

  const { report, error } = useMemo<{ report: ReportOutput | null; error: string | null }>(() => {
    if (graph.heirs.length === 0 || !graph.heirs.some((h) => h.alive)) {
      return { report: null, error: null };
    }
    try {
      return { report: computeShares(graph), error: null };
    } catch (e) {
      return { report: null, error: e instanceof Error ? e.message : 'compute failed' };
    }
  }, [graph]);

  const explanations = useMemo(
    () => (report ? explainShares(graph, report) : []),
    [graph, report]
  );

  const availableRels = REL_LIST.filter((r) =>
    r === 'husband' ? gender === 'F' : r === 'wife' ? gender === 'M' : true
  );

  function addHeir(rel: string) {
    if (!rel) return;
    setHeirs((prev) => {
      const found = prev.find((h) => h.rel === rel);
      if (found) return prev.map((h) => (h.rel === rel ? { ...h, count: Math.min(99, h.count + 1) } : h));
      return [...prev, { id: rel, rel: rel as HeirRel, gender: heirGender(rel as HeirRel), count: 1, alive: true }];
    });
    setPickRel('');
  }
  function setCount(rel: string, count: number) {
    setHeirs((prev) =>
      count <= 0 ? prev.filter((h) => h.rel !== rel) : prev.map((h) => (h.rel === rel ? { ...h, count } : h))
    );
  }

  const stepLabel: Record<string, string> = {
    estate: t.calc.stepEstate,
    after_funeral: t.calc.stepFuneral,
    after_debts: t.calc.stepDebts,
    wasiyyah: t.calc.stepWasiyyah,
    net: t.calc.stepNet
  };
  const warnKey: Record<string, string> = {
    wasiyyat_capped: t.calc.warnCapped,
    wasiyyat_heir_needs_consent: t.calc.warnConsent,
    funeral_over_estate: t.calc.warnFuneral,
    debts_over_estate: t.calc.warnDebts
  };
  const reasonKey = (r?: string) =>
    r === 'excluded_no_mflo' ? t.calc.reason_mflo
    : r === 'father_present' ? t.calc.reason_father
    : t.calc.reason_other;
  const xText = (code: string) => (t.calc as unknown as Record<string, string>)[`x_${code}`] ?? code;
  const pct = (f: { n: number; d: number } | null) =>
    f ? `${((f.n / f.d) * 100).toFixed(2)}%` : '—';
  const fracStr = (f: { n: number; d: number } | null) => (f ? `${f.n}/${f.d}` : '—');
  const pkr = (n: number) => n.toLocaleString('en-PK');

  function openReport() {
    sessionStorage.setItem('mirashaq:graph', JSON.stringify(graph));
    sessionStorage.removeItem('mirashaq:pending');
    router.push('/report');
  }

  function sendToAgent() {
    const g = buildGraph();
    const facts: CaseFacts = {
      deceased: { province: g.jurisdiction },
      heirs: g.heirs.map((h) => ({ rel: h.rel, count: h.count, alive: h.alive })),
      assets: g.assets.map((a) => ({ type: a.type, value: a.valuePkr })),
      dispute: null,
      documents_held: []
    };
    saveCase(facts, g);
    router.push('/agent');
  }

  const engineVersion = report?.engineVersion ?? ENGINE_FALLBACK;
  const generatedOn = new Date().toISOString().slice(0, 10);
  const aulRadd = report?.flags.aulRadd;

  const left = (
    <div className="flex flex-col gap-4 p-3 sm:p-4">
      {/* marhum */}
      <section className="rounded-xl border border-[color:var(--line)] bg-white p-3">
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{t.calc.marhum}</h2>
        <div className="flex gap-2" role="group" aria-label={t.calc.marhum}>
          {(['M', 'F'] as Gender[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGender(g)}
              aria-pressed={gender === g}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                gender === g
                  ? 'border-[#0f4c46] bg-[#0f4c46] text-white'
                  : 'border-[color:var(--line)] text-[color:var(--ink-2)] hover:border-[#0f4c46]'
              }`}
            >
              {g === 'M' ? t.calc.male : t.calc.female}
            </button>
          ))}
        </div>
      </section>

      {/* heirs */}
      <section className="rounded-xl border border-[color:var(--line)] bg-white p-3">
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{t.calc.heirsTitle}</h2>
        {heirs.length === 0 && <p className="mb-2 text-xs text-[color:var(--ink-3)]">{t.calc.empty}</p>}
        <ul className="mb-2 flex flex-col gap-1.5">
          {heirs.map((h) => (
            <li key={h.rel} className="flex items-center gap-2 rounded-lg border border-[color:var(--line)] px-2 py-1.5">
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{relLabel(h.rel)}</span>
              <button type="button" aria-label="-" className="h-7 w-7 rounded border border-[color:var(--line)] text-sm" onClick={() => setCount(h.rel, h.count - 1)}>−</button>
              <span className="w-6 text-center text-sm font-semibold tabular-nums">{h.count}</span>
              <button type="button" aria-label="+" className="h-7 w-7 rounded border border-[color:var(--line)] text-sm" onClick={() => setCount(h.rel, h.count + 1)}>+</button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <select
            aria-label={t.calc.addHeir}
            value={pickRel}
            onChange={(e) => setPickRel(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-[color:var(--line)] px-2 py-2 text-sm"
          >
            <option value="">{t.calc.addHeir}…</option>
            {availableRels
              .filter((r) => !heirs.some((h) => h.rel === r))
              .map((r) => (
                <option key={r} value={r}>{relLabel(r)}</option>
              ))}
          </select>
          <button
            type="button"
            aria-label={t.calc.addHeir}
            onClick={() => addHeir(pickRel)}
            disabled={!pickRel}
            className="rounded-lg bg-[#0f4c46] px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            +
          </button>
        </div>
      </section>

      {/* estate */}
      <section className="rounded-xl border border-[color:var(--line)] bg-white p-3">
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{t.calc.assetsTitle}</h2>
        <ul className="mb-2 flex flex-col gap-1.5">
          {assets.map((a, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm">{assetLabel(a.type)}</span>
              <input
                aria-label={t.calc.valuePh}
                inputMode="numeric"
                value={a.valuePkr}
                placeholder={t.calc.valuePh}
                onChange={(e) => setAssets((prev) => prev.map((x, j) => (j === i ? { ...x, valuePkr: e.target.value } : x)))}
                className="w-32 rounded-lg border border-[color:var(--line)] px-2 py-1.5 text-sm tabular-nums"
              />
              <button type="button" aria-label={t.calc.remove} className="h-7 w-7 rounded border border-[color:var(--line)] text-xs" onClick={() => setAssets((prev) => prev.filter((_, j) => j !== i))}>×</button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <select aria-label={t.calc.addAsset} value={pickAsset} onChange={(e) => setPickAsset(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-[color:var(--line)] px-2 py-2 text-sm">
            {ASSET_TYPES.map((a) => (
              <option key={a} value={a}>{assetLabel(a)}</option>
            ))}
          </select>
          <button
            type="button"
            aria-label={t.calc.addAsset}
            className="rounded-lg bg-[#0f4c46] px-3 py-2 text-sm font-semibold text-white"
            onClick={() => setAssets((prev) => [...prev, { type: pickAsset as AssetType, label: '', valuePkr: '' }])}
          >
            +
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label className="text-xs font-medium text-[color:var(--ink-2)]">
            {t.calc.funeral}
            <input inputMode="numeric" value={funeral} onChange={(e) => setFuneral(e.target.value)} className="mt-1 w-full rounded-lg border border-[color:var(--line)] px-2 py-1.5 text-sm tabular-nums" />
          </label>
          <label className="text-xs font-medium text-[color:var(--ink-2)]">
            {t.calc.debts}
            <input inputMode="numeric" value={debts} onChange={(e) => setDebts(e.target.value)} className="mt-1 w-full rounded-lg border border-[color:var(--line)] px-2 py-1.5 text-sm tabular-nums" />
          </label>
          <label className="text-xs font-medium text-[color:var(--ink-2)]">
            {t.calc.wasiyyah}
            <input inputMode="numeric" value={wasiyyah} onChange={(e) => setWasiyyah(e.target.value)} className="mt-1 w-full rounded-lg border border-[color:var(--line)] px-2 py-1.5 text-sm tabular-nums" />
          </label>
        </div>
        {(Number(wasiyyah.replace(/\D/g, '')) > 0) && (
          <div className="mt-2 flex flex-col gap-1 text-xs">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={wasiyyahToHeir} onChange={(e) => setWasiyyahToHeir(e.target.checked)} />
              {t.calc.wasiyyahToHeir}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={wasiyyahConsent} onChange={(e) => setWasiyyahConsent(e.target.checked)} disabled={!wasiyyahToHeir} />
              {t.calc.wasiyyahConsent}
            </label>
          </div>
        )}
      </section>

      {/* MFLO toggle */}
      <section className="rounded-xl border border-[color:var(--line)] bg-white p-3">
        <h2 className="mb-1 text-xs font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{t.calc.mfloTitle}</h2>
        <div className="flex gap-2" role="group" aria-label={t.calc.mfloTitle}>
          <button
            type="button"
            onClick={() => setMfloS4(true)}
            aria-pressed={mfloS4}
            className={`flex-1 rounded-lg border px-2 py-2 text-xs font-semibold ${mfloS4 ? 'border-[#0f4c46] bg-[#0f4c46] text-white' : 'border-[color:var(--line)]'}`}
          >
            {t.calc.mfloOn}
          </button>
          <button
            type="button"
            onClick={() => setMfloS4(false)}
            aria-pressed={!mfloS4}
            className={`flex-1 rounded-lg border px-2 py-2 text-xs font-semibold ${!mfloS4 ? 'border-[#8a5a00] bg-[#8a5a00] text-white' : 'border-[color:var(--line)]'}`}
          >
            {t.calc.mfloOff}
          </button>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[color:var(--ink-2)]">{t.calc.mfloBody}</p>
      </section>

      {/* jurisdiction + honesty */}
      <section className="rounded-xl border border-[color:var(--line)] bg-white p-3">
        <label className="text-xs font-medium text-[color:var(--ink-2)]">
          {t.calc.jurisdiction}
          <select value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value as HeirGraph['jurisdiction'])} className="mt-1 w-full rounded-lg border border-[color:var(--line)] px-2 py-2 text-sm">
            {JURISDICTIONS.map((j) => (
              <option key={j.id} value={j.id}>{lang === 'ur' ? j.ur : lang === 'roman' ? j.roman : j.en}</option>
            ))}
          </select>
        </label>
        <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-2.5">
          <p className="text-xs font-bold text-amber-900">{t.calc.honestyTitle}</p>
          <p className="mt-1 text-xs leading-relaxed text-amber-900">{t.calc.honestyBody}</p>
        </div>
      </section>

      {/* actions */}
      <div className="flex flex-col gap-2 pb-2">
        <button type="button" onClick={openReport} disabled={!report} className="rounded-xl bg-[#0f4c46] px-4 py-3 text-sm font-bold text-white disabled:opacity-40">
          {t.calc.fullReport}
        </button>
        <button type="button" onClick={sendToAgent} disabled={!report} className="rounded-xl border border-[#0f4c46] px-4 py-3 text-sm font-bold text-[#0f4c46] disabled:opacity-40">
          {t.calc.sendAgent}
        </button>
        <button type="button" onClick={() => window.print()} disabled={!report} className="rounded-xl border border-[color:var(--line)] px-4 py-3 text-sm font-semibold disabled:opacity-40">
          {t.calc.print}
        </button>
      </div>
    </div>
  );

  const right = (
    <div className="flex flex-col gap-4 p-3 sm:p-4">
      {!report && (
        <div className="rounded-xl border border-[color:var(--line)] bg-white p-6 text-center text-sm text-[color:var(--ink-2)]">
          {error ? t.calc.invalid : t.calc.empty}
        </div>
      )}

      {report && (
        <>
          {/* waterfall */}
          <section className="rounded-xl border border-[color:var(--line)] bg-white p-3 sm:p-4">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold text-[color:var(--brand-navy)]">{t.calc.waterfall}</h2>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#0f766e]">{t.calc.live}</span>
            </div>
            <ol className="flex flex-col gap-1.5">
              {report.waterfall?.steps.map((s) => (
                <li key={s.key} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-lg bg-[color:var(--brand-paper)] px-3 py-2">
                  <span className="text-sm font-semibold">{stepLabel[s.key] ?? s.key}</span>
                  <span className="text-sm font-bold tabular-nums">{pkr(s.valuePkr)}</span>
                  <span className="w-full font-mono text-[11px] text-[color:var(--ink-3)] sm:w-auto sm:flex-1 sm:text-right">{s.arithmetic}</span>
                </li>
              ))}
            </ol>
            {report.waterfall && report.waterfall.warnings.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1">
                {report.waterfall.warnings.map((w) => (
                  <li key={w.code} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
                    {warnKey[w.code] ?? w.code}
                    {w.params.capPkr !== undefined && ` — ${t.calc.cap} ${pkr(w.params.capPkr)} · ${t.calc.applied} ${pkr(report.waterfall!.wasiyyah.appliedPkr)}`}
                  </li>
                ))}
              </ul>
            )}
            {report.waterfall && report.waterfall.wasiyyah.requestedPkr > 0 && (
              <p className="mt-2 text-xs text-[color:var(--ink-2)]">
                {t.calc.requested} {pkr(report.waterfall.wasiyyah.requestedPkr)} · {t.calc.cap} {pkr(report.waterfall.wasiyyah.capPkr)} · {t.calc.applied} {pkr(report.waterfall.wasiyyah.appliedPkr)}
              </p>
            )}
          </section>

          {/* aul/radd banner */}
          {aulRadd && (
            <section className={`rounded-xl border p-3 sm:p-4 ${aulRadd.startsWith('aul') ? 'border-sky-300 bg-sky-50' : 'border-teal-300 bg-teal-50'}`}>
              <h2 className="text-sm font-bold">{aulRadd.startsWith('aul') ? t.calc.aul : t.calc.radd} ({aulRadd})</h2>
              <p className="mt-1 text-xs leading-relaxed text-[color:var(--ink-2)]">{t.calc.aulRaddBody}</p>
            </section>
          )}

          {/* shares */}
          <section className="rounded-xl border border-[color:var(--line)] bg-white p-3 sm:p-4">
            <h2 className="mb-2 text-sm font-bold text-[color:var(--brand-navy)]">{t.calc.shares}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[color:var(--line)] text-left text-xs text-[color:var(--ink-3)]">
                    <th className="py-1.5 pr-2 font-semibold">{t.calc.colHeir}</th>
                    <th className="py-1.5 pr-2 text-right font-semibold">{t.calc.colFraction}</th>
                    <th className="py-1.5 pr-2 text-right font-semibold">{t.calc.colPercent}</th>
                    <th className="py-1.5 text-right font-semibold">{t.calc.colAmount}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.heirEntries.map((e) => (
                    <tr key={e.heirId} className={`border-b border-[color:var(--line)]/50 ${e.blocked ? 'text-[color:var(--ink-3)]' : ''}`}>
                      <td className="py-2 pr-2">
                        <span className="font-medium">{relLabel(e.heirId)}</span>
                        {e.count > 1 && <span className="text-xs text-[color:var(--ink-3)]"> ×{e.count}</span>}
                        {e.mfloNote && <span className="ml-1.5 rounded bg-teal-50 px-1 py-0.5 text-[10px] font-semibold text-teal-800">MFLO s.4</span>}
                        {e.blocked && (
                          <span className="mt-0.5 block text-[11px] text-amber-800">{t.calc.blockedLabel}: {reasonKey(e.blockReason)}</span>
                        )}
                      </td>
                      <td className="py-2 pr-2 text-right font-mono tabular-nums">{e.blocked ? '—' : fracStr(e.finalShare)}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{e.blocked ? '—' : pct(e.finalShare)}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">{e.blocked ? '—' : pkr(e.familyTotalPkr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* explanations */}
          <section className="rounded-xl border border-[color:var(--line)] bg-white p-3 sm:p-4">
            <h2 className="mb-2 text-sm font-bold text-[color:var(--brand-navy)]">{t.calc.explanations}</h2>
            <ul className="flex flex-col gap-2">
              {explanations.map((e) => (
                <li key={e.heirId} className={`rounded-lg border px-3 py-2 text-xs ${e.blocked ? 'border-amber-200 bg-amber-50' : 'border-[color:var(--line)]'}`}>
                  <span className="font-bold">{relLabel(e.heirId)}{e.blocked ? ` — ${t.calc.blockedLabel}` : ''}: </span>
                  <span>{xText(e.code)}</span>
                  <span className="mt-0.5 block font-mono text-[10px] text-[color:var(--ink-3)]">{t.calc.cite}: {e.citation}</span>
                </li>
              ))}
            </ul>
          </section>

          <p className="pb-4 text-[11px] leading-relaxed text-[color:var(--ink-3)]">
            {t.calc.engine} {engineVersion} · {t.calc.generated} {generatedOn} · {t.calc.disclaimer}
          </p>
        </>
      )}
    </div>
  );

  const printSheets = report && (
    <div className="print-only">
      {/* Sheet 1 — waterfall + shares */}
      <section className="print-page">
        <header className="mb-3 flex items-baseline justify-between">
          <h1 className="text-lg font-bold">{t.calc.sheetTitle} — {t.calc.sheet1}</h1>
          <span className="text-xs">{t.calc.generated} {generatedOn}</span>
        </header>
        <h2 className="mb-1 text-sm font-bold">{t.calc.waterfall}</h2>
        <table className="mb-3 w-full text-xs">
          <tbody>
            {report.waterfall?.steps.map((s) => (
              <tr key={s.key}>
                <td className="py-1 pr-3 font-semibold">{stepLabel[s.key] ?? s.key}</td>
                <td className="py-1 pr-3 font-mono">{s.arithmetic}</td>
                <td className="py-1 text-right font-bold tabular-nums">{pkr(s.valuePkr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {report.waterfall && report.waterfall.warnings.length > 0 && (
          <ul className="mb-3 text-xs">
            {report.waterfall.warnings.map((w) => (
              <li key={w.code}>• {warnKey[w.code] ?? w.code}</li>
            ))}
          </ul>
        )}
        <h2 className="mb-1 text-sm font-bold">{t.calc.shares}</h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b">
              <th className="py-1 text-left">{t.calc.colHeir}</th>
              <th className="py-1 text-right">{t.calc.colFraction}</th>
              <th className="py-1 text-right">{t.calc.colPercent}</th>
              <th className="py-1 text-right">{t.calc.colAmount}</th>
            </tr>
          </thead>
          <tbody>
            {report.heirEntries.map((e) => (
              <tr key={e.heirId} className="border-b border-black/10">
                <td className="py-1">{relLabel(e.heirId)}{e.count > 1 ? ` ×${e.count}` : ''}{e.blocked ? ` — ${t.calc.blockedLabel} (${reasonKey(e.blockReason)})` : ''}</td>
                <td className="py-1 text-right font-mono">{e.blocked ? '—' : fracStr(e.finalShare)}</td>
                <td className="py-1 text-right">{e.blocked ? '—' : pct(e.finalShare)}</td>
                <td className="py-1 text-right font-semibold tabular-nums">{e.blocked ? '—' : pkr(e.familyTotalPkr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <footer className="mt-4 text-[10px]">
          {t.calc.engine} {engineVersion} · {t.calc.generated} {generatedOn}
        </footer>
      </section>

      {/* Sheet 2 — reasons, sources, disclaimer */}
      <section className="print-page">
        <header className="mb-3">
          <h1 className="text-lg font-bold">{t.calc.sheetTitle} — {t.calc.sheet2}</h1>
        </header>
        <h2 className="mb-1 text-sm font-bold">{t.calc.explanations}</h2>
        <ul className="mb-3 text-xs">
          {explanations.map((e) => (
            <li key={e.heirId} className="mb-1.5">
              <strong>{relLabel(e.heirId)}{e.blocked ? ` (${t.calc.blockedLabel})` : ''}:</strong> {xText(e.code)}
              <span className="block font-mono text-[10px] text-gray-600">{t.calc.cite}: {e.citation}</span>
            </li>
          ))}
        </ul>
        <p className="mb-2 text-xs"><strong>{t.calc.mfloTitle}:</strong> {mfloS4 ? t.calc.mfloOn : t.calc.mfloOff} — {t.calc.mfloBody}</p>
        <p className="mb-2 text-xs"><strong>{t.calc.honestyTitle}:</strong> {t.calc.honestyBody}</p>
        {aulRadd && <p className="mb-2 text-xs"><strong>{aulRadd.startsWith('aul') ? t.calc.aul : t.calc.radd}:</strong> {t.calc.aulRaddBody}</p>}
        <footer className="mt-6 border-t border-black/20 pt-2 text-[10px]">
          {t.calc.engine} {engineVersion} · {t.calc.generated} {generatedOn} · {t.calc.disclaimer}
        </footer>
      </section>
    </div>
  );

  return (
    <AgentShell caseTitle={t.calc.title} engineVersion={engineVersion} backHref="/">
      <h1 className="sr-only">{t.calc.title}</h1>
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:overflow-hidden">
        <div className="screen-only border-b border-[color:var(--line)] lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div className="no-print">{left}</div>
        </div>
        <div className="screen-only lg:overflow-y-auto">
          <div className="no-print">{right}</div>
        </div>
        {printSheets}
      </div>
    </AgentShell>
  );
}
