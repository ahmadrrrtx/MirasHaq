'use client';
// Phase-4 Drafts Studio (brief §4) — gallery → required facts (pre-filled
// from the case) → confirm gate → EN + Urdu render → verification checklist
// → print-ready A4 (2 pages, @page CSS). ONE pipeline: the same renderer the
// agent's "Ask agent to draft" routes into.

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/components/lang';
import { AgentShell } from '@/components/app-shell';
import { IconCheck, IconWarn, IconEngine } from '@/components/icons';
import type { DraftTemplate } from '@/lib/drafts/schema';
import { renderTemplate, paginate, type RenderedBlock, type RenderedDraft, type DraftLang } from '@/lib/drafts/render';
import type { CaseFacts } from '@/lib/case-facts';
import type { HeirGraph } from '@/engine/types';
import { loadCase, saveCase } from '@/lib/case-store';
import { DEMO_FACTS, DEMO_GRAPH } from '@/lib/demo-case';
import { addArtifact, loadArtifacts } from '@/lib/artifacts';
import { ENGINE_VERSION } from '@/engine/faraid';

const CHECK_KEYS = ['cl1', 'cl2', 'cl3', 'cl4', 'cl5'] as const;

/** Split a rendered string so explicit fill-in instructions stand out. */
function WithFills({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]*?(?:fill before filing|فائلنگ سے پہلے بھریں)[^\]]*?\])/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('[') ? (
          <span key={i} data-testid="fill-in" className="rounded bg-[#fdf3e3] px-1 font-semibold text-[#a8651a]">{p}</span>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

function BlockView({ b }: { b: RenderedBlock }) {
  if (b.kind === 'text') {
    if (b.style === 'h1') return <h1 className="mb-2 text-center text-[15px] font-bold uppercase tracking-wide"><WithFills text={b.text} /></h1>;
    if (b.style === 'h2') return <h2 className="mb-1 mt-3 text-[12.5px] font-bold"><WithFills text={b.text} /></h2>;
    if (b.style === 'h3') return <h3 className="mb-1 mt-2.5 text-[11.5px] font-bold uppercase tracking-wide text-[#0f4c46]"><WithFills text={b.text} /></h3>;
    return <p className="mb-1.5 text-[11px] leading-[1.55]"><WithFills text={b.text} /></p>;
  }
  if (b.kind === 'list') {
    const Tag = b.ordered ? 'ol' : 'ul';
    return (
      <Tag className="mb-2 list-inside space-y-0.5 text-[11px] leading-[1.5] [dir=rtl]:list-decimal">
        {b.items.map((it, i) => (
          <li key={i}><WithFills text={it} /></li>
        ))}
      </Tag>
    );
  }
  if (b.kind === 'kv') {
    return (
      <table className="mb-2 w-full border-collapse text-[11px]">
        <tbody>
          {b.rows.map((r, i) => (
            <tr key={i} className="border-b border-[#e5e7eb]/70 align-top">
              <th scope="row" className="w-[34%] px-1.5 py-1 text-start font-semibold">{r.k}</th>
              <td className="px-1.5 py-1"><WithFills text={r.v} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (b.kind === 'table') {
    return (
      <table className="mb-2 w-full border-collapse text-[10.5px]" data-testid="draft-table">
        <thead>
          <tr className="bg-[#e6f2f1]">
            {b.head.map((h, i) => (
              <th key={i} className="border border-[#0f4c46]/25 px-1.5 py-1 text-start font-bold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {b.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className="border border-[#0f4c46]/25 px-1.5 py-1" data-testid={j === 2 && /^\d+\/\d+$/.test(c) ? 'share-cell' : undefined}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (b.kind === 'sig') {
    return (
      <div className="mb-2 mt-2 space-y-2 text-[11px]">
        {b.lines.map((l, i) => (
          <p key={i} className="leading-[1.6]"><WithFills text={l} /></p>
        ))}
      </div>
    );
  }
  return null;
}

function Sheet({ blocks, lang, pageNo, pageCount, footer }: {
  blocks: RenderedBlock[]; lang: DraftLang; pageNo: number; pageCount: number; footer: string;
}) {
  const { t } = useLang();
  const pageOf = t.drafts.pageOf.replace('{n}', String(pageNo)).replace('{m}', String(pageCount));
  return (
    <div
      className={`print-page relative mx-auto mb-6 bg-white ${lang === 'ur' ? 'urdu-doc' : ''}`}
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      data-testid={`print-page-${pageNo}`}
      data-lang={lang}
    >
      <div className="pb-8">
        {blocks.map((b, i) => (
          <BlockView key={i} b={b} />
        ))}
      </div>
      <div className="print-footer absolute bottom-[9mm] left-[16mm] right-[16mm] border-t border-[#d1d5db] pt-1.5 text-[8px] leading-tight text-[#4b5563]">
        <p data-testid="draft-footer">{footer}</p>
        <p className="mt-0.5 text-end font-semibold">{pageOf}</p>
      </div>
    </div>
  );
}

export function DraftsStudio({ templates }: { templates: DraftTemplate[] }) {
  const { t, lang } = useLang();
  const d = t.drafts;

  const [step, setStep] = useState<'gallery' | 'facts' | 'preview'>('gallery');
  const [stored, setStored] = useState<{ facts: CaseFacts; graph: HeirGraph | null } | null>(null);
  const [tpl, setTpl] = useState<DraftTemplate | null>(null);
  const [tick, setTick] = useState(false);
  const [docLang, setDocLang] = useState<DraftLang>('en');
  const [drafts, setDrafts] = useState<Record<DraftLang, RenderedDraft> | null>(null);
  const [modal, setModal] = useState(false);
  const [checks, setChecks] = useState<boolean[]>([false, false, false, false, false]);
  const [verified, setVerified] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setStored(loadCase());
  }, []);

  // Deep link from a guide's "related drafts" section: /drafts?template=<id>
  // Only highlights + scrolls to the card — starting a draft still needs a case
  // and the explicit pick + human-review tick, so nothing is auto-generated.
  const [deepLink, setDeepLink] = useState<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('template');
    if (!id || !templates.some((x) => x.id === id)) return;
    setDeepLink(id);
    const el = document.querySelector(`[data-testid="tpl-${id}"]`);
    if (el) el.scrollIntoView({ block: 'center' });
  }, [templates]);

  const hasCase = !!stored;
  // Phase 6.5B — gallery meta lines. Everything below is read from the template
  // pack itself; when a field is genuinely absent we say "fill before filing".
  const galLang = (lang === 'ur' ? 'ur' : 'en') as 'en' | 'ur';
  const triText = (v: { en?: string; ur?: string } | null | undefined): string | null => {
    if (!v) return null;
    const t = (galLang === 'ur' ? v.ur : v.en) || v.en || v.ur || '';
    return t.trim() ? t : null;
  };
  const firstSentence = (t: string, max = 110) => {
    const cut = t.split(/(?<=[.!؟])\s/)[0] ?? t;
    return cut.length > max ? `${cut.slice(0, max).trimEnd()}…` : cut;
  };
  const feeOf = (x: DraftTemplate): string | null => {
    const note = triText(x.fee_note as { en?: string; ur?: string } | null);
    if (note) return firstSentence(note, 120);
    // The ombudsperson pack has no fee_note; its process note states it is free.
    const p = triText(x.process_note as { en?: string; ur?: string } | null);
    if (p && /\bfree\b|no fee|no court fee/i.test(p)) return firstSentence(p, 120);
    return null;
  };
  const timeOf = (x: DraftTemplate): string | null => {
    const p = triText(x.process_note as { en?: string; ur?: string } | null);
    if (!p) return null;
    // Prefer a sentence that actually carries a day/week/month figure.
    const parts = p.split(/(?<=[.۔])\s+/);
    const withTime = parts.find((s) => /\d+\s*(day|days|week|weeks|month|months|din|haft|mahin|دن|ہفت|ماہ)/i.test(s));
    return withTime ? firstSentence(withTime, 130) : null;
  };
  const tplWho = (x: DraftTemplate): string => {
    const who = d.galWhoValue.replace('{n}', String(x.required_slots.length));
    return who;
  };

  const slotReport = useMemo(() => {
    if (!tpl || !stored) return null;
    return tpl.required_slots.map((s) => {
      const f = stored.facts;
      const g = stored.graph;
      let value: string | null = null;
      switch (s) {
        case 'death_date': value = f.deceased.death_date ?? null; break;
        case 'province': value = f.deceased.province ?? null; break;
        case 'sect': value = f.deceased.sect ?? null; break;
        case 'heirs': value = g && g.heirs.length ? g.heirs.map((h) => `${h.rel}${h.count > 1 ? ` ×${h.count}` : ''}`).join(', ') : null; break;
        case 'asset_types': value = (g?.assets.length ?? 0) > 0 ? g!.assets.map((a) => a.type).join(', ') : null; break;
        case 'asset_values': value = g?.assets.some((a) => a.valuePkr != null) ? g!.assets.filter((a) => a.valuePkr != null).map((a) => `Rs ${a.valuePkr!.toLocaleString('en-US')}`).join(', ') : null; break;
        case 'asset_locations': value = g?.assets.some((a) => a.note) ? g!.assets.filter((a) => a.note).map((a) => a.note).join(', ') : null; break;
        case 'dispute': value = f.dispute ?? null; break;
        case 'documents_held': value = f.documents_held?.length ? f.documents_held.join(', ') : null; break;
        default: value = null;
      }
      return { slot: s, value };
    });
  }, [tpl, stored]);

  const loadDemo = () => {
    saveCase(DEMO_FACTS, DEMO_GRAPH);
    setStored({ facts: DEMO_FACTS, graph: DEMO_GRAPH });
  };

  const pick = (x: DraftTemplate) => {
    setTpl(x);
    setTick(false);
    setDrafts(null);
    setChecks([false, false, false, false, false]);
    setVerified(false);
    setSaved(false);
    setStep('facts');
  };

  const generate = () => {
    if (!tpl || !stored || !tick) return;
    const ctx = { facts: stored.facts, graph: stored.graph, now: new Date() };
    const en = renderTemplate(tpl, ctx, 'en');
    const ur = renderTemplate(tpl, ctx, 'ur');
    setDrafts({ en, ur });
    setDocLang(lang === 'ur' ? 'ur' : 'en');
    if (!saved) {
      try {
        const list = loadArtifacts();
        const next = addArtifact(list, { title: tpl.title_en, kind: 'draft', body: en.plainText });
        void next;
        setSaved(true);
      } catch { /* storage */ }
    }
    setStep('preview');
  };

  const allChecked = checks.every(Boolean);

  const openChecklist = () => {
    setChecks([false, false, false, false, false]);
    setModal(true);
  };

  const doPrint = () => {
    if (!allChecked) return;
    setVerified(true);
    setModal(false);
    setTimeout(() => window.print(), 50);
  };

  const doTxt = () => {
    if (!allChecked || !drafts) return;
    setVerified(true);
    const blob = new Blob([drafts[docLang].plainText], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${drafts[docLang].templateId}-${drafts[docLang].generatedDate}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const current = drafts ? drafts[docLang] : null;
  const pages = current ? paginate(current.blocks) : [];

  return (
    <AgentShell caseTitle={d.title} engineVersion={ENGINE_VERSION} backHref="/agent">
      <div className="min-h-0 flex-1 overflow-y-auto" data-testid="drafts-studio">
        <div className="mx-auto max-w-5xl px-4 py-6">
          <div className="no-print mb-5">
            <h1 className="text-xl font-bold text-[color:var(--brand-navy)]">{d.title}</h1>
            <p className="mt-1 text-sm text-[color:var(--ink-2)]">{d.sub}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <Link href="/agent" className="font-semibold text-[#0f766e] underline-offset-2 hover:underline">{d.backAgent}</Link>
              <span className="text-[color:var(--ink-3)]">·</span>
              <span className="text-[color:var(--ink-3)]">{d.disclaimer}</span>
            </div>
          </div>

          {/* Case banner */}
          {!hasCase && step === 'gallery' && (
            <div className="no-print mb-5 rounded-xl border border-[#c9822b] bg-[#fdf3e3] p-4" data-testid="drafts-no-case">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-[#a8651a]">
                <IconWarn width={14} height={14} /> {d.noCase}
              </p>
              <button
                type="button"
                data-testid="load-demo-drafts"
                onClick={loadDemo}
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#0f4c46] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0b3b36]"
              >
                <IconEngine width={14} height={14} /> {d.loadDemo}
              </button>
            </div>
          )}

          {step === 'gallery' && (
            <section data-testid="drafts-gallery">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{d.galleryTitle}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {templates.map((x) => (
                  <article
                    key={x.id}
                    data-testid={`tpl-${x.id}`}
                    className={`flex flex-col rounded-xl border bg-white p-4 shadow-sm ${deepLink === x.id ? 'border-[#0f4c46] ring-2 ring-[#0f4c46]/25' : 'border-[color:var(--line)]'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold leading-snug text-[color:var(--brand-navy)]">{x.title_en}</h3>
                      <span className="shrink-0 rounded-full border border-[#0f4c46]/30 bg-[#e6f2f1] px-2 py-0.5 text-[9px] font-bold text-[#0f4c46]">v{x.version}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[color:var(--ink-3)]">{x.title_ur}</p>

                    {/* Phase 6.5B gallery: who needs this · what you get · office · fee · time.
                        A field the pack does not state renders as an explicit
                        "fill before filing" note — never invented, never blank. */}
                    <dl className="mt-2.5 grid grid-cols-1 gap-1.5 text-[10.5px] leading-snug" data-testid={`tpl-meta-${x.id}`}>
                      {([
                        [d.galWho, x.required_slots.length ? tplWho(x) : null],
                        [d.galWhat, d.galWhatValue.replace('{n}', String(x.attachments.length))],
                        [d.galOffice, x.authority],
                        [d.galFee, feeOf(x)],
                        [d.galTime, timeOf(x)]
                      ] as [string, string | null][]).map(([label, value]) => (
                        <div key={label} className="flex gap-1.5">
                          <dt className="w-[74px] shrink-0 font-bold text-[color:var(--ink-3)]">{label}</dt>
                          <dd className={value ? 'text-[color:var(--ink-2)]' : 'font-semibold text-[#a8651a]'}>
                            {value ?? d.galFill}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    <ul className="mt-2 flex flex-wrap gap-1">
                      {x.statute_refs.slice(0, 2).map((r) => (
                        <li key={r} className="rounded bg-[#f3f0ea] px-1.5 py-0.5 text-[9px] font-semibold text-[color:var(--ink-2)]">{r.length > 40 ? `${r.slice(0, 40)}…` : r}</li>
                      ))}
                      {x.statute_refs.length > 2 && <li className="text-[9px] text-[color:var(--ink-3)]">+{x.statute_refs.length - 2}</li>}
                    </ul>
                    <div className="mt-1.5 text-[9.5px] text-[color:var(--ink-3)]">
                      {x.sources.map((s) => s.id).join(' · ')}
                    </div>
                    <button
                      type="button"
                      data-testid={`tpl-pick-${x.id}`}
                      onClick={() => pick(x)}
                      disabled={!hasCase}
                      className="mt-3 rounded-lg bg-[#0f4c46] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#0b3b36] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {d.pick}
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}

          {step === 'facts' && tpl && stored && (
            <section data-testid="facts-step" className="no-print">
              <button type="button" onClick={() => setStep('gallery')} className="mb-3 text-xs font-semibold text-[#0f766e] underline-offset-2 hover:underline">← {d.galleryTitle}</button>
              <div className="rounded-xl border border-[color:var(--line)] bg-white p-4">
                <h2 className="text-sm font-bold text-[color:var(--brand-navy)]">{tpl.title_en}</h2>
                <p className="mt-0.5 text-[11px] text-[color:var(--ink-3)]">{d.required} · {d.fromCase}</p>

                <table className="mt-3 w-full rounded-lg border border-[color:var(--line)] text-[11px]">
                  <tbody>
                    {(slotReport ?? []).map((r) => (
                      <tr key={r.slot} className="border-b border-[color:var(--line)]/60 last:border-0">
                        <th scope="row" className="w-1/3 px-2 py-1.5 text-start font-semibold text-[color:var(--ink-2)]">{r.slot}</th>
                        <td className="px-2 py-1.5" data-testid={`slot-${r.slot}`}>
                          {r.value ?? <span className="font-semibold text-[#a8651a]">{d.missing ?? 'missing'}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {tpl.warnings.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {tpl.warnings.map((w, i) => (
                      <li key={i} className="flex items-start gap-1.5 rounded-lg bg-[#fdf3e3] px-2.5 py-2 text-[10.5px] font-semibold leading-snug text-[#a8651a]">
                        <span className="mt-px shrink-0"><IconWarn width={12} height={12} /></span>
                        <span>{w.en} <span className="font-normal opacity-75">[{w.sourceId}]</span></span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className={`mt-4 rounded-xl border p-3 ${tick ? 'border-[#0f4c46] bg-[#e6f2f1]' : 'border-[#c9822b] bg-[#fdf3e3]'}`} data-testid="drafts-gate">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[color:var(--brand-navy)]">
                    <input
                      type="checkbox"
                      data-testid="drafts-tick"
                      checked={tick}
                      onChange={(e) => setTick(e.target.checked)}
                      className="h-4 w-4 accent-[#0f4c46]"
                    />
                    {d.gateLabel}
                  </label>
                  <button
                    type="button"
                    data-testid="drafts-generate"
                    disabled={!tick}
                    onClick={generate}
                    className="mt-3 w-full rounded-lg bg-[#8a2f2f] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#752727] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {d.generate}
                  </button>
                  {!tick && <p className="mt-1.5 text-center text-[10px] text-[color:var(--ink-3)]">{d.gateHint}</p>}
                  {tick && <p className="mt-1.5 flex items-center justify-center gap-1 text-[10px] font-semibold text-[#0f766e]"><IconCheck width={11} height={11} /> {d.gateTitle}</p>}
                </div>
              </div>
            </section>
          )}

          {step === 'preview' && current && drafts && (
            <section data-testid="preview-step">
              <div className="no-print mb-4 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setStep('facts')} className="text-xs font-semibold text-[#0f766e] underline-offset-2 hover:underline">← {d.required}</button>
                <div className="flex overflow-hidden rounded-lg border border-[color:var(--line)]" role="group" aria-label={d.previewTitle}>
                  <button
                    type="button"
                    data-testid="lang-en"
                    aria-pressed={docLang === 'en'}
                    onClick={() => setDocLang('en')}
                    className={`px-3 py-1.5 text-xs font-bold ${docLang === 'en' ? 'bg-[#0f4c46] text-white' : 'bg-white text-[color:var(--ink-2)]'}`}
                  >{d.showEn}</button>
                  <button
                    type="button"
                    data-testid="lang-ur"
                    aria-pressed={docLang === 'ur'}
                    onClick={() => setDocLang('ur')}
                    className={`px-3 py-1.5 text-xs font-bold ${docLang === 'ur' ? 'bg-[#0f4c46] text-white' : 'bg-white text-[color:var(--ink-2)]'}`}
                  >{d.showUr}</button>
                </div>
                <span
                  data-testid="fillins-count"
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${current.fillIns.length > 0 ? 'bg-[#fdf3e3] text-[#a8651a]' : 'bg-[#e6f2f1] text-[#0f766e]'}`}
                >
                  {d.fillIns.replace('{n}', String(current.fillIns.length))}
                </span>
                {saved && <span className="flex items-center gap-1 rounded-full bg-[#e6f2f1] px-2.5 py-1 text-[10px] font-bold text-[#0f766e]"><IconCheck width={11} height={11} /> {d.saved}</span>}
                {verified && <span data-testid="verified-badge" className="flex items-center gap-1 rounded-full bg-[#0f4c46] px-2.5 py-1 text-[10px] font-bold text-white"><IconCheck width={11} height={11} /> {d.verified}</span>}
                <button
                  type="button"
                  data-testid="download-open"
                  onClick={openChecklist}
                  className="ms-auto rounded-lg bg-[#0f4c46] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0b3b36]"
                >
                  {d.printCta}
                </button>
              </div>

              <div
                className="print-root"
                data-testid="print-root"
                data-lang={docLang}
                dir={docLang === 'ur' ? 'rtl' : 'ltr'}
              >
                {pages.map((blocks, i) => (
                  <Sheet
                    key={`${current.templateId}-${docLang}-${i}`}
                    blocks={blocks}
                    lang={docLang}
                    pageNo={i + 1}
                    pageCount={pages.length}
                    footer={current.footerLine}
                  />
                ))}
              </div>

              {/* Verification checklist modal — gates download & print. */}
              {modal && (
                <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={d.checklistTitle} data-testid="checklist-modal">
                  <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
                    <h3 className="text-sm font-bold text-[color:var(--brand-navy)]">{d.checklistTitle}</h3>
                    <p className="mt-0.5 text-[11px] text-[color:var(--ink-3)]">{d.checklistSub}</p>
                    <ul className="mt-3 space-y-2">
                      {CHECK_KEYS.map((k, i) => (
                        <li key={k}>
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[color:var(--ink)]">
                            <input
                              type="checkbox"
                              data-testid={`chk-${i + 1}`}
                              checked={checks[i]}
                              onChange={(e) => {
                                const next = [...checks];
                                next[i] = e.target.checked;
                                setChecks(next);
                              }}
                              className="h-4 w-4 accent-[#0f4c46]"
                            />
                            {d[k]}
                          </label>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        data-testid="txt-cta"
                        disabled={!allChecked}
                        onClick={doTxt}
                        className="flex-1 rounded-lg border border-[color:var(--line)] px-3 py-2 text-xs font-bold text-[color:var(--brand-navy)] transition hover:bg-[color:var(--brand-paper)] disabled:cursor-not-allowed disabled:opacity-40"
                      >{d.downloadCta}</button>
                      <button
                        type="button"
                        data-testid="print-cta"
                        disabled={!allChecked}
                        onClick={doPrint}
                        className="flex-1 rounded-lg bg-[#0f4c46] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#0b3b36] disabled:cursor-not-allowed disabled:opacity-40"
                      >{d.printCta}</button>
                    </div>
                    {!allChecked && <p className="mt-2 text-center text-[10px] font-semibold text-[#a8651a]">{d.checklistSub}</p>}
                    <button
                      type="button"
                      data-testid="modal-close"
                      onClick={() => setModal(false)}
                      className="mt-3 w-full rounded-lg px-3 py-1.5 text-xs font-semibold text-[color:var(--ink-3)] hover:bg-[color:var(--brand-paper)]"
                    >{d.close}</button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </AgentShell>
  );
}
