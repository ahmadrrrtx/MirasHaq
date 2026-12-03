'use client';
// Institutional portal shell (plan-portal-v2 M0): UtilityBar · Masthead · MainNav ·
// Breadcrumb · SiteFooter · NoticeBar — fully bilingual via useLang (en/ur + RTL).
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useLang } from '@/components/lang';
import { IconMenu } from '@/components/icons';

export type Crumb = { label: string; labelUr?: string; href?: string };

// Phase 6.5B nav slimming: four primary destinations, everything reference-y
// folded into one "Library" menu (LibraryItem[] below). The full list is still
// reachable from the footer, so nothing was removed from the site.
const NAV: { href: string; key: 'home' | 'agent' | 'calculator' | 'guides' }[] = [
  { href: '/', key: 'home' },
  { href: '/agent', key: 'agent' },
  { href: '/hisse', key: 'calculator' },
  { href: '/guides', key: 'guides' }
];

const LIBRARY: { href: string; key: 'rights' | 'laws' | 'sources' | 'about' }[] = [
  { href: '/rights', key: 'rights' },
  { href: '/laws', key: 'laws' },
  { href: '/sources', key: 'sources' },
  { href: '/about', key: 'about' }
];

// Footer keeps every destination (no dead ends).
const FOOTER_LINKS: { href: string; key: 'home' | 'agent' | 'calculator' | 'guides' | 'rights' | 'laws' | 'sources' | 'demo' | 'about' }[] = [
  ...NAV,
  { href: '/rights', key: 'rights' },
  { href: '/laws', key: 'laws' },
  { href: '/sources', key: 'sources' },
  { href: '/report', key: 'demo' },
  { href: '/about', key: 'about' }
];

/* ————— text size (A- A A+) ————— */
function TextSizeControl() {
  const steps = [0.9, 1, 1.12, 1.25];
  const [i, setI] = useState(1);
  const { t } = useLang();
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem('mh-text-scale'));
      const idx = steps.indexOf(saved);
      const start = idx >= 0 ? idx : 1;
      setI(start);
      document.documentElement.style.fontSize = `${steps[start] * 100}%`;
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const apply = (n: number) => {
    const idx = Math.min(steps.length - 1, Math.max(0, n));
    setI(idx);
    document.documentElement.style.fontSize = `${steps[idx] * 100}%`;
    try { localStorage.setItem('mh-text-scale', String(steps[idx])); } catch { /* ignore */ }
  };
  return (
    <span className="inline-flex items-center gap-1" role="group" aria-label={t.shell.textSize}>
      <button onClick={() => apply(i - 1)} disabled={i === 0} className="rounded px-1.5 py-0.5 text-xs font-semibold text-white/90 hover:bg-white/15 disabled:opacity-40" aria-label="A−">A−</button>
      <button onClick={() => apply(1)} className={`rounded px-1.5 py-0.5 text-xs font-semibold text-white/90 hover:bg-white/15 ${i === 1 ? 'bg-white/20' : ''}`} aria-label="A">A</button>
      <button onClick={() => apply(i + 1)} disabled={i === steps.length - 1} className="rounded px-1.5 py-0.5 text-xs font-semibold text-white/90 hover:bg-white/15 disabled:opacity-40" aria-label="A+">A+</button>
    </span>
  );
}

/* ————— masthead search → /search ————— */
function SearchBox() {
  const router = useRouter();
  const { t } = useLang();
  const [q, setQ] = useState('');
  return (
    <form
      role="search"
      onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`); }}
      className="flex w-full max-w-xs items-center overflow-hidden rounded-md border border-gray-300 bg-white"
    >
      <label htmlFor="mh-search" className="sr-only">{t.shell.searchAria}</label>
      <input
        id="mh-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.shell.searchPh}
        className="min-w-0 flex-1 px-3 py-1.5 text-sm text-gray-800 outline-none"
      />
      <button type="submit" className="bg-[#0f4c46] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#0b3b36]" aria-label={t.shell.searchAria}>⌕</button>
    </form>
  );
}

/* ————— sticky main nav (slim) ————— */
function MainNav() {
  const pathname = usePathname();
  const { t, lang } = useLang();
  const [libOpen, setLibOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isUr = lang === 'ur';
  const inLibrary = LIBRARY.some((l) => pathname.startsWith(l.href));

  // Close both menus on navigation.
  useEffect(() => { setLibOpen(false); setMobileOpen(false); }, [pathname]);

  return (
    <nav aria-label={t.navAria.main} className="sticky top-0 z-40 border-t border-white/10 bg-[#0f4c46] shadow-sm">
      <div className="mx-auto flex max-w-5xl items-center gap-1 px-2 py-1 sm:px-4">
        {/* desktop / tablet primary links */}
        <div className="hidden items-center gap-1 sm:flex">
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
                {t.shell[item.key]}
              </Link>
            );
          })}

          {/* Library — one menu for Rights / Laws / Sources / About */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLibOpen((v) => !v)}
              aria-expanded={libOpen}
              aria-haspopup="true"
              data-testid="nav-library"
              className={`whitespace-nowrap rounded px-3 py-2 text-sm font-medium transition ${
                inLibrary ? 'bg-white text-[#0f4c46]' : 'text-white/90 hover:bg-white/15 hover:text-white'
              }`}
            >
              {lang === 'ur' ? 'لائبریری' : lang === 'roman' ? 'Library' : 'Library'} <span aria-hidden="true">▾</span>
            </button>
            {libOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLibOpen(false)} aria-hidden />
                <ul className="absolute end-0 z-50 mt-1 w-52 overflow-hidden rounded-xl border border-[color:var(--line)] bg-white py-1 shadow-xl">
                  {LIBRARY.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className={`block px-3 py-2 text-sm text-[color:var(--ink)] hover:bg-[#e6f2f1] hover:text-[#0f4c46] ${isUr ? 'nastaliq' : ''}`}
                      >
                        {t.shell[l.key]}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link href="/report" className={`block px-3 py-2 text-sm text-[color:var(--ink)] hover:bg-[#e6f2f1] hover:text-[#0f4c46] ${isUr ? 'nastaliq' : ''}`}>
                      {t.shell.demo}
                    </Link>
                  </li>
                </ul>
              </>
            )}
          </div>
        </div>

        {/* mobile: four primary links scroll, Library opens a sheet */}
        <div className="flex flex-1 items-center gap-1 overflow-x-auto sm:hidden">
          {NAV.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap rounded px-2.5 py-1.5 text-[13px] font-medium ${
                  active ? 'bg-white text-[#0f4c46]' : 'text-white/90'
                }`}
              >
                {t.shell[item.key]}
              </Link>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label={lang === 'ur' ? 'لائبریری کھولیں' : 'Open library'}
          aria-expanded={mobileOpen}
          data-testid="nav-mobile-menu"
          className="rounded px-2.5 py-1.5 text-white/90 sm:hidden"
        >
          <IconMenu width={18} height={18} />
        </button>

        <span className="ms-auto hidden items-center gap-1 pl-2 sm:flex" role="group" aria-label={t.shell.language}>
          <LangMini />
        </span>
      </div>

      {/* mobile library sheet */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 sm:hidden" role="dialog" aria-modal="true" aria-label={lang === 'ur' ? 'لائبریری' : 'Library'}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} aria-hidden />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-bold text-[#12211f]">{lang === 'ur' ? 'لائبریری' : 'Library'}</span>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label={t.agent?.close ?? 'Close'} className="rounded-full border border-[color:var(--line)] px-2.5 py-1 text-xs">✕</button>
            </div>
            <ul className="divide-y divide-[color:var(--line)]">
              {[...LIBRARY, { href: '/report', key: 'demo' as const }].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={`block py-2.5 text-[15px] text-[color:var(--ink)] ${isUr ? 'nastaliq' : ''}`}>{t.shell[l.key]}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </nav>
  );
}

function LangMini() {
  const { lang, setLang } = useLang();
  return (
    <>
      <button onClick={() => setLang('en')} className={`rounded px-2 py-1 text-xs ${lang === 'en' ? 'bg-white text-[#0f4c46] font-semibold' : 'text-white/80 hover:bg-white/15'}`} aria-pressed={lang === 'en'}>EN</button>
      <button onClick={() => setLang('ur')} className={`rounded px-2 py-1 text-xs ${lang === 'ur' ? 'bg-white text-[#0f4c46] font-semibold' : 'text-white/80 hover:bg-white/15'}`} aria-pressed={lang === 'ur'}>اردو</button>
    </>
  );
}

/* ————— full shell ————— */
export function Shell({ children, crumbs }: { children: ReactNode; crumbs?: Crumb[] }) {
  const { t, lang } = useLang();

  return (
    <div className="flex min-h-screen flex-col bg-[#faf7f2]">
      {/* Utility bar */}
      <div className="bg-[#0b3b36] text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
          <p className="text-white/85">{t.shell.notice}</p>
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1" role="group" aria-label={t.shell.language}>
              <LangMini />
            </span>
            <TextSizeControl />
          </span>
        </div>
      </div>

      {/* Masthead */}
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-4">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/icon-192.png" alt="" width={64} height={64} priority className="h-16 w-16" />
            <span>
              <span className="block text-2xl font-semibold tracking-tight text-[#1a1a1a]">MirasHaq</span>
              <span className={`block text-sm font-medium text-[#0f766e] ${lang === 'ur' ? 'nastaliq' : ''}`}>{t.shell.tagline}</span>
            </span>
          </Link>
          <div className="ms-auto hidden md:block">
            <SearchBox />
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-3 md:hidden">
          <SearchBox />
        </div>
      </header>

      <MainNav />

      {/* Breadcrumb */}
      {crumbs && crumbs.length > 0 && (
        <nav aria-label={t.navAria.breadcrumb} className="border-b border-gray-200 bg-white/70">
          <ol className="mx-auto flex max-w-5xl flex-wrap gap-1 px-4 py-2 text-xs text-gray-600">
            {crumbs.map((c, i) => (
              <li key={`${c.label}-${i}`} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden="true">‹</span>}
                {(() => { const txt = lang === 'ur' && c.labelUr ? c.labelUr : c.label; return c.href ? <Link href={c.href} className="hover:text-[#0f766e] hover:underline">{txt}</Link> : <span className="font-medium text-gray-800">{txt}</span>; })()}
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
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/70">{t.shell.quickLinks}</h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              {FOOTER_LINKS.map((n) => (
                <li key={n.href}><Link href={n.href} className="text-white/90 underline-offset-2 hover:underline">{t.shell[n.key]}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/70">{t.shell.notices}</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-white/90">
              <li>{t.shell.n1}</li>
              <li>{t.shell.n2}</li>
              <li>{t.shell.n3}</li>
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/70">{t.shell.trust}</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-white/90">
              <li>{t.shell.t1}</li>
              <li>{t.shell.t2}</li>
              <li>{t.shell.t3}</li>
              <li>{t.shell.t4}</li>
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/70">{t.shell.connect}</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-white/90">
              <li><Link href="/disclaimer" className="underline-offset-2 hover:underline">{t.shell.c1}</Link></li>
              <li><Link href="/about" className="underline-offset-2 hover:underline">{t.shell.c2}</Link></li>
              <li><a href="https://discord.gg/8W7rdYmkh" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">Discord ↗</a></li>
              <li><a href="https://pakistan.gov.pk" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">pakistan.gov.pk ↗</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/15">
          <p className="mx-auto max-w-5xl px-4 py-4 text-xs leading-relaxed text-white/70">{t.shell.copyright}</p>
        </div>
      </footer>
    </div>
  );
}

/* ————— inline notice ————— */
export function NoticeBar({ tone = 'amber', children }: { tone?: 'amber' | 'teal' | 'gray'; children: ReactNode }) {
  const tones = {
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    teal: 'border-teal-100 bg-teal-50 text-teal-900',
    gray: 'border-gray-200 bg-gray-50 text-gray-700'
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${tones[tone]}`}>{children}</div>;
}
