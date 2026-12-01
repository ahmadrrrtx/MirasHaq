'use client';
// Institutional portal shell (docs/plan-portal-v2 M0): UtilityBar · Masthead · MainNav ·
// Breadcrumb · SiteFooter · NoticeBar. Style = government-grade; identity = independent
// educational platform (NOT a government website — permanent notice, red line).
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';

export type Crumb = { label: string; href?: string };

const NAV: { href: string; en: string; ur: string }[] = [
  { href: '/', en: 'Home', ur: 'ہوم' },
  { href: '/flow', en: 'Hisse Calculator', ur: 'حساب' },
  { href: '/guides', en: 'Guides', ur: 'رہنمائی' },
  { href: '/rights', en: 'Haqooq', ur: 'حقوق' },
  { href: '/sources', en: 'Sources', ur: 'ماخذ' },
  { href: '/report', en: 'Demo', ur: 'ڈیمو' },
  { href: '/about', en: 'About', ur: 'تعارف' }
];

/* ————— text size (A- A A+) ————— */
function TextSizeControl() {
  const steps = [0.9, 1, 1.12, 1.25];
  const [i, setI] = useState(1);
  useEffect(() => {
    const saved = Number(localStorage.getItem('mh-text-scale'));
    const idx = steps.indexOf(saved);
    const start = idx >= 0 ? idx : 1;
    setI(start);
    document.documentElement.style.fontSize = `${steps[start] * 100}%`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const apply = (n: number) => {
    const idx = Math.min(steps.length - 1, Math.max(0, n));
    setI(idx);
    document.documentElement.style.fontSize = `${steps[idx] * 100}%`;
    localStorage.setItem('mh-text-scale', String(steps[idx]));
  };
  return (
    <span className="inline-flex items-center gap-1" role="group" aria-label="Text size">
      <button onClick={() => apply(i - 1)} disabled={i === 0} className="rounded px-1.5 py-0.5 text-xs font-semibold text-white/90 hover:bg-white/15 disabled:opacity-40" aria-label="Decrease text size">A−</button>
      <button onClick={() => apply(1)} className={`rounded px-1.5 py-0.5 text-xs font-semibold text-white/90 hover:bg-white/15 ${i === 1 ? 'bg-white/20' : ''}`} aria-label="Reset text size">A</button>
      <button onClick={() => apply(i + 1)} disabled={i === steps.length - 1} className="rounded px-1.5 py-0.5 text-xs font-semibold text-white/90 hover:bg-white/15 disabled:opacity-40" aria-label="Increase text size">A+</button>
    </span>
  );
}

/* ————— EN / اردو nav labels ————— */
function LangToggle({ lang, setLang }: { lang: 'en' | 'ur'; setLang: (l: 'en' | 'ur') => void }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs" role="group" aria-label="Language">
      <button onClick={() => setLang('en')} className={`rounded px-2 py-0.5 ${lang === 'en' ? 'bg-white text-[#0f4c46] font-semibold' : 'text-white/85 hover:bg-white/15'}`} aria-pressed={lang === 'en'}>EN</button>
      <button onClick={() => setLang('ur')} className={`rounded px-2 py-0.5 font-medium ${lang === 'ur' ? 'bg-white text-[#0f4c46] font-semibold' : 'text-white/85 hover:bg-white/15'}`} aria-pressed={lang === 'ur'}>اردو</button>
    </span>
  );
}

/* ————— masthead search → /search ————— */
function SearchBox() {
  const router = useRouter();
  const [q, setQ] = useState('');
  return (
    <form
      role="search"
      onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`); }}
      className="flex w-full max-w-xs items-center overflow-hidden rounded-md border border-gray-300 bg-white"
    >
      <label htmlFor="mh-search" className="sr-only">Search guides, fees, sources</label>
      <input
        id="mh-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search guides, fees, sources…"
        className="min-w-0 flex-1 px-3 py-1.5 text-sm text-gray-800 outline-none"
      />
      <button type="submit" className="bg-[#0f4c46] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#0b3b36]" aria-label="Search">⌕</button>
    </form>
  );
}

/* ————— sticky main nav ————— */
function MainNav({ lang }: { lang: 'en' | 'ur' }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="sticky top-0 z-40 border-t border-white/10 bg-[#0f4c46] shadow-sm">
      <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 py-1 sm:px-4">
        {NAV.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`whitespace-nowrap rounded px-3 py-2 text-sm font-medium transition ${
                active ? 'bg-white text-[#0f4c46]' : 'text-white/90 hover:bg-white/15 hover:text-white'
              }`}
            >
              {lang === 'ur' ? item.ur : item.en}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/* ————— full shell ————— */
export function Shell({ children, crumbs, langDefault }: { children: ReactNode; crumbs?: Crumb[]; langDefault?: 'en' | 'ur' }) {
  const [lang, setLangState] = useState<'en' | 'ur'>(langDefault ?? 'en');
  useEffect(() => {
    const saved = localStorage.getItem('mh-lang');
    if (saved === 'ur' || saved === 'en') setLangState(saved);
  }, []);
  const setLang = (l: 'en' | 'ur') => { setLangState(l); localStorage.setItem('mh-lang', l); };

  return (
    <div className="flex min-h-screen flex-col bg-[#faf7f2]">
      {/* Utility bar */}
      <div className="bg-[#0b3b36] text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
          <p className="text-white/85">
            <strong className="text-white">Independent educational platform</strong> · not a government website · not legal advice
          </p>
          <span className="flex items-center gap-3">
            <LangToggle lang={lang} setLang={setLang} />
            <TextSizeControl />
          </span>
        </div>
      </div>

      {/* Masthead */}
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-4">
          <Link href="/" className="flex items-center gap-3" aria-label="MirasHaq home">
            <Image src="/icon-192.png" alt="" width={64} height={64} priority className="h-16 w-16" />
            <span>
              <span className="block text-2xl font-semibold tracking-tight text-[#1a1a1a]">MirasHaq</span>
              <span className="block text-sm font-medium text-[#0f766e]">میراث حق — Pakistan ka sourced inheritance guide</span>
            </span>
          </Link>
          <div className="ml-auto hidden md:block">
            <SearchBox />
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-3 md:hidden">
          <SearchBox />
        </div>
      </header>

      <MainNav lang={lang} />

      {/* Breadcrumb */}
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="border-b border-gray-200 bg-white/70">
          <ol className="mx-auto flex max-w-5xl flex-wrap gap-1 px-4 py-2 text-xs text-gray-600">
            {crumbs.map((c, i) => (
              <li key={`${c.label}-${i}`} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden="true">›</span>}
                {c.href ? <Link href={c.href} className="hover:text-[#0f766e] hover:underline">{c.label}</Link> : <span className="font-medium text-gray-800">{c.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
      )}

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="mt-12 bg-[#0f4c46] text-white">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/70">Quick links</h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              {NAV.slice(0, 5).map((n) => (
                <li key={n.href}><Link href={n.href} className="text-white/90 underline-offset-2 hover:underline">{n.en}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/70">Notices</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-white/90">
              <li><strong>Educational guidance only — not legal advice.</strong> Official confirmation required.</li>
              <li>This is an <strong>independent</strong> platform — not affiliated with any government body.</li>
              <li>No CNIC, documents or audio are stored; cases stay on your device.</li>
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/70">Trust</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-white/90">
              <li>14 sourced citations · fetched dates shown</li>
              <li>Deterministic engine · 36 tested vectors</li>
              <li>Engine v0.1.0 · disclaimer v1</li>
              <li>Last reviewed: 1 Dec 2026</li>
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/70">Connect</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-white/90">
              <li><Link href="/disclaimer" className="underline-offset-2 hover:underline">Full disclaimer & privacy</Link></li>
              <li><Link href="/about" className="underline-offset-2 hover:underline">About & how it works</Link></li>
              <li><a href="https://discord.gg/8W7rdYmkh" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Community (Discord) ↗</a></li>
              <li><a href="https://pakistan.gov.pk" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Reference portal: pakistan.gov.pk ↗</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/15">
          <p className="mx-auto max-w-5xl px-4 py-4 text-xs text-white/70">
            © 2026 MirasHaq · میراث حق — independent educational tool. Not legal advice, not a government service.
            Every claim on this site carries its source and date.
          </p>
        </div>
      </footer>
    </div>
  );
}

/* ————— inline notice ————— */
export function NoticeBar({ tone = 'amber', children }: { tone?: 'amber' | 'teal' | 'gray'; children: ReactNode }) {
  const tones = {
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    teal: 'border-teal-200 bg-teal-50 text-teal-900',
    gray: 'border-gray-200 bg-gray-50 text-gray-700'
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}
