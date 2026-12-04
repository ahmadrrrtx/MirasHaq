'use client';
// Phase 6.5B tool-call cards: COLLAPSED to one human line ("✓ Calculated shares
// for 7 heirs"), expandable for the real detail. The detail text is unchanged —
// it still carries the actual engine output / law check / draft action (R4), and
// the machine name stays visible inside the expanded panel, not in the caller's face.

import { useState } from 'react';
import { IconEngine, IconScale, IconDraft, IconCheck, IconDown } from '@/components/icons';
import { useLang } from '@/components/lang';
import { AGENT_UI } from '@/lib/agent-copy';

export type ToolCall = { name: string; detail: string; ok?: boolean };

function toolIcon(name: string) {
  if (name.includes('engine') || name.includes('faraid') || name.includes('compute')) return <IconEngine width={13} height={13} />;
  if (name.includes('law') || name.includes('statute')) return <IconScale width={13} height={13} />;
  return <IconDraft width={13} height={13} />;
}

export function ToolCard({ tool }: { tool: ToolCall }) {
  const { lang } = useLang();
  const L = lang as 'en' | 'ur' | 'roman';
  const isUr = lang === 'ur';
  const [open, setOpen] = useState(false);

  const isCompute = /faraid|compute|engine/.test(tool.name);
  const isLaw = /law|statute/.test(tool.name);
  const isDraft = /draft|render/.test(tool.name);
  const isParse = /parse|graph/.test(tool.name);
  // R4: the human line must name what actually ran. Only a draft_renderer call may
  // ever say "Prepared a draft" — a graph parse is not a draft.
  const human = isCompute
    ? AGENT_UI.toolHuman.compute[L]
    : isLaw
      ? AGENT_UI.toolHuman.law[L]
      : isDraft
        ? AGENT_UI.toolHuman.draft[L]
        : isParse
          ? AGENT_UI.toolHuman.parse[L]
          : AGENT_UI.toolHuman.other[L];
  // "Calculated shares" + the real count, e.g. "for 4 heirs, Σ=1"
  const suffix = isCompute && /(\d+)\s*heirs/.test(tool.detail) ? tool.detail.replace(/^(\d+)\s*heirs.*$/, '$1') : null;
  const forHeirs = suffix
    ? lang === 'en' ? ` for ${suffix} heirs` : lang === 'ur' ? ` (${suffix} وارث)` : ` (${suffix} waris)`
    : '';

  return (
    <div
      data-testid="tool-card"
      data-expanded={open ? 'true' : 'false'}
      className="w-fit max-w-full overflow-hidden rounded-lg border border-[color:var(--line)] bg-[color:var(--brand-paper)] text-[11px] shadow-sm"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-1.5 px-2.5 py-1.5 text-start"
      >
        <span className="text-[#0f766e]" aria-hidden>{toolIcon(tool.name)}</span>
        <span className={`font-semibold text-[color:var(--brand-navy)] ${isUr ? 'nastaliq' : ''}`}>
          {tool.ok === false ? '' : '\u2713 '}
          {human}{forHeirs}
        </span>
        <span className="ms-1 inline-flex items-center gap-0.5 text-[10px] font-medium text-[color:var(--ink-3)]">
          {AGENT_UI.toolHuman.detail[L]}
          <IconDown width={10} height={10} className={open ? 'rotate-180 transition' : 'transition'} />
        </span>
      </button>
      {open && (
        <div className="border-t border-[color:var(--line)] px-2.5 py-1.5">
          <code className="font-mono text-[10px] text-[color:var(--ink-3)]">{tool.name}</code>
          <p className="text-[color:var(--ink-2)]">{tool.detail}</p>
          {tool.ok !== false && (
            <span className="inline-flex items-center gap-0.5 text-[10px] text-[#0f766e]">
              <IconCheck width={10} height={10} /> ok
            </span>
          )}
        </div>
      )}
    </div>
  );
}
