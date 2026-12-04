'use client';
// Phase-3 Workspace — right pane of the agent split view (plan-agent-workspace
// §2/§4): tabs Case | Family | Shares | Route | Drafts | Sources. Mobile =
// bottom sheet. Everything here renders bundled/offline data or real engine
// output (R4); icons are custom SVG only.

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { HeirGraph, ShareResult } from '@/engine/types';
import { REL_LABELS } from '@/lib/labels';
import { computeSlots, type CaseFacts } from '@/lib/case-facts';
import { DEMO_TITLE } from '@/lib/demo-case';
import { useLang } from '@/components/lang';
import { loadArtifacts, type Artifact } from '@/lib/artifacts';
import { IconCase, IconTree, IconShares, IconRoute, IconDraft, IconBookmark, IconCheck, IconWarn, IconEngine } from '@/components/icons';
import { ToolCard } from '@/components/tool-card';
import sourcesData from '@k/sources.json';
import routingData from '@k/asset-routing.json';

export type WsTab = 'case' | 'family' | 'shares' | 'route' | 'drafts' | 'sources';

const TABS: { id: WsTab; icon: typeof IconCase }[] = [
  { id: 'case', icon: IconCase },
  { id: 'family', icon: IconTree },
  { id: 'shares', icon: IconShares },
  { id: 'route', icon: IconRoute },
  { id: 'drafts', icon: IconDraft },
  { id: 'sources', icon: IconBookmark }
];

const SLOT_LABEL_KEY: Record<string, string> = {
  death_date: 'deathDate',
  province: 'province',
  sect: 'sect',
  heirs: 'heirs',
  asset_types: 'assetTypes',
  asset_values: 'assetValues',
  asset_locations: 'assetLocations',
  dispute: 'dispute',
  documents_held: 'documents'
};


function relLabel(rel: string, lang: string): string {
  const l = REL_LABELS[rel];
  if (!l) return rel;
  return lang === 'ur' ? l.urdu : lang === 'roman' ? l.roman : l.en;
}

function slotLabel(ws: { slotNames: Record<string, string> }, id: string): string {
  const key = SLOT_LABEL_KEY[id] ?? id;
  return ws.slotNames[key] ?? id;
}

type Props = {
  tab: WsTab;
  setTab: (t: WsTab) => void;
  graph: HeirGraph | null;
  setGraph: (g: HeirGraph) => void;
  shares: ShareResult[] | null;
  facts: CaseFacts;
  setFacts: (patch: Partial<CaseFacts>) => void;
  confirmed: boolean;
  setConfirmed: (b: boolean) => void;
  onDemo: () => void;
  onGenerateDraft: () => void;
  caseTitle: string;
  highlightSourceId: string | null;
  engineTool: { name: string; detail: string } | null;
  busy: boolean;
};

export function Workspace(props: Props) {
  const { t, lang } = useLang();
  const ws = t.ws;
  const slots = useMemo(() => computeSlots(props.facts), [props.facts]);

  return (
    <div
      data-testid="workspace"
      className="flex h-full min-h-0 flex-col bg-white"
    >
      <nav className="flex shrink-0 gap-0.5 overflow-x-auto border-b border-[color:var(--line)] px-1.5 py-1.5" aria-label="workspace tabs">
        {TABS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            data-testid={`ws-tab-${id}`}
            aria-pressed={props.tab === id}
            onClick={() => props.setTab(id)}
            className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition ${
              props.tab === id ? 'bg-[#0f4c46] text-white' : 'text-[color:var(--ink-2)] hover:bg-[color:var(--brand-paper)]'
            }`}
          >
            <Icon width={12} height={12} />
            {ws[`tab_${id}` as 'tab_case']}
          </button>
        ))}
      </nav>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {props.tab === 'case' && <CaseTab {...props} slots={slots} />}
        {props.tab === 'family' && <FamilyTab graph={props.graph} shares={props.shares} />}
        {props.tab === 'shares' && <SharesTab graph={props.graph} shares={props.shares} engineTool={props.engineTool} />}
        {props.tab === 'route' && <RouteTab graph={props.graph} />}
        {props.tab === 'drafts' && <DraftsTab {...props} slots={slots} />}
        {props.tab === 'sources' && <SourcesTab highlightSourceId={props.highlightSourceId} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Case */

function CaseTab({ graph, setGraph, facts, setFacts, onDemo, caseTitle, slots, engineTool, busy }: Props & { slots: ReturnType<typeof computeSlots> }) {
  const { t, lang } = useLang();
  const ws = t.ws;

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-[color:var(--line)] bg-[color:var(--brand-paper)] p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[color:var(--brand-navy)]">{caseTitle}</p>
            <p className="mt-0.5 text-[11px] text-[color:var(--ink-2)]">
              <span data-testid="slots-known" className="font-semibold">{ws.slots.replace('{n}', String(slots.known)).replace('{total}', String(slots.total))}</span>
              {slots.missing.length > 0 && (
                <span data-testid="slots-missing"> {ws.need.replace('{list}', slots.missing.map((m) => slotLabel(ws, m)).join(', '))}</span>
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          data-testid="demo-btn"
          onClick={onDemo}
          disabled={busy}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0f4c46] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#0b3a35] disabled:opacity-50"
        >
          <IconEngine width={13} height={13} />
          {ws.demoBtn}
        </button>
        {/* The example's own facts only make sense while no real case is loaded —
            otherwise they read as this case's facts (found in the 6.5C video review). */}
        {!graph && slots.known === 0 && <p className="mt-1.5 text-[10px] leading-4 text-[color:var(--ink-3)]">{ws.demoNote}</p>}
      </div>

      <table className="w-full rounded-xl border border-[color:var(--line)] text-[11px]">
        <caption className="border-b border-[color:var(--line)] bg-[color:var(--brand-paper)] px-2 py-1.5 text-left text-[11px] font-bold text-[color:var(--brand-navy)]">
          {ws.factsTitle}
        </caption>
        <tbody>
          <tr className="border-b border-[color:var(--line)]/60">
            <th scope="row" className="w-1/3 px-2 py-1.5 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.deathDate}</th>
            <td className="px-2 py-1">
              <input
                data-testid="fact-death-date"
                value={facts.deceased.death_date ?? ''}
                onChange={(e) => setFacts({ deceased: { ...facts.deceased, death_date: e.target.value || undefined } })}
                placeholder="YYYY-MM-DD"
                className="w-full rounded border border-[color:var(--line)] px-1.5 py-1 text-[11px]"
              />
            </td>
          </tr>
          <tr className="border-b border-[color:var(--line)]/60">
            <th scope="row" className="px-2 py-1.5 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.province}</th>
            <td className="px-2 py-1">
              <select
                data-testid="fact-province"
                value={facts.deceased.province ?? ''}
                onChange={(e) => setFacts({ deceased: { ...facts.deceased, province: e.target.value || undefined } })}
                className="w-full rounded border border-[color:var(--line)] px-1.5 py-1 text-[11px]"
              >
                <option value="">—</option>
                <option value="ICT">ICT / Islamabad</option>
                <option value="PUNJAB">Punjab</option>
                <option value="SINDH">Sindh</option>
                <option value="KPK">KPK</option>
              </select>
            </td>
          </tr>
          <tr className="border-b border-[color:var(--line)]/60">
            <th scope="row" className="px-2 py-1.5 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.sect}</th>
            <td className="px-2 py-1">
              <input
                data-testid="fact-sect"
                value={facts.deceased.sect ?? ''}
                onChange={(e) => setFacts({ deceased: { ...facts.deceased, sect: e.target.value || undefined } })}
                className="w-full rounded border border-[color:var(--line)] px-1.5 py-1 text-[11px]"
              />
            </td>
          </tr>
          <tr className="border-b border-[color:var(--line)]/60">
            <th scope="row" className="px-2 py-1.5 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.heirs}</th>
            <td className="px-2 py-1" data-testid="fact-heirs">
              {!graph || graph.heirs.length === 0 ? (
                <span className="text-[color:var(--ink-3)]">—</span>
              ) : (
                <ul className="flex flex-col gap-1">
                  {graph.heirs.map((h) => (
                    <li key={h.id} className="flex items-center justify-between gap-2 text-[color:var(--ink-2)]">
                      <span className="truncate">{relLabel(h.rel, lang)}</span>
                      <span className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          aria-label={`− ${relLabel(h.rel, lang)}`}
                          onClick={() => setGraph({ ...graph, heirs: graph.heirs.map((x) => (x.id === h.id ? { ...x, count: Math.max(1, x.count - 1) } : x)) })}
                          className="h-5 w-5 rounded border border-[color:var(--line)] text-[11px] leading-none text-[color:var(--brand-navy)] hover:border-[#0f4c46]"
                        >
                          −
                        </button>
                        <span className="w-6 text-center font-mono text-[11px] font-semibold" data-testid={`heir-count-${h.id}`}>{h.count}</span>
                        <button
                          type="button"
                          aria-label={`+ ${relLabel(h.rel, lang)}`}
                          onClick={() => setGraph({ ...graph, heirs: graph.heirs.map((x) => (x.id === h.id ? { ...x, count: x.count + 1 } : x)) })}
                          className="h-5 w-5 rounded border border-[color:var(--line)] text-[11px] leading-none text-[color:var(--brand-navy)] hover:border-[#0f4c46]"
                        >
                          +
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </td>
          </tr>
          {(graph?.assets ?? []).map((a) => (
            <tr key={a.id} className="border-b border-[color:var(--line)]/60">
              <th scope="row" className="px-2 py-1.5 text-left font-semibold text-[color:var(--ink-2)]">{a.label}</th>
              <td className="px-2 py-1">
                <div className="flex flex-col gap-1">
                  <input
                    data-testid={`fact-asset-${a.id}`}
                    inputMode="numeric"
                    aria-label={`${a.label} value`}
                    value={a.valuePkr ?? ''}
                    placeholder={a.valuePkr == null ? '— value unknown' : ''}
                    onChange={(e) => {
                      if (!graph) return;
                      const n = Number(e.target.value.replace(/[^\d]/g, ''));
                      setGraph({ ...graph, assets: graph.assets.map((x) => (x.id === a.id ? { ...x, valuePkr: e.target.value ? n : undefined } : x)) });
                    }}
                    className="w-full rounded border border-[color:var(--line)] px-1.5 py-1 text-[11px]"
                  />
                  <input
                    data-testid={`fact-asset-loc-${a.id}`}
                    aria-label={`${a.label} location`}
                    value={a.note ?? ''}
                    placeholder="location"
                    onChange={(e) => {
                      if (!graph) return;
                      setGraph({ ...graph, assets: graph.assets.map((x) => (x.id === a.id ? { ...x, note: e.target.value || undefined } : x)) });
                    }}
                    className="w-full rounded border border-[color:var(--line)] px-1.5 py-1 text-[11px]"
                  />
                </div>
              </td>
            </tr>
          ))}
          <tr className="border-b border-[color:var(--line)]/60">
            <th scope="row" className="px-2 py-1.5 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.dispute}</th>
            <td className="px-2 py-1">
              <input
                data-testid="fact-dispute"
                value={facts.dispute ?? ''}
                onChange={(e) => setFacts({ dispute: e.target.value || undefined })}
                className="w-full rounded border border-[color:var(--line)] px-1.5 py-1 text-[11px]"
              />
            </td>
          </tr>
          <tr>
            <th scope="row" className="px-2 py-1.5 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.documents}</th>
            <td className="px-2 py-1">
              <input
                data-testid="fact-documents"
                value={(facts.documents_held ?? []).join(', ')}
                onChange={(e) => setFacts({ documents_held: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                className="w-full rounded border border-[color:var(--line)] px-1.5 py-1 text-[11px]"
              />
            </td>
          </tr>
        </tbody>
      </table>

      {engineTool && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{ws.lastRun}</p>
          <ToolCard tool={{ ...engineTool, ok: true }} />
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Family */

function FamilyTab({ graph, shares }: { graph: HeirGraph | null; shares: ShareResult[] | null }) {
  const { t, lang } = useLang();
  const ws = t.ws;

  if (!graph || graph.heirs.length === 0) {
    return <p className="rounded-xl border border-dashed border-[color:var(--line)] p-4 text-center text-xs text-[color:var(--ink-3)]">{ws.emptyFamily}</p>;
  }

  const shareOf = (id: string) => shares?.find((s) => s.heirId === id) ?? null;
  const fmt = (s: ShareResult | null) => (s?.fraction ? `${s.fraction.n}/${s.fraction.d}` : '—');
  const boxW = 96;
  const gap = 10;
  const rowW = graph.heirs.length * boxW + (graph.heirs.length - 1) * gap;
  const w = Math.max(320, rowW + 24);
  const topY = 14;
  const heirY = 86;
  const boxH = 58;

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-xl border border-[color:var(--line)] p-2" data-testid="family-tree">
        <svg viewBox={`0 0 ${w} 170`} width={w} height={170} role="img" aria-label="family tree">
          <rect x={w / 2 - 70} y={topY} width={140} height={30} rx={6} fill="#0f4c46" />
          <text x={w / 2} y={topY + 19} textAnchor="middle" fill="#fff" fontSize={11} fontWeight={700}>
            {graph.marhum.gender === 'M' ? 'M · Marhum' : 'F · Marhuma'}
          </text>
          <line x1={w / 2} y1={topY + 30} x2={w / 2} y2={heirY - 16} stroke="#c9c2b6" strokeWidth={1.5} />
          <line x1={12 + boxW / 2} y1={heirY - 16} x2={12 + rowW - boxW / 2} y2={heirY - 16} stroke="#c9c2b6" strokeWidth={1.5} />
          {graph.heirs.map((h, i) => {
            const x = 12 + i * (boxW + gap);
            const s = shareOf(h.id);
            const blocked = !!s?.blocked;
            return (
              <g key={h.id}>
                <line x1={x + boxW / 2} y1={heirY - 16} x2={x + boxW / 2} y2={heirY} stroke="#c9c2b6" strokeWidth={1.5} />
                <rect
                  x={x}
                  y={heirY}
                  width={boxW}
                  height={boxH}
                  rx={6}
                  fill={blocked ? '#eceae4' : '#fff'}
                  stroke={blocked ? '#b9b3a6' : '#0f4c46'}
                  strokeWidth={blocked ? 1 : 1.5}
                  strokeDasharray={blocked ? '4 3' : undefined}
                />
                {blocked && (
                  <title>{s?.notes?.[0] ?? ws.hajbOther}</title>
                )}
                <text x={x + boxW / 2} y={heirY + 17} textAnchor="middle" fontSize={10} fontWeight={700} fill={blocked ? '#8a8578' : '#1c1917'}>
                  {relLabel(h.rel, lang)}{h.count > 1 ? ` ×${h.count}` : ''}
                </text>
                <text x={x + boxW / 2} y={heirY + 34} textAnchor="middle" fontSize={11} fontWeight={700} fill={blocked ? '#a09a8c' : '#0f766e'}>
                  {blocked ? '—' : fmt(s)}
                </text>
                <text x={x + boxW / 2} y={heirY + 50} textAnchor="middle" fontSize={8} fill={blocked ? '#a09a8c' : '#57534e'}>
                  {blocked ? `(${ws.excluded})` : s?.asaba ? ws.asaba : ws.fard}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <ul className="flex flex-col gap-1 text-[11px]">
        {graph.heirs.filter((h) => shareOf(h.id)?.blocked).map((h) => {
          const s = shareOf(h.id);
          return (
            <li key={h.id} className="flex items-start gap-1.5 rounded-lg bg-[#f4f2ec] px-2 py-1.5 text-[color:var(--ink-2)]" data-testid={`hajb-${h.id}`}>
              <span className="mt-0.5 text-[color:var(--ink-3)]"><IconWarn width={11} height={11} /></span>
              <span><b>{relLabel(h.rel, lang)}</b> — {s?.notes?.[0] ?? ws.hajbOther}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- Shares */

function SharesTab({ graph, shares, engineTool }: { graph: HeirGraph | null; shares: ShareResult[] | null; engineTool: { name: string; detail: string } | null }) {
  const { t, lang } = useLang();
  const ws = t.ws;

  if (!graph || !shares) {
    return <p className="rounded-xl border border-dashed border-[color:var(--line)] p-4 text-center text-xs text-[color:var(--ink-3)]">{ws.emptyShares}</p>;
  }

  let sum = 0;
  for (const s of shares) if (!s.blocked && s.fraction) sum += s.fraction.n / s.fraction.d;

  return (
    <div className="flex flex-col gap-3">
      {engineTool && <ToolCard tool={{ ...engineTool, ok: true }} />}
      <table className="w-full rounded-xl border border-[color:var(--line)] text-[11px]">
        <caption className="border-b border-[color:var(--line)] bg-[color:var(--brand-paper)] px-2 py-1.5 text-left font-bold text-[color:var(--brand-navy)]">
          {ws.sharesTitle}
        </caption>
        <thead>
          <tr className="border-b border-[color:var(--line)]/60 text-[color:var(--ink-3)]">
            <th scope="col" className="px-2 py-1 text-left font-semibold">{ws.colHeir}</th>
            <th scope="col" className="px-2 py-1 text-left font-semibold">{ws.colShare}</th>
            <th scope="col" className="px-2 py-1 text-left font-semibold">{ws.colStatus}</th>
          </tr>
        </thead>
        <tbody>
          {shares.map((s) => {
            const h = graph.heirs.find((x) => x.id === s.heirId);
            return (
              <tr key={s.heirId} className="border-b border-[color:var(--line)]/60" data-testid={`share-${s.heirId}`}>
                <td className="px-2 py-1.5 font-semibold text-[color:var(--brand-navy)]">
                  {h ? `${relLabel(h.rel, lang)}${h.count > 1 ? ` ×${h.count}` : ''}` : s.heirId}
                </td>
                <td className="px-2 py-1.5 font-mono text-[color:var(--brand-navy)]">
                  {s.blocked ? '—' : s.fraction ? `${s.fraction.n}/${s.fraction.d}` : '—'}
                </td>
                <td className="px-2 py-1.5">
                  {s.blocked ? (
                    <span className="rounded bg-[#f4f2ec] px-1.5 py-0.5 text-[10px] text-[color:var(--ink-3)]" title={s.notes?.join('; ')}>{ws.excluded}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-[#e6f2f1] px-1.5 py-0.5 text-[10px] font-semibold text-[#0f766e]">
                      <IconCheck width={9} height={9} />{s.asaba ? ws.asaba : ws.fard}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td className="px-2 py-1.5 font-bold text-[color:var(--brand-navy)]" colSpan={2}>{ws.sum}</td>
            <td className="px-2 py-1.5 font-mono font-bold text-[#0f766e]" data-testid="shares-sum">
              {Math.abs(sum - 1) < 1e-9 ? 'Σ = 1' : `Σ = ${sum.toFixed(4)}`}
            </td>
          </tr>
        </tfoot>
      </table>
      <p className="text-[10px] leading-4 text-[color:var(--ink-3)]">{ws.disclaimer}</p>
    </div>
  );
}

/* ----------------------------------------------------------------- Route */

function RouteTab({ graph }: { graph: HeirGraph | null }) {
  const { t } = useLang();
  const ws = t.ws;
  const rows = (routingData as { rows: Array<{ asset: string; route: string; authority: string; sourceId: string; confidence: string }> }).rows;
  const caseTypes = new Set(graph?.assets.map((a) => a.type) ?? []);
  const match = (asset: string) => asset === 'property' ? caseTypes.has('land') || caseTypes.has('society') : caseTypes.has(asset as 'bank');

  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => {
        const hit = match(r.asset);
        return (
          <div
            key={r.asset + r.authority}
            data-testid={`route-${r.asset}`}
            className={`rounded-xl border p-2.5 text-[11px] ${hit ? 'border-[#0f4c46] bg-[#e6f2f1]' : 'border-[color:var(--line)] bg-white'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold uppercase tracking-wide text-[color:var(--brand-navy)]">{r.asset}</span>
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${r.confidence === 'high' ? 'bg-[#e6f2f1] text-[#0f766e]' : 'bg-[#fdf3e3] text-[#a8651a]'}`}>
                {r.confidence}
              </span>
            </div>
            <p className="mt-1 text-[color:var(--ink-2)]">{r.route}</p>
            <p className="mt-0.5 font-semibold text-[color:var(--brand-navy)]">{r.authority}</p>
            <p className="mt-1 text-[10px] text-[color:var(--ink-3)]">
              {ws.source}: <code className="font-mono">{r.sourceId}</code>
            </p>
          </div>
        );
      })}
      <p className="text-[10px] leading-4 text-[color:var(--ink-3)]">{ws.routeNote}</p>
    </div>
  );
}

/* --------------------------------------------------------------- Drafts */

function DraftsTab({ facts, graph, confirmed, setConfirmed, onGenerateDraft, busy, slots }: Props & { slots: ReturnType<typeof computeSlots> }) {
  const { t, lang } = useLang();
  const ws = t.ws;
  const [drafts, setDrafts] = useState<Artifact[]>([]);
  const [tick, setTick] = useState(false);
  const opened = useRef(false);

  useEffect(() => {
    if (!opened.current) {
      opened.current = true;
      setDrafts(loadArtifacts().filter((a) => a.kind === 'draft'));
    }
  }, []);

  useEffect(() => { if (!confirmed) setTick(false); }, [confirmed]);

  // Gate rule (plan §4): the tick alone unlocks drafting — missing slots are
  // surfaced as warnings (the agent asks for them), not as a hard block.
  const canDraft = tick;

  return (
    <div className="flex flex-col gap-3">
      <div className={`rounded-xl border p-3 ${confirmed ? 'border-[#0f4c46] bg-[#e6f2f1]' : 'border-[#c9822b] bg-[#fdf3e3]'}`} data-testid="confirm-gate">
        <p className="flex items-center gap-1.5 text-xs font-bold text-[color:var(--brand-navy)]">
          {confirmed ? <IconCheck width={13} height={13} /> : <IconWarn width={13} height={13} />}
          {ws.confirmTitle}
        </p>

        <table className="mt-2 w-full rounded-lg border border-[color:var(--line)] bg-white text-[10px]">
          <tbody>
            <tr className="border-b border-[color:var(--line)]/60">
              <th scope="row" className="w-1/3 px-1.5 py-1 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.deathDate}</th>
              <td className="px-1.5 py-1" data-testid="gate-death">{facts.deceased.death_date ?? '—'}</td>
            </tr>
            <tr className="border-b border-[color:var(--line)]/60">
              <th scope="row" className="px-1.5 py-1 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.province}</th>
              <td className="px-1.5 py-1" data-testid="gate-province">{facts.deceased.province ?? '—'}</td>
            </tr>
            <tr className="border-b border-[color:var(--line)]/60">
              <th scope="row" className="px-1.5 py-1 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.heirs}</th>
              <td className="px-1.5 py-1" data-testid="gate-heirs">
                {graph ? graph.heirs.map((h) => `${relLabel(h.rel, lang)}${h.count > 1 ? ` ×${h.count}` : ''}`).join(', ') : '—'}
              </td>
            </tr>
            <tr className="border-b border-[color:var(--line)]/60">
              <th scope="row" className="px-1.5 py-1 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.assets}</th>
              <td className="px-1.5 py-1" data-testid="gate-assets">
                {graph?.assets.map((a) => `${a.label}${a.valuePkr != null ? ` — Rs ${a.valuePkr.toLocaleString('en-US')}` : ''}`).join('; ') || '—'}
              </td>
            </tr>
            <tr>
              <th scope="row" className="px-1.5 py-1 text-left font-semibold text-[color:var(--ink-2)]">{ws.slotNames.dispute}</th>
              <td className="px-1.5 py-1" data-testid="gate-dispute">{facts.dispute ?? '—'}</td>
            </tr>
          </tbody>
        </table>

        {slots.missing.length > 0 && (
          <p className="mt-2 flex items-start gap-1 text-[10px] font-semibold text-[#a8651a]">
            <span className="mt-px"><IconWarn width={10} height={10} /></span>
            {ws.need.replace('{list}', slots.missing.map((m) => slotLabel(ws, m)).join(', '))}
          </p>
        )}

        <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-[color:var(--brand-navy)]">
            <input
              type="checkbox"
              data-testid="confirm-tick"
              checked={tick}
              onChange={(e) => {
                setTick(e.target.checked);
                setConfirmed(e.target.checked);
              }}
              className="h-4 w-4 accent-[#0f4c46]"
            />
          {ws.confirmLabel}
        </label>

        <button
          type="button"
          data-testid="confirm-cta"
          disabled={!canDraft || busy}
          onClick={onGenerateDraft}
          className="mt-2.5 w-full rounded-lg bg-[#8a2f2f] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#752727] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {ws.confirmCta}
        </button>
        {!canDraft && <p className="mt-1.5 text-center text-[10px] text-[color:var(--ink-3)]">{ws.confirmHint}</p>}
        {confirmed && <p className="mt-1.5 flex items-center justify-center gap-1 text-[10px] font-semibold text-[#0f766e]"><IconCheck width={10} height={10} />{ws.confirmedAt}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{ws.draftsTitle}</p>
          <Link
            href="/drafts"
            data-testid="drafts-studio-link"
            className="rounded-full border border-[#0f4c46]/40 px-2.5 py-1 text-[10px] font-bold text-[#0f4c46] transition hover:bg-[#e6f2f1]"
          >
            {t.drafts.title} →
          </Link>
        </div>
        {drafts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[color:var(--line)] p-3 text-center text-[11px] text-[color:var(--ink-3)]">{ws.emptyDrafts}</p>
        ) : (
          drafts.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-2 rounded-xl border border-[color:var(--line)] p-2.5 text-[11px]">
              <div className="min-w-0">
                <p className="truncate font-semibold text-[color:var(--brand-navy)]">{d.title}</p>
                <p className="text-[10px] text-[color:var(--ink-3)]">{new Date(d.ts).toLocaleString('en-GB')}</p>
              </div>
              <a href={`/agent?artifact=${d.id}`} className="shrink-0 rounded-lg border border-[color:var(--line)] px-2 py-1 text-[10px] font-bold text-[color:var(--brand-navy)] hover:bg-[color:var(--brand-paper)]">
                {ws.openDraft}
              </a>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Sources */

function SourcesTab({ highlightSourceId }: { highlightSourceId: string | null }) {
  const { t } = useLang();
  const ws = t.ws;
  const sources = (sourcesData as { sources: Array<{ id: string; publisher: string; title: string; url: string; fetchedAt: string }> }).sources;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (highlightSourceId) {
      const el = ref.current?.querySelector(`[data-source-id="${highlightSourceId}"]`);
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [highlightSourceId]);

  return (
    <div ref={ref} className="flex flex-col gap-1.5" data-testid="sources-list">
      {sources.map((s, i) => {
        const hit = s.id === highlightSourceId;
        return (
          <div
            key={s.id}
            data-source-id={s.id}
            className={`rounded-lg border p-2 text-[11px] transition ${hit ? 'border-[#0f4c46] bg-[#e6f2f1] ring-1 ring-[#0f4c46]' : 'border-[color:var(--line)] bg-white'}`}
          >
            <div className="flex items-start gap-2">
              <span className="shrink-0 rounded bg-[#0f4c46] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">S{i + 1}</span>
              <div className="min-w-0">
                <p className="font-semibold leading-4 text-[color:var(--brand-navy)]">{s.title}</p>
                <p className="mt-0.5 text-[10px] text-[color:var(--ink-3)]">{s.publisher}</p>
                <p className="mt-0.5 text-[10px] text-[color:var(--ink-3)]">{ws.fetched.replace('{d}', s.fetchedAt)}</p>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block break-all text-[10px] font-semibold text-[#0f766e] underline">
                  {s.url}
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
