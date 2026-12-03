'use client';
// Research mode → guide drafting panel (Phase 6, brief §2).
// Shows the deterministic outline, the passages that were retrieved, and the drafted
// claims with their citation status. Publishing is BLOCKED behind a human review tick,
// and "export" only downloads a local file — nothing is written to the guide bundle.
import { useState } from 'react';
import { useLang } from '@/components/lang';
import { GUIDES } from '@/lib/guides';

type PassageMeta = { tag: string; sourceId: string; ref: string; fetchedAt: string };
type Claim = { text: string; sourceIds: string[]; status: 'verified' | 'unsourced'; issues: string[] };
type DraftResponse = {
  ok?: boolean;
  error?: string;
  provider?: string;
  outline?: { id: string; heading: string }[];
  passages?: PassageMeta[];
  claims?: Claim[];
  stats?: { claims: number; verified: number; unsourced: number };
};

export function GuideDraftPanel() {
  const { t } = useLang();
  const L = t.agent;
  const [slug, setSlug] = useState(GUIDES[0]?.slug ?? 'sc-certificate');
  const [state, setState] = useState<'idle' | 'running' | 'done' | 'error'>('idle');
  const [draft, setDraft] = useState<DraftResponse | null>(null);
  const [reviewed, setReviewed] = useState(false);

  async function run() {
    setState('running');
    setReviewed(false);
    setDraft(null);
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guideDraft: { slug, locale: 'en' } })
      });
      const data = (await res.json()) as DraftResponse;
      if (!res.ok || !data.ok) {
        setState('error');
        setDraft(data);
        return;
      }
      setDraft(data);
      setState('done');
    } catch {
      setState('error');
    }
  }

  function exportDraft() {
    if (!draft || !reviewed) return;
    const lines = [
      `# Guide draft — ${slug}`,
      `# generated ${new Date().toISOString().slice(0, 10)} · provider ${draft.provider ?? 'offline'} · REVIEWED BY A HUMAN`,
      '',
      ...(draft.claims ?? []).map((c) => `- [${c.status}] ${c.text}  (${c.sourceIds.join(', ') || 'no source'})`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `guide-draft-${slug}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section data-testid="guide-draft" className="mt-4 rounded-2xl border border-[color:var(--line)] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[color:var(--brand-navy)]">{L.guideDraftTitle}</h2>
        <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
          {L.guideDraftNeverPublishes}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-[color:var(--ink-3)]">{L.guideDraftIntro}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="gd-slug">{L.guideDraftPick}</label>
        <select
          id="gd-slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className="rounded-lg border border-[color:var(--line)] bg-white px-2 py-1.5 text-xs"
        >
          {GUIDES.map((g) => (
            <option key={g.slug} value={g.slug}>{g.title}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void run()}
          disabled={state === 'running'}
          className="rounded-lg bg-[#0f4c46] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {state === 'running' ? L.guideDraftRunning : L.guideDraftCta}
        </button>
      </div>

      {state === 'error' && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
          {draft?.error === 'rate_limited' ? L.guideDraftRateLimited : L.guideDraftFailed}
        </p>
      )}

      {draft && state === 'done' && (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-semibold text-gray-600">{L.guideDraftProvider}: {draft.provider}</span>
            <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800">{L.guideDraftVerified}: {draft.stats?.verified ?? 0}</span>
            <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">{L.guideDraftUnsourced}: {draft.stats?.unsourced ?? 0}</span>
            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-semibold text-gray-600">{L.guideDraftPassages}: {draft.passages?.length ?? 0}</span>
          </div>

          <details className="rounded-lg border border-gray-200 px-3 py-2">
            <summary className="cursor-pointer text-[11px] font-semibold text-[#0f4c46]">{L.guideDraftOutline}</summary>
            <ol className="mt-1 list-decimal space-y-0.5 ps-4 text-[11px] text-gray-600">
              {(draft.outline ?? []).map((o) => <li key={o.id}>{o.heading}</li>)}
            </ol>
            <details className="mt-2">
              <summary className="cursor-pointer text-[11px] font-semibold text-[#0f4c46]">{L.guideDraftPassages}</summary>
              <ul className="mt-1 space-y-0.5 text-[10px] text-gray-500">
                {(draft.passages ?? []).map((p) => (
                  <li key={p.tag}>[{p.tag}] {p.ref} · {p.sourceId} · {p.fetchedAt}</li>
                ))}
              </ul>
            </details>
          </details>

          <ul className="space-y-1.5">
            {(draft.claims ?? []).map((c, i) => (
              <li
                key={i}
                className={`rounded-lg border px-3 py-2 text-[12px] leading-relaxed ${c.status === 'verified' ? 'border-emerald-200 bg-emerald-50/40' : 'border-amber-300 bg-amber-50'}`}
              >
                <span className={`me-1.5 rounded px-1 py-0.5 text-[9px] font-bold ${c.status === 'verified' ? 'bg-emerald-700 text-white' : 'bg-amber-500 text-white'}`}>
                  {c.status === 'verified' ? L.guideDraftVerifiedTag : L.guideDraftUnsourcedTag}
                </span>
                {c.text}
                {c.sourceIds.length > 0 && <span className="ms-1 text-[10px] text-gray-500">({c.sourceIds.join(', ')})</span>}
                {c.issues.length > 0 && <span className="mt-1 block text-[10px] text-amber-800">{c.issues.join(' · ')}</span>}
              </li>
            ))}
          </ul>

          <div className="rounded-lg border border-[#0f4c46]/30 bg-[#e6f2f1] px-3 py-2">
            <label className="flex items-start gap-2 text-[11px] leading-relaxed text-[#0b3b36]">
              <input
                type="checkbox"
                checked={reviewed}
                onChange={(e) => setReviewed(e.target.checked)}
                className="mt-0.5"
                data-testid="guide-draft-review"
              />
              <span>{L.guideDraftReview}</span>
            </label>
            <button
              type="button"
              onClick={exportDraft}
              disabled={!reviewed}
              className="mt-2 rounded-lg bg-[#0f4c46] px-3 py-1.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {L.guideDraftExport}
            </button>
            <p className="mt-1 text-[10px] text-[#0b3b36]/80">{L.guideDraftPublishBlocked}</p>
          </div>
        </div>
      )}
    </section>
  );
}
