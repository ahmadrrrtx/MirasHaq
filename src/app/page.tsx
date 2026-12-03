'use client';
// Phase 6.5B homepage — plain-language rebuild.
//   Hero (ONE filled primary action) → "Start with your situation" (4 task cards that
//   deep-link an agent intent) → "How it works" (3 steps) → "What you get" strip →
//   trust section BELOW the fold (source chips + fetch dates, engine claim, privacy,
//   engine version, disclaimer). Trust bar and footer stay in the Shell.
// Rules: G1 one primary button per screen · G2 plain words first, term second ·
// G3 one suggested next step · G4 full Urdu parity · G5 no dead links (no demo video,
// so the demo link is not rendered at all).

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import type { HeirGraph } from '@/engine/types';
import { ENGINE_VERSION } from '@/engine/faraid';
import { Shell, NoticeBar } from '@/components/shell';
import { SourceChip, ALL_SOURCES } from '@/components/source-chip';
import { useLang } from '@/components/lang';
import { IconShares, IconCase, IconRoute, IconDraft, IconCheck, IconBook, IconLock } from '@/components/icons';
import { HOME } from '@/lib/home-copy';

type SavedCase = { id: string; name: string; savedAt: string; graph: HeirGraph };
type Lang = 'en' | 'ur' | 'roman';

const WHATSAPP_HELPLINE = 'https://www.1099.gov.pk';

export default function Home() {
  const router = useRouter();
  const { t, lang } = useLang();
  const L = lang as Lang;
  const c = (x: { en: string; ur: string; roman: string }) => x[L] ?? x.en;
  const isUr = lang === 'ur';
  const [cases, setCases] = useState<SavedCase[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('mirashaq:cases');
      if (raw) setCases(JSON.parse(raw) as SavedCase[]);
    } catch { /* corrupted */ }
  }, []);

  function loadCase(k: SavedCase) {
    sessionStorage.setItem('mirashaq:pending', JSON.stringify(k.graph));
    router.push('/hisse');
  }
  function deleteCase(id: string) {
    const next = cases.filter((k) => k.id !== id);
    setCases(next);
    localStorage.setItem('mirashaq:cases', JSON.stringify(next));
  }

  const situationIcons = [IconCase, IconShares, IconRoute, IconDraft];

  const heroSources = useMemo(
    () => ['src-dawn-sc-2026', 'src-plra-punjab', 'src-act2020-nadra'].filter(Boolean),
    []
  );

  return (
    <Shell crumbs={[{ label: t.shell.home }]}>
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:pt-12">
        {/* ————— HERO ————— */}
        <section className="text-center" data-testid="home-hero">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#0f766e]">{c(HOME.heroKicker)}</p>
          <h1
            className={`mx-auto mt-3 max-w-3xl text-3xl font-bold leading-tight tracking-tight text-[#12211f] sm:text-[2.75rem] sm:leading-[1.15] ${
              isUr ? 'nastaliq leading-[1.9]' : ''
            }`}
          >
            {c(HOME.heroH1)}
          </h1>
          <p className={`mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-[color:var(--ink-2)] ${isUr ? 'nastaliq leading-[2]' : ''}`}>
            {c(HOME.heroSub)}
          </p>

          {/* G1: exactly one filled (primary) action on this screen */}
          <div className="mt-7 flex flex-col items-center gap-3">
            <Link
              href="/agent?intent=guided"
              data-testid="home-primary-cta"
              className={`inline-flex w-full max-w-md items-center justify-center gap-2 rounded-xl bg-[#0f4c46] px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[#0b3b36] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f4c46] ${
                isUr ? 'nastaliq' : ''
              }`}
            >
              {c(HOME.ctaPrimary)}
            </Link>
            {/* quiet secondary — not a filled button */}
            <Link
              href="/hisse"
              data-testid="home-secondary-link"
              className={`text-sm font-semibold text-[#0f4c46] underline decoration-[#0f4c46]/40 underline-offset-4 hover:decoration-[#0f4c46] ${
                isUr ? 'nastaliq' : ''
              }`}
            >
              {c(HOME.ctaSecondary)} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <p className={`mx-auto mt-5 max-w-2xl text-[11.5px] leading-relaxed text-[color:var(--ink-3)] ${isUr ? 'nastaliq' : ''}`}>
            {c(HOME.trustLine)}
          </p>
        </section>

        {/* ————— START WITH YOUR SITUATION ————— */}
        <section className="mt-12" aria-labelledby="sit-title" data-testid="home-situations">
          <h2 id="sit-title" className={`text-xl font-bold text-[#12211f] ${isUr ? 'nastaliq' : ''}`}>{c(HOME.situationsTitle)}</h2>
          <p className={`mt-1 text-sm text-[color:var(--ink-2)] ${isUr ? 'nastaliq' : ''}`}>{c(HOME.situationsSub)}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {HOME.situations.map((s, i) => {
              const Icon = situationIcons[i] ?? IconCase;
              return (
                <Link
                  key={s.id}
                  href={s.href}
                  data-testid={`situation-${s.id}`}
                  className="group flex min-h-[104px] flex-col justify-between rounded-2xl border border-[color:var(--line)] bg-white p-4 text-start shadow-sm transition hover:border-[#0f4c46] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f4c46]"
                >
                  <span className="flex items-start gap-2.5">
                    <span className="mt-0.5 text-[#0f766e]" aria-hidden><Icon width={18} height={18} /></span>
                    <span className={`text-[15px] font-semibold leading-snug text-[#12211f] group-hover:text-[#0f4c46] ${isUr ? 'nastaliq leading-[1.9]' : ''}`}>
                      {c(s.title)}
                    </span>
                  </span>
                  {/* G2: the technical term sits second, smaller */}
                  <span className={`mt-2 block ps-7 text-[11px] text-[color:var(--ink-3)] ${isUr ? 'nastaliq' : ''}`}>{c(s.term)}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ————— HOW IT WORKS ————— */}
        <section className="mt-12" aria-labelledby="how-title" data-testid="home-how">
          <h2 id="how-title" className={`text-xl font-bold text-[#12211f] ${isUr ? 'nastaliq' : ''}`}>{c(HOME.howTitle)}</h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {HOME.how.map((h) => (
              <li key={h.n} className="rounded-2xl border border-[color:var(--line)] bg-white p-4">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#e6f2f1] text-xs font-bold text-[#0f4c46]" aria-hidden>{h.n}</span>
                <p className={`mt-2 text-sm leading-relaxed text-[color:var(--ink)] ${isUr ? 'nastaliq leading-[1.95]' : ''}`}>{c(h)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ————— WHAT YOU GET ————— */}
        <section className="mt-12" aria-labelledby="get-title" data-testid="home-get">
          <h2 id="get-title" className={`text-xl font-bold text-[#12211f] ${isUr ? 'nastaliq' : ''}`}>{c(HOME.getTitle)}</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {HOME.get.map((g) => (
              <li key={g.en} className="flex items-start gap-2 rounded-xl border border-[color:var(--line)] bg-white px-3.5 py-3 text-sm text-[color:var(--ink)]">
                <span className="mt-0.5 text-[#0f766e]" aria-hidden><IconCheck width={14} height={14} /></span>
                <span className={isUr ? 'nastaliq leading-[1.9]' : ''}>{c(g)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[color:var(--ink-2)]">
            <a href="tel:1043" className="font-semibold text-[#0f4c46] underline underline-offset-2">1043</a>
            <a href={WHATSAPP_HELPLINE} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0f4c46] underline underline-offset-2">1099 ↗</a>
            <Link href="/rights" className="font-semibold text-[#0f4c46] underline underline-offset-2">
              {lang === 'en' ? 'Ombudsperson routes' : lang === 'ur' ? 'اومبڈسپرسن کے راستے' : 'Ombudsperson ke raaste'}
            </Link>
          </p>
        </section>

        {/* saved cases (only when they exist) */}
        {cases.length > 0 && (
          <section className="mt-10 rounded-2xl border border-[color:var(--line)] bg-white p-4" aria-label={t.home.savedCases}>
            <h2 className={`text-sm font-bold text-[#12211f] ${isUr ? 'nastaliq' : ''}`}>{t.home.savedCases}</h2>
            <ul className="mt-2 divide-y divide-gray-100">
              {cases.map((k) => (
                <li key={k.id} className="flex items-center gap-2 py-2 text-sm">
                  <button onClick={() => loadCase(k)} className="flex-1 text-start font-medium text-[#0f766e] hover:underline">{k.name}</button>
                  <span className="text-xs text-gray-400">{new Date(k.savedAt).toLocaleDateString()}</span>
                  <button onClick={() => deleteCase(k.id)} className="text-red-500 hover:text-red-600" aria-label={`delete ${k.name}`}>✕</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ————— TRUST (below the fold) ————— */}
        <section className="mt-12 rounded-2xl border border-[color:var(--line)] bg-white p-5" aria-labelledby="trust-title" data-testid="home-trust">
          <h2 id="trust-title" className={`text-lg font-bold text-[#12211f] ${isUr ? 'nastaliq' : ''}`}>{c(HOME.trustTitle)}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <p className="rounded-xl bg-[#e6f2f1] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#0b3b36]">
              <span className="mb-1 block text-[#0f4c46]" aria-hidden><IconShares width={15} height={15} /></span>
              <span className={isUr ? 'nastaliq leading-[1.9]' : ''}>{c(HOME.trustMath)}</span>
            </p>
            <p className="rounded-xl bg-[#f3f0ea] px-3 py-2.5 text-[12.5px] leading-relaxed text-[color:var(--ink)]">
              <span className="mb-1 block text-[#0f4c46]" aria-hidden><IconBook width={15} height={15} /></span>
              <span className={isUr ? 'nastaliq leading-[1.9]' : ''}>{c(HOME.trustSources)}</span>
            </p>
            <p className="rounded-xl bg-[#f3f0ea] px-3 py-2.5 text-[12.5px] leading-relaxed text-[color:var(--ink)]">
              <span className="mb-1 block text-[#0f4c46]" aria-hidden><IconLock width={15} height={15} /></span>
              <span className={isUr ? 'nastaliq leading-[1.9]' : ''}>{c(HOME.trustPrivacy)}</span>
            </p>
          </div>

          <p className="mt-4 flex flex-wrap items-center gap-1.5 text-[11px] text-[color:var(--ink-3)]">
            {heroSources.map((id) => <SourceChip key={id} sourceId={id} />)}
            <Link href="/sources" className="rounded-full border border-[color:var(--line)] px-2 py-0.5 hover:border-[#0f4c46] hover:text-[#0f4c46]">
              + {ALL_SOURCES.length - heroSources.length} {t.home.sourcesMore}
            </Link>
            <span className="rounded-full border border-[color:var(--line)] px-2 py-0.5">
              {c(HOME.engineLabel)} v{ENGINE_VERSION}
            </span>
          </p>

          <div className="mt-4">
            <NoticeBar>{lang === 'ur' ? t.home.noticeUr : t.home.noticeEn}</NoticeBar>
            {/* R6 — the disclaimer is literal in the page source, not only in a dict */}
            <p className="mt-2 text-[11px] leading-relaxed text-[color:var(--ink-3)]">
              {lang === 'ur'
                ? 'تعلیمی رہنمائی — قانونی مشورہ (not legal advice) نہیں۔ ادائیگی یا دستخط سے پہلے دفتر سے تصدیق کریں۔'
                : lang === 'roman'
                  ? 'Taleemi rehnumai — not legal advice. Payment ya signature se pehle daftar se tasdeeq karein.'
                  : 'Educational guidance only — not legal advice. Confirm with the office before you pay or sign anything.'}
            </p>
          </div>

          {/* G3: one suggested next step, and it is a quiet link — the primary
              action already lives in the hero, so this must not compete with it. */}
          <p className="mt-4">
            <Link href="/agent?intent=guided" className={`text-sm font-semibold text-[#0f4c46] underline underline-offset-4 ${isUr ? 'nastaliq' : ''}`}>
              {c(HOME.nextCta)} <span aria-hidden="true">→</span>
            </Link>
          </p>
        </section>

        {/* G5: no video URL configured, so nothing renders here (no dead link). */}
        {HOME.demoVideoUrl ? (
          <p className="mt-6 text-center">
            <a href={HOME.demoVideoUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#0f4c46] underline">
              {lang === 'en' ? 'Watch the demo' : lang === 'ur' ? 'ڈیمو دیکھیں' : 'Demo dekhein'}
            </a>
          </p>
        ) : null}

        <footer className="mt-10 flex items-center justify-center gap-3 pb-2 text-[11px] text-[color:var(--ink-3)]">
          <Image src="/icon-192.png" alt="" width={20} height={20} className="h-5 w-5 rounded" />
          <span>{t.home.footerLine}</span>
        </footer>
      </div>
    </Shell>
  );
}
