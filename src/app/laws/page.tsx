'use client';

// Laws — trilingual statute browser (English / Roman Urdu / Urdu) over the
// verified D1 corpus. Summaries are plain-language study notes (LC-checked);
// the original English section text is always one tap away.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Shell } from '@/components/shell';
import { useLang } from '@/components/lang';
import { DICT } from '@/lib/i18n';

type LawLang = 'en' | 'roman' | 'ur';
type Row = {
  key: string;
  slug: string;
  act: string;
  section: string;
  heading: string;
  text: string;
  headingLocalized: string;
  summaryLocalized: string;
  hasTranslation: boolean;
  sourceId: string;
  fetchedAt: string;
  verbatim: boolean;
};

type ActLabel =
  | 'act_mflo' | 'act_tpa' | 'act_lim' | 'act_ppc' | 'act_succ'
  | 'act_lasc' | 'act_wprapb' | 'act_wprakp' | 'act_ida' | 'act_gw';

const ACTS: { slug: string; labelKey: ActLabel }[] = [
  { slug: 'mflo', labelKey: 'act_mflo' },
  { slug: 'succ', labelKey: 'act_succ' },
  { slug: 'lasc', labelKey: 'act_lasc' },
  { slug: 'wpra-pb', labelKey: 'act_wprapb' },
  { slug: 'wpra-kp', labelKey: 'act_wprakp' },
  { slug: 'ida', labelKey: 'act_ida' },
  { slug: 'gw', labelKey: 'act_gw' },
  { slug: 'tpa', labelKey: 'act_tpa' },
  { slug: 'lim', labelKey: 'act_lim' },
  { slug: 'ppc', labelKey: 'act_ppc' }
];

// Official full texts — the PDF is the law; this page is the map to it.
const OFFICIAL: { label: string; labelUr: string; url: string }[] = [
  { label: 'Succession Act 1925 (Part VII + Part X)', labelUr: 'جانشینی قانون 1925', url: 'https://www.sja.gos.pk/assets/BareActs/SUCCESSION%20ACT%201925.pdf' },
  { label: 'LoA & Succession Certificates Act 2020', labelUr: 'خطِ مجازت و جاویدانی قانون 2020', url: 'https://pakistancode.gov.pk/english/UY2FqaJw1-apaUY2Fqa-apaUY2NpapZi-sg-jjjjjjjjjjjjj' },
  { label: 'Punjab Women’s Property Rights Act 2021', labelUr: 'پنجاب خواتین جائیداد قانون 2021', url: 'https://leap.unep.org/countries/pk/national-legislation/punjab-enforcement-womens-property-rights-act-2021' },
  { label: 'KP Women’s Property Rights Act 2019', labelUr: 'خیبرپختونخوا خواتین جائیداد قانون 2019', url: 'https://kpcode.kp.gov.pk/uploads/The_Khyber_Pakhtunkhwa_Enforcement_of_Womens_Property_Rights_Act_2019.pdf' },
  { label: 'Illegal Dispossession Act 2005', labelUr: 'غیر قانونی قبضہ قانون 2005', url: 'https://sja.gos.pk/assets/Updated_Laws/ILLEGAL%20DISPOSSESSION%20ACT,%202005%20.pdf' },
  { label: 'Guardian and Wards Act 1890', labelUr: 'سرپرست و زیرِ نگہداشت قانون 1890', url: 'https://ma-law.org.pk/pdflaw/The%20Guardian%20and%20Wards%20Act.pdf' },
  { label: 'Transfer of Property Act 1882', labelUr: 'جائیداد کی منتقلی قانون 1882', url: 'https://www.pakistancode.gov.pk/pdffiles/administrator77923ce792b475e339e1f46ba0442da3.pdf' },
  { label: 'NADRA — Succession Facilitation Unit', labelUr: 'نادرا — جانشینی سہولت یونٹ', url: 'https://www.nadra.gov.pk/identityDocument/certificates/succession' }
];

export default function LawsPage() {
  const { lang } = useLang();
  const ur = lang === 'ur';
  const d = DICT[ur ? 'ur' : 'en'];
  const L = d.laws;

  const [q, setQ] = useState('');
  const [act, setAct] = useState('');
  const [cl, setCl] = useState<LawLang>('en');
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const seq = useRef(0);

  const load = useCallback(async (query: string, actSlug: string, langX: LawLang) => {
    const id = ++seq.current;
    setLoading(true);
    setErr('');
    try {
      const params = new URLSearchParams({ q: query, lang: langX, limit: '30' });
      if (actSlug) params.set('act', actSlug);
      const res = await fetch(`/api/laws?${params.toString()}`);
      const data = (await res.json()) as { ok?: boolean; error?: string; total?: number; results?: Row[] };
      if (id !== seq.current) return;
      if (data.error === 'rate_limited') { setErr(ur ? 'ڈیڑھ منٹ رک کر دوبارہ کوشش کریں۔' : 'Slow down — try again in a minute.'); return; }
      if (!data.ok) { setErr(ur ? 'لوڈ نہیں ہو سکا — دوبارہ کوشش کریں۔' : 'Could not load — try again.'); return; }
      setRows(data.results ?? []);
      setTotal(data.total ?? 0);
    } catch {
      if (id === seq.current) setErr(ur ? 'لوڈ نہیں ہو سکا — دوبارہ کوشش کریں۔' : 'Could not load — try again.');
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [ur]);

  useEffect(() => {
    const t = setTimeout(() => void load(q, act, cl), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [q, act, cl, load]);

  const langBtn = (v: LawLang, label: string) => (
    <button
      key={v}
      type="button"
      onClick={() => setCl(v)}
      aria-pressed={cl === v}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        cl === v
          ? 'bg-[#0f4c46] text-white'
          : 'border border-[color:var(--line)] bg-white text-[color:var(--brand-navy)] hover:border-[#0f4c46]'
      }`}
    >
      {label}
    </button>
  );

  return (
    <Shell>
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-widest text-[#0f766e]">MirasHaq · {L.title}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[color:var(--brand-navy)] sm:text-3xl">{L.title}</h1>
        <p className="mt-1 text-sm text-[color:var(--ink-2)]">{L.sub}</p>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
          {L.disclaimer}
        </div>

        <details className="mt-3 rounded-xl border border-[color:var(--line)] bg-white px-3 py-2">
          <summary className="cursor-pointer text-xs font-semibold text-[#0f4c46]">{ur ? L.officialTexts : L.officialTexts}</summary>
          <ul className="mt-2 space-y-1">
            {OFFICIAL.map((o) => (
              <li key={o.url} className="text-[11px] leading-relaxed">
                <a href={o.url} target="_blank" rel="noopener noreferrer" className="text-[#0f766e] hover:underline">
                  {ur ? o.labelUr : o.label} ↗
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] leading-relaxed text-[color:var(--ink-3)]">{L.officialNote}</p>
        </details>

        {/* search + filters */}
        <div className="mt-4 space-y-3">
          <label className="sr-only" htmlFor="laws-q">{L.searchPh}</label>
          <input
            id="laws-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={L.searchPh}
            className="w-full rounded-2xl border border-[color:var(--line)] bg-white px-4 py-3 text-sm shadow-sm focus:border-[color:var(--brand-teal)] focus:outline-none focus:ring-2 focus:ring-[color:var(--brand-teal)]/25"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAct('')}
              aria-pressed={act === ''}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${act === '' ? 'bg-[#0f4c46] text-white' : 'border border-[color:var(--line)] bg-white text-[color:var(--brand-navy)]'}`}
            >
              {L.all}
            </button>
            {ACTS.map((a) => (
              <button
                key={a.slug}
                type="button"
                onClick={() => setAct(a.slug === act ? '' : a.slug)}
                aria-pressed={act === a.slug}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${act === a.slug ? 'bg-[#0f4c46] text-white' : 'border border-[color:var(--line)] bg-white text-[color:var(--brand-navy)] hover:border-[#0f4c46]'}`}
              >
                {L[a.labelKey]}
              </button>
            ))}
            <span className="ms-auto flex items-center gap-1" role="group" aria-label="Language">
              {langBtn('en', L.langEn)}
              {langBtn('roman', L.langRoman)}
              {langBtn('ur', L.langUr)}
            </span>
          </div>
        </div>

        <p className="mt-3 text-xs text-[color:var(--ink-3)]" aria-live="polite">
          {loading ? L.loading : L.count.replace('{n}', String(rows.length)) + (act ? ` / ${total}` : '')}
        </p>
        {err && <p className="mt-2 text-xs font-medium text-red-600">{err}</p>}

        {/* results */}
        <ul className="mt-2 space-y-2">
          {rows.map((r) => {
            const isOpen = open === r.key;
            return (
              <li key={r.key} id={`${r.slug}-${r.section}`} className="scroll-mt-24 rounded-xl border border-[color:var(--line)] bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : r.key)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start gap-3 px-4 py-3 text-start"
                >
                  <span className="mt-0.5 shrink-0 rounded-md bg-[#0f4c46]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#0f4c46]">
                    s.{r.section}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-snug text-[color:var(--brand-navy)]">
                      {cl === 'en' || !r.hasTranslation ? r.heading : r.headingLocalized}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[color:var(--ink-3)]">{r.act}</span>
                  </span>
                  <span aria-hidden className={`mt-1 shrink-0 text-[color:var(--ink-3)] transition ${isOpen ? 'rotate-180' : ''}`}>▾</span>
                </button>
                {isOpen && (
                  <div className="border-t border-[color:var(--line)] px-4 py-3 text-sm leading-relaxed">
                    {cl !== 'en' && r.summaryLocalized && (
                      <div className="mb-2">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#0f766e]">{L.summaryLabel}</p>
                        <p className={cl === 'ur' ? 'text-[15px] leading-[2]' : ''}>{r.summaryLocalized}</p>
                      </div>
                    )}
                    {cl === 'en' && r.hasTranslation && (
                      <div className="mb-2">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#0f766e]">{L.summaryLabel}</p>
                        <p>{r.summaryLocalized || '—'}</p>
                      </div>
                    )}
                    <details>
                      <summary className="cursor-pointer text-xs font-semibold text-[#0f4c46]">{L.originalLabel}</summary>
                      <p className="mt-2 whitespace-pre-line text-[13px] text-[color:var(--ink-2)]">{r.text}</p>
                    </details>
                    <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px] text-[color:var(--ink-3)]" dir="ltr">
                      <span>{r.act} · s.{r.section}</span>
                      <span className={`rounded-full border px-1.5 py-0.5 ${r.verbatim ? 'border-gray-200 bg-gray-50' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
                        {r.verbatim ? (ur ? L.provOfficial : L.provOfficial) : (ur ? L.provSummary : L.provSummary)}
                      </span>
                      <span>· fetched {r.fetchedAt}</span>
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {!loading && rows.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-[color:var(--line)] bg-white/60 px-4 py-10 text-center text-sm text-[color:var(--ink-3)]">
            {L.empty}
          </div>
        )}
      </div>
    </Shell>
  );
}
