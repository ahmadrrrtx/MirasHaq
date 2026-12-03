'use client';
// Phase-3 step tracker (plan-agent-workspace §6): steps light only when the
// underlying action REALLY completed (R4 — state derives from real events).

import { useLang } from '@/components/lang';
import { IconCheck } from '@/components/icons';

export const DEEP_STEPS = ['intake', 'family', 'shares', 'law', 'confirm', 'draft', 'verify'] as const;
export const RESEARCH_STEPS = ['outline', 'retrieve', 'cite', 'review'] as const;

export function StepTracker({ steps, done }: { steps: readonly string[]; done: Record<string, boolean> }) {
  const { t } = useLang();
  const labels = t.ws.steps as Record<string, string>;
  const currentIdx = steps.findIndex((s) => !done[s]);

  return (
    <ol
      data-testid="step-tracker"
      className="flex items-center gap-1 overflow-x-auto px-3 py-2 text-[10px]"
      aria-label="steps"
    >
      {steps.map((s, i) => {
        const ok = !!done[s];
        const active = i === currentIdx;
        return (
          <li key={s} className="flex shrink-0 items-center gap-1">
            {i > 0 && <span aria-hidden className="text-[color:var(--ink-3)]">→</span>}
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold transition ${
                ok
                  ? 'border-[#0f4c46] bg-[#0f4c46] text-white'
                  : active
                    ? 'border-[#c9822b] bg-[#fdf3e3] text-[#a8651a]'
                    : 'border-[color:var(--line)] bg-white text-[color:var(--ink-3)]'
              }`}
              aria-current={active ? 'step' : undefined}
            >
              {ok && <IconCheck width={9} height={9} />}
              {labels[s] ?? s}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
