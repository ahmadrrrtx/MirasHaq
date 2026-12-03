'use client';

// /hisse-agent — guided property-action agent (plan-agent-product §5).
// Interview → deterministic engine shares → laws/steps → Action Document saved
// as an artifact. Engine math stays client-side pure (src/engine/faraid.ts);
// no LLM needed for the document — deterministic, testable, offline-safe.

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/shell';
import { useLang } from '@/components/lang';
import { computeShares } from '@/engine/faraid';
import type { HeirGraph, HeirRel, ReportOutput } from '@/engine/types';
import { DocCard } from '@/components/doc-card';
import { loadArtifacts, addArtifact, type Artifact } from '@/lib/artifacts';
import flowsPkg from '@k/agent-flows.json';
import appsPkg from '@k/applications.json';

type Goal = 0 | 1 | 2 | 3 | 4;
type Docs = string[];

const RELS: HeirRel[] = ['wife', 'husband', 'son', 'daughter', 'father', 'mother', 'full_brother', 'full_sister'];

const REL_L: Record<'en' | 'ur' | 'roman', Record<string, string>> = {
  en: { wife: 'Wife', husband: 'Husband', son: 'Son', daughter: 'Daughter', father: 'Father', mother: 'Mother', full_brother: 'Full brother', full_sister: 'Full sister' },
  ur: { wife: 'بیوی', husband: 'شوہر', son: 'بیٹا', daughter: 'بیٹی', father: 'والد', mother: 'والدہ', full_brother: 'پورا بھائی', full_sister: 'پوری بہن' },
  roman: { wife: 'Biwi', husband: 'Shohar', son: 'Beta', daughter: 'Beti', father: 'Walid', mother: 'Walida', full_brother: 'Poora bhai', full_sister: 'Poori behen' }
};

const flows = (flowsPkg as { flows: Array<{ id: string; steps: Array<{ en: string; ur: string; sourceId?: string }> }> }).flows;
const kinds = (appsPkg as { kinds: Array<{ id: string; title: { en: string; ur: string }; sections: Array<{ heading: { en: string; ur: string }; body: { en: string; ur: string } }> }> }).kinds;

export default function HisseAgentPage() {
  const { t, lang } = useLang();
  const L = lang === 'ur' ? 'ur' : 'en'; // knowledge content is en/ur (roman UI chrome stays roman)
  const rl = REL_L[lang === 'ur' ? 'ur' : lang === 'roman' ? 'roman' : 'en'];

  const [goal, setGoal] = useState<Goal | null>(null);
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState<'M' | 'F' | null>(null);
  const [province, setProvince] = useState<string | null>(null);
  const [holders, setHolders] = useState<string | null>(null);
  const [heirs, setHeirs] = useState<Partial<Record<HeirRel, number>>>({});
  const [docs, setDocs] = useState<Docs>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [phase, setPhase] = useState<'interview' | 'building' | 'done'>('interview');
  const [report, setReport] = useState<ReportOutput | null>(null);
  const [doc, setDoc] = useState<string | null>(null);
  const [saved, setSaved] = useState<Artifact | null>(null);
  const [err, setErr] = useState('');

  const tH = t.hisse;
  const n = 6;
  const questions = [tH.qMarhum, tH.qProvince, tH.qHolders, tH.qHeirs, tH.qDocs, tH.qNotice];

  const heirList = useMemo(
    () => Object.entries(heirs).filter(([, c]) => (c ?? 0) > 0) as [HeirRel, number][],
    [heirs]
  );

  function canNext(): boolean {
    if (step === 0) return gender !== null;
    if (step === 1) return province !== null;
    if (step === 2) return holders !== null;
    if (step === 3) return heirList.length > 0;
    if (step === 4) return docs.length > 0;
    return notice !== null;
  }

  function build(): void {
    setPhase('building');
    setErr('');
    // let the spinner paint before the sync engine call
    setTimeout(() => {
      try {
        const graph: HeirGraph = {
          marhum: { gender: gender ?? 'M' },
          heirs: heirList.map(([rel, count], i) => ({ id: `h${i}`, rel, gender: (rel === 'wife' || rel === 'daughter' || rel === 'mother' || rel === 'full_sister') ? 'F' as const : 'M' as const, count, alive: true })),
          assets: [{ id: 'p1', type: 'other', label: 'Property' }],
          estate: {},
          jurisdiction: province === 'Sindh' ? 'SINDH' : province === 'KPK' ? 'KPK' : province === 'ICT' ? 'ICT' : 'PUNJAB'
        };
        const out = computeShares(graph);
        setReport(out);
        setDoc(composeDoc(graph, out));
        setPhase('done');
      } catch (e) {
        setErr(e instanceof Error && e.message ? e.message : 'engine error');
        setPhase('interview');
      }
    }, 350);
  }

  function composeDoc(graph: HeirGraph, out: ReportOutput): string {
    const date = new Date().toISOString().slice(0, 10);
    const lines: string[] = [];
    lines.push(`# ${tH.title} — ${tH.kicker}`);
    lines.push(`${date} · ${lang.toUpperCase()} · engine ${out.engineVersion}`);
    lines.push('');

    // 1 · shares (engine)
    lines.push(`## 1 · ${tH.secShare}`);
    for (const s of out.shares) {
      const h = graph.heirs.find((x) => x.id === s.heirId);
      const label = h ? rl[h.rel] ?? h.rel : s.heirId;
      const val = s.fraction ? `${s.fraction.n}/${s.fraction.d}` : s.asaba ? 'asaba (residue)' : '—';
      lines.push(`• ${label}: ${val}`);
    }
    if (out.flags.aulRadd) lines.push(`• ${out.flags.aulRadd}`);
    lines.push('');

    // 2 · plan (from bundled flow — the staged recovery/succession route)
    // goal: 0-2 recovery · 3 calculate only (no plan) · 4 missing papers → succession
    const flowId = goal === 4 ? 'succession_certificate_punjab'
      : goal === 3 ? null
      : 'property_recovery_cohair';
    const flow = flowId ? flows.find((f) => f.id === flowId) : undefined;
    if (flow) {
      lines.push(`## 2 · ${tH.secPlan}`);
      flow.steps.forEach((s, i) => {
        const body = L === 'ur' ? s.ur : s.en;
        lines.push(`${i + 1}. ${body}${s.sourceId ? ` [${s.sourceId}]` : ''}`);
      });
      lines.push('');
    }

    // 3 · papers
    lines.push(`## ${flow ? '3' : '2'} · ${tH.secPapers}`);
    const base = ['FRC (NADRA)', L === 'ur' ? 'وفات کا سرٹیفکیٹ' : 'Death certificate'];
    const docLabels: Record<string, string> = { FRC: 'FRC', FARD: L === 'ur' ? 'فرد / انتقال' : 'Fard / intiqal', DEATH: L === 'ur' ? 'وفات کا سرٹیفکیٹ' : 'Death certificate', REGISTRY: L === 'ur' ? 'رجسٹری / ٹائٹل' : 'Registry / title' };
    for (const d of base) lines.push(`□ ${d}`);
    for (const d of docs) lines.push(`□ ${docLabels[d] ?? d}`);
    lines.push('');

    // 4 · ready drafts (bundled application templates with [___] slots)
    const kindId = goal === 4 ? 'nadra_schedule1_authorization' : goal === 3 ? null : 'partition_demand_notice';
    const kind = kindId ? kinds.find((k) => k.id === kindId) : undefined;
    if (kind) {
      lines.push(`## ${flow ? '4' : '3'} · ${tH.secDrafts} — ${L === 'ur' ? kind.title.ur : kind.title.en}`);
      for (const s of kind.sections) {
        lines.push(`### ${L === 'ur' ? s.heading.ur : s.heading.en}`);
        lines.push(L === 'ur' ? s.body.ur : s.body.en);
        lines.push('');
      }
    }

    // 5 · help & sources
    lines.push(`## ${flow ? '5' : '4'} · ${tH.secHelp}`);
    lines.push(L === 'ur' ? 'حقوق: /rights · ماخذ: /sources · ہدایت: /guides' : 'Rights: /rights · Sources: /sources · Guides: /guides');
    lines.push('');
    lines.push(`— ${tH.disclaim}`);
    return lines.join('\n');
  }

  function saveDoc(): void {
    if (!doc) return;
    const list = addArtifact(loadArtifacts(), { title: `${tH.title} · ${new Date().toISOString().slice(0, 10)}`, kind: 'action-doc', body: doc });
    setSaved(list[0] ?? null);
  }

  function reset(): void {
    setGoal(null); setStep(0); setGender(null); setProvince(null); setHolders(null);
    setHeirs({}); setDocs([]); setNotice(null); setPhase('interview');
    setReport(null); setDoc(null); setSaved(null); setErr('');
  }

  const chip = (active: boolean) =>
    `rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
      active
        ? 'border-[#0f4c46] bg-[#0f4c46] text-white'
        : 'border-[color:var(--line)] bg-white text-[color:var(--ink)] hover:border-[#0f4c46]'
    }`;

  return (
    <Shell>
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#0f766e]">{tH.kicker}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[color:var(--brand-navy)] sm:text-3xl">{tH.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[color:var(--ink-2)]">{tH.sub}</p>

        {phase === 'interview' && goal === null && (
          <div className="mt-6">
            <h2 className="mb-3 text-sm font-bold text-[color:var(--brand-navy)]">{tH.goalTitle}</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {tH.goals.map((g, i) => (
                <button
                  key={g.t}
                  type="button"
                  onClick={() => { setGoal(i as Goal); setStep(0); }}
                  className="rounded-2xl border border-[color:var(--line)] bg-white p-4 text-start shadow-sm transition hover:border-[#0f4c46] hover:shadow"
                >
                  <p className="text-sm font-bold text-[color:var(--brand-navy)]">{g.t}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[color:var(--ink-2)]">{g.d}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {phase !== 'done' && goal !== null && (
          <div className="mt-6 rounded-2xl border border-[color:var(--line)] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{tH.qOf(step + 1, n)}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color:var(--brand-paper)]">
                <div className="h-full rounded-full bg-[#0f4c46] transition-all" style={{ width: `${((step + 1) / n) * 100}%` }} />
              </div>
            </div>

            <p className="mb-3 text-sm font-semibold text-[color:var(--ink)]">{questions[step]}</p>

            {step === 0 && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={chip(gender === 'M')} onClick={() => setGender('M')}>{tH.oMale}</button>
                <button type="button" className={chip(gender === 'F')} onClick={() => setGender('F')}>{tH.oFemale}</button>
              </div>
            )}
            {step === 1 && (
              <div className="flex flex-wrap gap-2">
                {([['Punjab', tH.oPunjab], ['Sindh', tH.oSindh], ['KPK', tH.oKpk], ['ICT', tH.oIct]] as const).map(([k, label]) => (
                  <button key={k} type="button" className={chip(province === k)} onClick={() => setProvince(k)}>{label}</button>
                ))}
              </div>
            )}
            {step === 2 && (
              <div className="flex flex-wrap gap-2">
                {([['me', tH.oMe], ['brother', tH.oBrother], ['other', tH.oSomeoneElse]] as const).map(([k, label]) => (
                  <button key={k} type="button" className={chip(holders === k)} onClick={() => setHolders(k)}>{label}</button>
                ))}
              </div>
            )}
            {step === 3 && (
              <div className="flex flex-wrap gap-2">
                {RELS.map((r) => {
                  const c = heirs[r] ?? 0;
                  return (
                    <button key={r} type="button" className={chip(c > 0)} onClick={() => setHeirs((p) => ({ ...p, [r]: Math.min(9, (p[r] ?? 0) + 1) }))}>
                      {rl[r]}{c > 0 ? ` ×${c}` : ''}
                    </button>
                  );
                })}
                {heirList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHeirs({})}
                    className="rounded-xl px-2 text-xs text-[color:var(--ink-3)] underline hover:text-red-600"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}
            {step === 4 && (
              <div className="flex flex-wrap gap-2">
                {([['FRC', tH.dFrc], ['FARD', tH.dFard], ['DEATH', tH.dDeath], ['REGISTRY', tH.dRegistry]] as const).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={chip(docs.includes(k))}
                    onClick={() => setDocs((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))}
                  >
                    {label}
                  </button>
                ))}
                <button type="button" className={chip(docs.includes('NONE'))} onClick={() => setDocs(['NONE'])}>{tH.dNone}</button>
              </div>
            )}
            {step === 5 && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={chip(notice === 'yes')} onClick={() => setNotice('yes')}>{tH.oYes}</button>
                <button type="button" className={chip(notice === 'no')} onClick={() => setNotice('no')}>{tH.oNo}</button>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => (step === 0 ? setGoal(null) : setStep((s) => s - 1))}
                className="rounded-lg border border-[color:var(--line)] px-3.5 py-2 text-xs font-semibold text-[color:var(--ink-2)] hover:border-[#0f4c46]"
              >
                ← {tH.back}
              </button>
              {step < n - 1 ? (
                <button
                  type="button"
                  disabled={!canNext()}
                  onClick={() => setStep((s) => s + 1)}
                  className="rounded-lg bg-[#0f4c46] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0b3b36] disabled:opacity-40"
                >
                  {tH.next} →
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canNext()}
                  onClick={build}
                  className="rounded-lg bg-[#0f4c46] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0b3b36] disabled:opacity-40"
                >
                  {tH.next} →
                </button>
              )}
            </div>
            {err && <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">{tH.engineErr} ({err})</p>}
          </div>
        )}

        {phase === 'building' && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-[color:var(--line)] bg-white p-5 text-sm text-[color:var(--ink-2)] shadow-sm">
            <span className="inline-block h-2 w-2 animate-ping rounded-full bg-[#14b8a6]" aria-hidden />
            {tH.building}
          </div>
        )}

        {phase === 'done' && report && doc && (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border-2 border-[#0f4c46]/30 bg-teal-50 p-4">
              <h2 className="text-sm font-bold text-[color:var(--brand-navy)]">1 · {tH.secShare}</h2>
              <ul className="mt-2 space-y-1 text-sm text-[color:var(--ink)]">
                {report.shares.map((s) => {
                  const rel = heirList[Number(s.heirId.replace('h', ''))]?.[0];
                  const label = rel ? rl[rel] : s.heirId;
                  const val = s.fraction ? `${s.fraction.n}/${s.fraction.d}` : s.asaba ? 'asaba' : '—';
                  return <li key={s.heirId} className="flex justify-between gap-3 border-b border-[#0f4c46]/10 pb-1"><span>{label}</span><span className="font-bold">{val}</span></li>;
                })}
              </ul>
              {report.flags.aulRadd && <p className="mt-2 text-xs text-[#0f766e]">{report.flags.aulRadd}</p>}
            </div>

            <div className="rounded-2xl border border-[color:var(--line)] bg-white p-1 shadow-sm">
              <DocCard
                text={doc}
                title={tH.title}
                processNote=""
                disclaimer={tH.disclaim}
                missingCount={(doc.match(/\[___\]/g) ?? []).length}
                labels={{ badge: t.agent.draftBadge, copy: t.agent.copy, copied: t.agent.copied, download: t.agent.download, slots: t.agent.draftSlots }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={saveDoc} className="rounded-lg bg-[#0f4c46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b3b36]">
                {tH.saveDoc}
              </button>
              {saved && <span className="text-xs font-semibold text-[#0f766e]">{tH.savedDoc}</span>}
              <button type="button" onClick={reset} className="rounded-lg border border-[color:var(--line)] px-3.5 py-2 text-xs font-semibold text-[color:var(--ink-2)] hover:border-[#0f4c46]">
                {tH.startOver}
              </button>
              <Link href="/hisse" className="rounded-lg border border-[#0f4c46]/40 px-3.5 py-2 text-xs font-medium text-[#0f4c46] hover:bg-teal-50">
                {tH.ctaFlow} →
              </Link>
            </div>
          </div>
        )}

        <p className="mt-8 rounded-xl border border-[color:var(--line)] bg-[color:var(--brand-paper)] px-4 py-3 text-[11px] leading-relaxed text-[color:var(--ink-2)]">
          {tH.disclaim} · <Link href="/disclaimer" className="underline">{t.shell.c1}</Link>
        </p>
      </div>
    </Shell>
  );
}
