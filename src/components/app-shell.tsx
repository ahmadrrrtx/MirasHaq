'use client';
// Phase-3 AgentShell — full-screen app chrome for /agent (plan-agent-workspace §1).
// Marketing nav + footer are GONE by design: top bar = back link, case title,
// "case stays on device" badge, EN/اردو toggle, engine version. Custom SVG only.

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useLang } from '@/components/lang';
import { IconArrowLeft, IconLock, IconPanel } from '@/components/icons';

export function AgentShell({
  caseTitle,
  engineVersion,
  onToggleWorkspace,
  workspaceOpen,
  backHref = '/',
  children
}: {
  caseTitle: string;
  engineVersion: string;
  onToggleWorkspace?: () => void;
  workspaceOpen?: boolean;
  backHref?: string;
  children: ReactNode;
}) {
  const { t, lang, setLang } = useLang();

  return (
    <div className="flex h-dvh flex-col bg-[#faf7f2]">
      <header className="no-print z-30 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-[color:var(--line)] bg-white px-3 py-2 sm:px-4">
        <Link
          href={backHref}
          aria-label={t.ws.back}
          className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--line)] px-2.5 py-1 text-xs font-semibold text-[color:var(--brand-navy)] transition hover:border-[#0f4c46] hover:bg-[color:var(--brand-paper)]"
        >
          <IconArrowLeft width={13} height={13} />
          <span className="hidden sm:inline">{t.ws.back}</span>
        </Link>

        <p className="min-w-0 flex-1 truncate text-sm font-bold text-[color:var(--brand-navy)]" title={caseTitle}>
          {caseTitle}
        </p>

        <span
          className="inline-flex items-center gap-1 rounded-full bg-[#0f4c46]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0f766e]"
          title={t.ws.badge}
        >
          <IconLock width={11} height={11} />
          {t.ws.badge}
        </span>

        <span className="hidden text-[10px] font-medium text-[color:var(--ink-3)] md:inline" title={`${t.ws.engine} ${engineVersion}`}>
          {t.ws.engine} v{engineVersion.split('+')[0]}
        </span>

        <span className="inline-flex items-center gap-1" role="group" aria-label={t.shell.language}>
          <button
            onClick={() => setLang('en')}
            className={`rounded px-2 py-1 text-xs ${lang === 'en' ? 'bg-[#0f4c46] font-semibold text-white' : 'text-[color:var(--ink-2)] hover:bg-[color:var(--brand-paper)]'}`}
            aria-pressed={lang === 'en'}
          >
            EN
          </button>
          <button
            onClick={() => setLang('ur')}
            className={`rounded px-2 py-1 text-xs ${lang === 'ur' ? 'bg-[#0f4c46] font-semibold text-white' : 'text-[color:var(--ink-2)] hover:bg-[color:var(--brand-paper)]'}`}
            aria-pressed={lang === 'ur'}
          >
            اردو
          </button>
        </span>

        {onToggleWorkspace && (
          <button
            type="button"
            onClick={onToggleWorkspace}
            aria-pressed={!!workspaceOpen}
            aria-label={t.ws.open}
            title={t.ws.open}
            className={`rounded-full border p-1.5 transition lg:hidden ${
              workspaceOpen ? 'border-[#0f4c46] bg-[#0f4c46] text-white' : 'border-[color:var(--line)] text-[color:var(--brand-navy)] hover:border-[#0f4c46]'
            }`}
          >
            <IconPanel width={16} height={16} />
          </button>
        )}
      </header>

      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}
