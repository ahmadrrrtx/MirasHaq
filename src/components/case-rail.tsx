'use client';
// Phase 6.5B — persistent case rail: 1 Facts → 2 Shares → 3 Process → 4 Papers.
// A step is marked done only when the underlying thing really exists (R4):
// facts = a case is loaded, shares = the engine produced Σ=1, process = the
// routing pack answered for this case, papers = a draft was actually generated.
// Completed steps are buttons that open the matching workspace tab.

import { useLang } from '@/components/lang';
import { AGENT_UI } from '@/lib/agent-copy';
import { IconCheck } from '@/components/icons';
import type { WsTab } from '@/components/workspace';

export type RailStep = { key: 'facts' | 'shares' | 'process' | 'papers'; tab: WsTab };

const STEPS: RailStep[] = [
  { key: 'facts', tab: 'case' },
  { key: 'shares', tab: 'shares' },
  { key: 'process', tab: 'route' },
  { key: 'papers', tab: 'drafts' }
];

export function CaseRail({
  done,
  onOpen,
  current
}: {
  done: Partial<Record<RailStep['key'], boolean>>;
  onOpen: (tab: WsTab) => void;
  current?: RailStep['key'];
}) {
  const { t, lang } = useLang();
  const isUr = lang === 'ur';
  const L = lang as 'en' | 'ur' | 'roman';
  const label = (k: RailStep['key']) => AGENT_UI.rail[k][L] ?? AGENT_UI.rail[k].en;
  const firstUndone = STEPS.find((s) => !done[s.key])?.key;

  return (
    <div
      data-testid="case-rail"
      className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[color:var(--line)] bg-[#faf7f2] px-3 py-1.5"
      role="list"
      aria-label={AGENT_UI.rail.title[L]}
    >
      {STEPS.map((s, i) => {
        const isDone = !!done[s.key];
        const isCurrent = current ? current === s.key : firstUndone === s.key;
        const Tag = isDone ? 'button' : 'span';
        return (
          <span key={s.key} className="flex shrink-0 items-center gap-1" role="listitem">
            {i > 0 && <span aria-hidden="true" className="text-[10px] text-[color:var(--ink-3)]">→</span>}
            <Tag
              {...(isDone ? { type: 'button' as const, onClick: () => onOpen(s.tab) } : {})}
              data-testid={`rail-${s.key}`}
              data-state={isDone ? 'done' : isCurrent ? 'current' : 'todo'}
              aria-current={isCurrent ? 'step' : undefined}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                isDone
                  ? 'border-[#0f4c46] bg-[#0f4c46] text-white hover:bg-[#0b3b36]'
                  : isCurrent
                    ? 'border-[#a8651a] bg-[#fdf3e3] text-[#7a4610]'
                    : 'border-[color:var(--line)] bg-white text-[color:var(--ink-3)]'
              } ${isUr ? 'nastaliq' : ''}`}
            >
              <span className="font-mono text-[9px] opacity-70" aria-hidden>{i + 1}</span>
              {isDone && <IconCheck width={9} height={9} />}
              {label(s.key)}
            </Tag>
          </span>
        );
      })}
      <span className="ms-1 hidden shrink-0 text-[10px] text-[color:var(--ink-3)] sm:inline">
        {t.agent.disclaimer.split('.')[0]}.
      </span>
    </div>
  );
}
