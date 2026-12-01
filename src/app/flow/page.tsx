'use client';
// MirasHaq guided 5-step flow (design-spec §2): Home → Marhum → Waris → Maal → Report.
// Confirmation gate before compute. Graph stored locally (sessionStorage) — never uploaded
// until the user taps "Report dekhein" (then only the report request leaves the device).
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Shell } from '@/components/shell';
import { useLang } from '@/components/lang';
import type { Gender, Heir, HeirGraph, HeirRel } from '@/engine/types';
import { REL_LIST, REL_LABELS, ASSET_TYPES, ASSET_LABELS, JURISDICTIONS, type AssetType } from '@/lib/labels';

type Step = 0 | 1 | 2 | 3;
type SavedCase = { id: string; name: string; savedAt: string; graph: HeirGraph };
export default function FlowPage() {
  const router = useRouter();
  const { t, lang } = useLang();
  const STEP_NAMES = t.flow.steps;
  const relLabel = (rel: string) => (lang === 'ur' ? REL_LABELS[rel].urdu : REL_LABELS[rel].en);
  const assetLabel = (type: AssetType) => (lang === 'ur' ? ASSET_LABELS[type].urdu : ASSET_LABELS[type].en);
  const [step, setStep] = useState<Step>(0);
  const [gender, setGender] = useState<Gender>('M');
  const [heirs, setHeirs] = useState<Heir[]>([]);
  const [jurisdiction, setJurisdiction] = useState<HeirGraph['jurisdiction']>('PUNJAB');
  const [assets, setAssets] = useState<{ type: AssetType; label: string; valuePkr: string }[]>([]);
  const [debts, setDebts] = useState('');
  const [wasiyyah, setWasiyyah] = useState('');
  const [caseName, setCaseName] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // hydrate a graph handed over by voice/parse or a saved case
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('mirashaq:pending');
      if (!raw) return;
      const g = JSON.parse(raw) as HeirGraph;
      if (g?.marhum && Array.isArray(g.heirs)) {
        setGender(g.marhum.gender);
        setHeirs(g.heirs);
        setJurisdiction(g.jurisdiction ?? 'PUNJAB');
        setAssets((g.assets ?? []).map((a) => ({ type: a.type as AssetType, label: a.label, valuePkr: a.valuePkr ? String(a.valuePkr) : '' })));
        setDebts(g.estate?.debtsPkr ? String(g.estate.debtsPkr) : '');
        setWasiyyah(g.estate?.wasiyyahPkr ? String(g.estate.wasiyyahPkr) : '');
        setStep(3);
      }
    } catch { /* corrupt → start fresh */ }
    sessionStorage.removeItem('mirashaq:pending');
  }, []);

  // wife/husband are gender-gated by the marhum
  const availableRels = useMemo(
    () => REL_LIST.filter((r) => (r === 'husband' ? gender === 'F' : r === 'wife' ? gender === 'M' : true)),
    [gender]
  );

  function addHeir(rel: HeirRel) {
    setHeirs((prev) => {
      const found = prev.find((h) => h.rel === rel);
      if (found) return prev.map((h) => (h.rel === rel ? { ...h, count: Math.min(99, h.count + 1) } : h));
      return [...prev, { id: rel, rel, gender: ['wife', 'daughter', 'mother', 'grandmother', 'full_sister', 'paternal_sister', 'maternal_sister'].includes(rel) ? 'F' : 'M', count: 1, alive: true }];
    });
  }
  function setCount(rel: string, count: number) {
    setHeirs((prev) => (count <= 0 ? prev.filter((h) => h.rel !== rel) : prev.map((h) => (h.rel === rel ? { ...h, count } : h))));
  }
  function toggleAlive(rel: string) {
    setHeirs((prev) => prev.map((h) => (h.rel === rel ? { ...h, alive: !h.alive } : h)));
  }

  function buildGraph(): HeirGraph {
    return {
      marhum: { gender },
      heirs: heirs.map((h) => ({ ...h, id: h.rel })),
      assets: assets.map((a, i) => ({
        id: `a${i}`,
        type: a.type,
        label: a.label.trim() || ASSET_LABELS[a.type].en,
        valuePkr: a.valuePkr ? Number(a.valuePkr.replace(/[^\d.]/g, '')) || undefined : undefined
      })),
      estate: {
        debtsPkr: debts ? Number(debts.replace(/[^\d.]/g, '')) || undefined : undefined,
        wasiyyahPkr: wasiyyah ? Number(wasiyyah.replace(/[^\d.]/g, '')) || undefined : undefined
      },
      jurisdiction
    };
  }

  function compute() {
    sessionStorage.setItem('mirashaq:graph', JSON.stringify(buildGraph()));
    sessionStorage.removeItem('mirashaq:pending');
    router.push('/report');
  }

  function saveCase() {
    try {
      const list = JSON.parse(localStorage.getItem('mirashaq:cases') ?? '[]') as SavedCase[];
      const entry: SavedCase = {
        id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `c${Date.now()}`,
        name: caseName.trim() || `Case ${new Date().toLocaleDateString()}`,
        savedAt: new Date().toISOString(),
        graph: buildGraph()
      };
      localStorage.setItem('mirashaq:cases', JSON.stringify([entry, ...list].slice(0, 20)));
      setSavedMsg('Saved on this device ✓');
    } catch {
      setSavedMsg('Save failed (storage full?)');
    }
  }

  const canNext = step === 1 ? heirs.some((h) => h.alive) : true;

  return (
    <Shell crumbs={[{ label: t.shell.home, href: '/' }, { label: t.flow.crumbCalc }]}>
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <header className="flex items-center gap-3">
        <Image src="/icon-192.png" alt="" width={36} height={36} />
        <h1 className="flex-1 text-lg font-semibold">{t.flow.title}</h1>
        <Link href="/" className="text-sm text-[#0f766e] hover:underline">{t.flow.homeLink}</Link>
      </header>

      {/* progress */}
      <ol className="mt-4 flex items-center gap-1" aria-label="Progress">
        {STEP_NAMES.map((n, i) => (
          <li key={n} className="flex flex-1 items-center gap-1">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                i < step ? 'bg-[#0f766e] text-white' : i === step ? 'bg-[#0f766e] text-white ring-2 ring-teal-200' : 'bg-gray-100 text-gray-500'
              }`}
            >
              {i < step ? '✓' : i + 1}
            </span>
            <span className={`hidden text-xs sm:block ${i === step ? 'font-medium text-[#1a1a1a]' : 'text-gray-400'}`}>{n}</span>
            {i < STEP_NAMES.length - 1 && <span className="h-px flex-1 bg-gray-200" />}
          </li>
        ))}
      </ol>

      <div className="mt-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        {/* agent identity row — makes the AI agent visible on every step */}
        <div className="mb-4 flex items-center gap-2 border-b border-gray-100 pb-3">
          <Image src="/icon-192.png" alt="" width={28} height={28} className="h-7 w-7 rounded-lg" />
          <span className="text-xs font-semibold uppercase tracking-wide text-[#0f766e]">{t.flow.agentBadge}</span>
          <span className="ms-auto inline-flex h-2.5 w-2.5 rounded-full bg-green-500" aria-hidden="true" />
        </div>
        {/* STEP 0 — MARHUM */}
        {step === 0 && (
          <div>
            <div className="inline-block max-w-full rounded-2xl rounded-ss-sm bg-gray-100 px-4 py-3">
              <h2 className="text-base font-semibold text-gray-900">{t.flow.marhumTitle}</h2>
              <p className="mt-0.5 text-sm text-gray-600">{t.flow.marhumSub}</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {([['M', t.flow.male, lang === 'ur' ? 'مرحوم (نر)' : 'مرحوم (male)'], ['F', t.flow.female, lang === 'ur' ? 'مرحومہ (مونث)' : 'مرحومہ (female)']] as const).map(([g, en, ur]) => (
                <button
                  key={g}
                  onClick={() => { setGender(g); setHeirs((prev) => prev.filter((h) => !(g === 'M' && h.rel === 'husband') && !(g === 'F' && h.rel === 'wife'))); }}
                  className={`rounded-xl border-2 p-4 text-left transition ${
                    gender === g ? 'border-[#0f766e] bg-teal-50' : 'border-gray-200 hover:border-teal-300'
                  }`}
                >
                  <span className="block font-medium">{en}</span>
                  <span className="block text-sm text-gray-500">{ur}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 1 — WARIS */}
        {step === 1 && (
          <div>
            <div className="inline-block max-w-full rounded-2xl rounded-ss-sm bg-gray-100 px-4 py-3">
              <h2 className="text-base font-semibold text-gray-900">{t.flow.warisTitle}</h2>
              <p className="mt-0.5 text-sm text-gray-600">{t.flow.warisSub}</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {availableRels.map((rel) => {
                const sel = heirs.find((h) => h.rel === rel);
                return (
                  <button
                    key={rel}
                    onClick={() => addHeir(rel)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                      sel ? 'border-[#0f766e] bg-teal-50' : 'border-gray-200 hover:border-teal-300'
                    }`}
                  >
                    <span className="block text-sm font-medium">{lang === 'ur' ? REL_LABELS[rel].urdu : REL_LABELS[rel].en}</span>
                    <span className="block text-xs text-gray-500">{lang === 'ur' ? REL_LABELS[rel].en : `${REL_LABELS[rel].roman} · ${REL_LABELS[rel].urdu}`}</span>
                  </button>
                );
              })}
            </div>

            {heirs.length > 0 && (
              <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
                {heirs.map((h) => (
                  <li key={h.rel} className="flex items-center gap-2 px-3 py-2.5 text-sm">
                    <span className="flex-1 font-medium">{relLabel(h.rel)}</span>
                    <button onClick={() => setCount(h.rel, h.count - 1)} className="h-8 w-8 rounded-lg border border-gray-200 hover:bg-gray-50" aria-label={`decrease ${h.rel}`}>−</button>
                    <span className="w-6 text-center font-mono">{h.count}</span>
                    <button onClick={() => setCount(h.rel, h.count + 1)} className="h-8 w-8 rounded-lg border border-gray-200 hover:bg-gray-50" aria-label={`increase ${h.rel}`}>+</button>
                    <button
                      onClick={() => toggleAlive(h.rel)}
                      className={`rounded-full border px-2.5 py-1 text-xs ${h.alive ? 'border-teal-300 bg-teal-50 text-teal-800' : 'border-gray-300 bg-gray-100 text-gray-500 line-through'}`}
                    >
                      {h.alive ? t.flow.alive : t.flow.dead}
                    </button>
                    <button onClick={() => setCount(h.rel, 0)} className="text-xs text-red-500 hover:underline" aria-label={`remove ${h.rel}`}>✕</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* STEP 2 — MAAL */}
        {step === 2 && (
          <div>
            <div className="inline-block max-w-full rounded-2xl rounded-ss-sm bg-gray-100 px-4 py-3">
              <h2 className="text-base font-semibold text-gray-900">{t.flow.maalTitle}</h2>
              <p className="mt-0.5 text-sm text-gray-600">{t.flow.maalSub}</p>
            </div>

            <label className="mt-4 block text-sm font-medium">{t.flow.jurisdiction}</label>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {JURISDICTIONS.map((j) => (
                <button
                  key={j.id}
                  onClick={() => setJurisdiction(j.id)}
                  className={`rounded-xl border-2 px-2 py-2.5 text-sm transition ${jurisdiction === j.id ? 'border-[#0f766e] bg-teal-50 font-medium' : 'border-gray-200 hover:border-teal-300'}`}
                >
                  {lang === 'ur' ? j.ur : j.en}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-2">
              {assets.map((a, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 p-2.5">
                  <select
                    value={a.type}
                    onChange={(e) => setAssets((prev) => prev.map((x, j) => (j === i ? { ...x, type: e.target.value as AssetType } : x)))}
                    className="rounded-lg border border-gray-200 px-2 py-2 text-sm"
                    aria-label="asset type"
                  >
                    {ASSET_TYPES.map((at) => <option key={at} value={at}>{assetLabel(at)}</option>)}
                  </select>
                  <input
                    value={a.label}
                    onChange={(e) => setAssets((prev) => prev.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    placeholder={t.flow.assetPh}
                    className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  />
                  <input
                    value={a.valuePkr}
                    onChange={(e) => setAssets((prev) => prev.map((x, j) => (j === i ? { ...x, valuePkr: e.target.value } : x)))}
                    placeholder="PKR"
                    inputMode="numeric"
                    className="w-28 rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  />
                  <button onClick={() => setAssets((prev) => prev.filter((_, j) => j !== i))} className="text-red-500 hover:text-red-600" aria-label="remove asset">✕</button>
                </div>
              ))}
              <button
                onClick={() => setAssets((prev) => [...prev, { type: 'bank', label: '', valuePkr: '' }])}
                className="w-full rounded-xl border-2 border-dashed border-gray-300 py-2.5 text-sm text-gray-600 hover:border-teal-400 hover:text-teal-700"
              >
                {t.flow.addAsset}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="text-sm">
                <span className="font-medium">{t.flow.debts}</span>
                <input value={debts} onChange={(e) => setDebts(e.target.value)} inputMode="numeric" placeholder="0" className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
              </label>
              <label className="text-sm">
                <span className="font-medium">{t.flow.wasiyyah}</span>
                <input value={wasiyyah} onChange={(e) => setWasiyyah(e.target.value)} inputMode="numeric" placeholder="0" className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
              </label>
            </div>
          </div>
        )}

        {/* STEP 3 — CONFIRM (design-spec confirmation gate) */}
        {step === 3 && (
          <div>
            <div className="inline-block rounded-2xl rounded-ss-sm bg-gray-100 px-4 py-3">
              <h2 className="text-base font-semibold text-gray-900">{t.flow.confirmTitle}</h2>
            </div>
            <div className="mt-4 rounded-xl bg-gray-50 p-4 text-sm">
              <p><strong>{t.flow.cMarhum}:</strong> {gender === 'M' ? (lang === 'ur' ? 'نر' : 'male') : (lang === 'ur' ? 'مونث' : 'female')} · <strong>{t.flow.cJur}:</strong> {jurisdiction}</p>
              <p className="mt-1.5"><strong>{t.flow.cWaris}:</strong> {heirs.filter((h) => h.alive).map((h) => `${relLabel(h.rel)}${h.count > 1 ? ` ×${h.count}` : ''}${h.alive ? '' : ` (${t.flow.dead})`}`).join(', ') || '—'}</p>
              <p className="mt-1.5"><strong>{t.flow.cMaal}:</strong> {assets.length ? assets.map((a) => `${a.label || assetLabel(a.type)}${a.valuePkr ? ` (PKR ${a.valuePkr})` : ''}`).join(' · ') : t.flow.noAsset}</p>
              {(debts || wasiyyah) && (
                <p className="mt-1.5"><strong>{t.flow.cDebts}:</strong> {debts || '0'} · <strong>Wasiyyah:</strong> {wasiyyah || '0'}</p>
              )}
            </div>
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
              {lang === 'ur' ? t.flow.confirmNoticeUr : 'Educational guidance only — not legal advice. Your data stays on this device until you tap compute.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                value={caseName}
                onChange={(e) => setCaseName(e.target.value)}
                placeholder={t.flow.casePh}
                className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm"
              />
              <button onClick={saveCase} className="rounded-lg border border-[#0f766e] px-4 py-2 text-sm font-medium text-[#0f766e] hover:bg-teal-50">
                {t.flow.save}
              </button>
            </div>
            {savedMsg && (
              <p role="status" aria-live="polite" className="mt-1.5 text-xs text-teal-700">
                {savedMsg}
              </p>
            )}
          </div>
        )}
      </div>

      {/* nav */}
      <div className="mt-4 flex items-center gap-3">
        {step > 0 && (
          <button onClick={() => setStep((s) => (s - 1) as Step)} className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium hover:bg-gray-50">
            {t.flow.back}
          </button>
        )}
        <button
          disabled={!canNext}
          onClick={() => (step === 3 ? compute() : setStep((s) => (s + 1) as Step))}
          className="flex-1 rounded-xl bg-[#0f766e] px-5 py-3 font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {step === 3 ? t.flow.reportCta : step === 1 && heirs.length === 0 ? t.flow.needHeir : t.flow.next}
        </button>
      </div>
      <p className="mt-6 pb-6 text-center text-xs text-gray-400">
        {t.flow.noCnic} <Link href="/" className="underline">{t.flow.homeLink}</Link>
      </p>
    </div>
    </Shell>
  );
}
