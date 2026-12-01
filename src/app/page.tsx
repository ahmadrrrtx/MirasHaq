'use client';
// Portal home — simple, professional, agent-first: hero · Miras Agent strip · 4 services ·
// saved cases · notices. Legal gate: source must contain literal "not legal advice".
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { HeirGraph } from '@/engine/types';
import { Shell, NoticeBar } from '@/components/shell';
import { SourceChip, ALL_SOURCES } from '@/components/source-chip';
import { useLang } from '@/components/lang';

type SavedCase = { id: string; name: string; savedAt: string; graph: HeirGraph };

export default function Home() {
  const router = useRouter();
  const { t, lang } = useLang();
  const [cases, setCases] = useState<SavedCase[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('mirashaq:cases');
      if (raw) setCases(JSON.parse(raw) as SavedCase[]);
    } catch { /* corrupted */ }
  }, []);

  function loadCase(c: SavedCase) {
    sessionStorage.setItem('mirashaq:pending', JSON.stringify(c.graph));
    router.push('/flow');
  }
  function deleteCase(id: string) {
    const next = cases.filter((c) => c.id !== id);
    setCases(next);
    localStorage.setItem('mirashaq:cases', JSON.stringify(next));
  }

  const CARDS = [
    { href: '/agent', title: t.home.cards[0].title, ur: t.home.cards[0].ur, desc: t.home.cards[0].desc, cta: t.home.cards[0].cta },
    { href: '/guides', title: t.home.cards[1].title, ur: t.home.cards[1].ur, desc: t.home.cards[1].desc, cta: t.home.cards[1].cta },
    { href: '/guides/fees', title: t.home.cards[2].title, ur: t.home.cards[2].ur, desc: t.home.cards[2].desc, cta: t.home.cards[2].cta },
    { href: '/rights', title: t.home.cards[3].title, ur: t.home.cards[3].ur, desc: t.home.cards[3].desc, cta: t.home.cards[3].cta }
  ];

  return (
    <Shell crumbs={[{ label: t.shell.home }]}>
      <div className="mx-auto max-w-4xl px-4 py-10">
        {/* Hero */}
        <section className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#0f766e]">{t.home.kicker}</p>
          <h1 className={`mt-3 text-3xl font-semibold tracking-tight text-[#1a1a1a] sm:text-5xl ${lang === 'ur' ? 'nastaliq' : ''}`}>
            {t.home.title1} <span className="text-[#0f766e]">{t.home.titleAccent}</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-gray-600">{t.home.sub}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/agent" className="rounded-xl bg-[#0f4c46] px-7 py-3.5 font-semibold text-white shadow-sm transition hover:bg-[#0b3b36]">
              🤖 {t.home.ctaAgent}
            </Link>
            <Link href="/flow" className="rounded-xl border border-gray-300 bg-white px-5 py-3.5 text-sm font-medium text-[#1a1a1a] transition hover:border-[#0f766e]">
              {t.home.ctaFlow}
            </Link>
          </div>
          <p className="mt-3 text-xs text-gray-400">
            <Link href="/report" className="underline hover:text-[#0f766e]">{t.home.ctaDemo}</Link>
          </p>
        </section>

        {/* Agent strip — one clean line into the chat */}
        <section aria-label="Miras Agent" className="mt-8 flex flex-wrap items-center gap-4 rounded-3xl border-2 border-[#0f4c46]/20 bg-white p-5 shadow-md">
          <span className="relative">
            <Image src="/icon-192.png" alt="" width={52} height={52} className="h-[52px] w-[52px] rounded-2xl" />
            <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#0f766e]">{t.home.agentKicker}</p>
            <h2 className="text-lg font-semibold text-[#1a1a1a]">{t.home.agentTitle}</h2>
            <p className="mt-0.5 text-sm leading-relaxed text-gray-600">{t.home.agentSub}</p>
          </div>
          <Link href="/agent" className="rounded-xl bg-[#0f766e] px-5 py-3 text-sm font-semibold text-white hover:opacity-90">
            {t.home.agentOpen}
          </Link>
        </section>

        {/* 4 services */}
        <section aria-label={t.home.cardsTitle} className="mt-6 grid gap-3 sm:grid-cols-2">
          {CARDS.map((c, i) => (
            <Link key={i} href={c.href} className="group rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-[#0f766e] hover:shadow-sm">
              <div className="flex items-baseline gap-2">
                <span className="rounded-md bg-[#0f4c46] px-1.5 py-0.5 text-[10px] font-bold text-white tabular">0{i + 1}</span>
                <h2 className={`font-semibold text-[#1a1a1a] group-hover:text-[#0f766e] ${lang === 'ur' ? 'nastaliq text-base' : ''}`}>{c.title}</h2>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">{c.desc}</p>
              <span className="mt-2 inline-block text-sm font-medium text-[#0f4c46]">{c.cta} →</span>
            </Link>
          ))}
        </section>

        {/* compact sources line */}
        <p className="mt-6 flex flex-wrap items-center justify-center gap-1.5 text-center text-xs text-gray-500">
          <SourceChip sourceId="src-dawn-sc-2026" />
          <SourceChip sourceId="src-plra-punjab" />
          <SourceChip sourceId="src-act2020-nadra" />
          <span className="rounded-full border border-gray-200 px-2 py-0.5">+ {ALL_SOURCES.length - 3} {t.home.sourcesMore}</span>
        </p>

        {/* saved cases */}
        {cases.length > 0 && (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-4">
            <h2 className="font-semibold">{t.home.savedCases}</h2>
            <ul className="mt-2 divide-y divide-gray-100">
              {cases.map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-2 text-sm">
                  <button onClick={() => loadCase(c)} className="flex-1 text-left font-medium text-[#0f766e] hover:underline">{c.name}</button>
                  <span className="text-xs text-gray-400">{new Date(c.savedAt).toLocaleDateString()}</span>
                  <button onClick={() => deleteCase(c.id)} className="text-red-500 hover:text-red-600" aria-label={`delete ${c.name}`}>✕</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-6">
          <NoticeBar>
            {lang === 'ur' ? t.home.noticeUr : 'Educational guidance only — not legal advice. Every claim carries its source and date. Confirm officially before acting. This is an independent platform — not affiliated with any government body.'}
          </NoticeBar>
        </div>

        <footer className="mt-8 pb-4 text-center text-xs text-gray-400">
          {t.home.footerLine} · <Link href="/report" className="underline">{t.home.ctaDemo}</Link>
        </footer>
      </div>
    </Shell>
  );
}
