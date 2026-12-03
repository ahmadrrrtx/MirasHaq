'use client';
// Phase-3 tool-call cards (plan-agent-workspace §3): every engine/law/draft
// action the agent actually performed renders a visible card. Names are code
// identifiers (not translated); detail carries real numbers only (R4).

import { IconEngine, IconScale, IconDraft, IconCheck } from '@/components/icons';

export type ToolCall = { name: string; detail: string; ok?: boolean };

function toolIcon(name: string) {
  if (name.includes('engine') || name.includes('faraid') || name.includes('compute')) return <IconEngine width={13} height={13} />;
  if (name.includes('law') || name.includes('statute')) return <IconScale width={13} height={13} />;
  return <IconDraft width={13} height={13} />;
}

export function ToolCard({ tool }: { tool: ToolCall }) {
  return (
    <div
      data-testid="tool-card"
      className="flex w-fit max-w-full items-center gap-2 rounded-lg border border-[color:var(--line)] bg-[color:var(--brand-paper)] px-2.5 py-1.5 text-[11px] shadow-sm"
    >
      <span className="text-[#0f766e]" aria-hidden>{toolIcon(tool.name)}</span>
      <code className="font-mono font-semibold text-[color:var(--brand-navy)]">{tool.name}</code>
      <span aria-hidden className="text-[color:var(--ink-3)]">→</span>
      <span className="text-[color:var(--ink-2)]">{tool.detail}</span>
      {tool.ok !== false && (
        <span className="inline-flex items-center gap-0.5 text-[#0f766e]" title="ok">
          <IconCheck width={11} height={11} />
        </span>
      )}
    </div>
  );
}
