'use client';
// MirasHaq Report — Hisse · Raasta · Papers · Haqooq · Sources (design-spec §2/§3.4)
// Engine computes (server); UI only renders + cites. Every claim → source chip.
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { HeirGraph, ReportOutput } from '@/engine/types';
import { DEMO_GRAPH, DEMO_LABEL } from '@/lib/demo';
import { useLang } from '@/components/lang';
import { REL_LABELS } from '@/lib/labels';
import { Shell } from '@/components/shell';
import sourcesData from '@k/sources.json';
import routesData from '@k/plra-intiqal.json';
import rightsData from '@k/rights-rules.json';
import ombudData from '@k/ombudsperson.json';
import nadraData from '@k/nadra-route.json';
import costsData from '@k/costs.json';
import routingData from '@k/asset-routing.json';

type Source = { id: string; publisher: string; title: string; url: string; fetchedAt: string };
const SOURCES = (sourcesData as { sources: Source[] }).sources;
const sourceById = (id: string) => SOURCES.find((s) => s.id === id);

const OBAKE = ['#0072B2', '#009E73', '#E69F00', '#CC79A7', '#56B4E9', '#0f766e']; // Okabe-Ito + brand teal

/* ————— Urdu display maps (report body is data-driven; these translate the data) ————— */
const SC_UR = {
  name: 'جاویدانی سرٹیفکیٹ / خطِ مجازت (NADRA)',
  steps: ['درخواست (ورثہ + مرحوم کی تفصیلات)', 'ورثہ اور اثاثوں کا اعلان', 'عام اعلان (نوٹس)', 'درخواست دہندگان کی بائیو میٹرک تصدیق', 'جاری یا رد (رد → عدالت کا راستہ)'],
  feeNote: 'آئینی: اثاثے 1 لاکھ یا زیادہ → روپے 20,000؛ اس سے کم → 10,000 (Act 2020)'
};
const FRC_UR = {
  name: 'فیملی رجسٹریشن سرٹیفکیٹ (FRC)',
  feeNote: 'تقریباً روپے 1,000 (فیس فہرست 30 اگست 2026 — استعمال سے پہلے دوبارہ چیک کریں)',
  proves: 'ورثہ کی فہرست ثابت کرتا ہے'
};
const PROC_UR: Record<string, { name: string; steps: string[]; feeNote?: string; caveat?: string }> = {
  'punjab-intiqal': {
    name: 'انتقال — زمین کی منتقلی (پنجاب)',
    steps: ['وراثتی دستاویزات حاصل کریں (جہاں ضروری SC/LoA)', '5 منتقلی دستاویزیں تیار کریں (PLRA / پکیرہ کے مطابق)', 'تعلقہ محکمہ جائیداد (پٹواری / ای سی) میں درج کریں', 'ضروری تصدیق + اعلان / نوٹس', 'تہsil حکم → حقِ ملکیت ریکارڈ میں منتقلی درج'],
    caveat: 'ضلع کے دفترروں کی فہرست تصدیق شدہ نہیں — ہمیشہ اپنے تہsil پر تصدیق کریں'
  },
  'bank-sc': {
    name: 'بینک اکاؤنٹ اور لاکر',
    steps: ['جاویدانی سرٹیفکیٹ حاصل کریں', 'ادارے میں SC + شناختی کارڈ پیش کریں', 'ہدایت کے مطابک رسائی / منتقلی']
  },
  'society-transfer': {
    name: 'سوسائٹی / پلاٹ منتقلی',
    steps: ['وراثتی دستاویزات + ورثہ کے NOC کے ساتھ درخواست', 'سوسائٹی منتقلی خط جاری کرتی ہے (اپنی فیس فہرست)', 'ضوابط / رجسٹرار کے مطابق منتقلی رجسٹر'],
    feeNote: 'نگرانی: ایک کیس میں خط کی فیس روپے 1,50,000 — سوسائٹی-خصوصی، اپنی چیک کریں'
  },
  'vehicle-transfer': {
    name: 'گاڑی منتقلی (ایکسائز)',
    steps: ['وراثتی دستاویزات', 'ایکسائز اینڈ ٹیکسیشن منتقلی تشریعات + فیس']
  }
};
const OVERSEAS_UR = [
  'سفارت سے تصدیق شدے خاص PoA → MoFA تصدیق → تہsil (نگرانی میں دیکھا گیا راستہ)',
  'بائیو میٹرک لازمی: Pak ID ایپ / سفارت خانوں سے — SFU راستے میں ہر وارث کا',
  'FRC لیں — CNIC اور NICOP کی الجھن عام ہے (بیرونِ ملک کا عملی راستہ)'
];
const ROUTING_UR: Record<string, { route: string; authority: string }> = {
  'Bank / savings / locker': { route: 'جاویدانی سرٹیفکیٹ', authority: 'NADRA (ICT, پنجاب, KPK) → عدالت (سندھ)' },
  'Land (Punjab)': { route: 'انتقال (منتقلی)', authority: 'PLRA / ڈپٹی کمشنر' },
  'Society plot': { route: 'سوسائٹی منتقلی خط (فیس مثال Rs 1,50,000)', authority: 'سوسائٹی مینجمنٹ + رجسٹرار (ضوابط کے مطابق)' },
  'Whole estate (all property)': { route: 'خطِ مجازت', authority: 'NADRA + عدالت' },
  'Vehicle': { route: 'ایکسائز اینڈ ٹیکسیشن + وراثتی دستاویزات', authority: 'صوبائی ایکسائز و ٹیکسیشن' },
  'Pension / gratuity': { route: 'امپلائر پنشن سیل + جاویدانی سرٹیفکیٹ', authority: 'امپلائر + NADRA' },
  'Overseas assets': { route: 'سفارت سے تصدیق شدہ PoA + مقامی وراثتی راستہ', authority: 'سفارت + مقامی عدالتیں' }
};
const RIGHTS_UR: Record<string, string> = {
  'sc-non-delay': 'سپریم کورٹ نے 15 نومبر 2026 کو کہا کہ ادارے وراثت کی کارروائی کو مصنوعی طور پر نہیں روک سکتے — قانون جو پہلے سے دیتا ہے ورثے کو انتہائی طور پر منتظر نہیں رکھا جا سکتا۔',
  'share-waiver-notice': 'اگر کوئی آپ سے اپنا حصّہ چھوڑنے کو کہے: وساطت/چھوڑنے سے پہلے اطلاع پانے اور بات کا حق آپ کو ہے۔ دباؤ میں دستخط نہ کریں — سپریم کورٹ نے ہر وارث کے اطلاع کے حق کی تصدیق کی ہے۔',
  'minor-guardian': 'کم عمر وارث کا حصّہ ولی/سرپرست کے بغیر جاری نہیں ہو سکتا (Guardians and Wards Act, 1890). بچے کو رقم ملنے سے پہلے عدالت/سرپرست کا مرحلہ متوقع کریں۔',
  'women-property-ombudsperson': 'جن خواتین سے ان کی وراثت یا جائیداد روکی گئی ہے، وہ صوبائی ombudsperson کے پاس مفت شکایت دائر کر سکتی ہیں — وکیل کی ضرورت نہیں۔ 15 دن میں تحقیق، ترجیحاً 60 دن میں حکم، ضلعی انتظام 7 دن میں پابندی کرے۔',
  'ombudsperson-despite-suit': 'جب عدالت میں مقدمہ چل رہا ہو تب بھی ombudsperson کارروائی کر سکتا ہے (Lahore High Court, PLD 2023 Lahore 711)۔',
  'dowry-criminal-pointer': 'جاہری زور یا ظلم سے جڑے الزام جزائی دفعات لگوا سکتے ہیں (PPC 498-A / Criminal Law (Amendment) Act 2016). یہ قانونی مدد کا اشارہ ہے — خود بخود دعویٰ نہیں۔',
  'market-rent-deprivation': 'اگر آپ کو اپنی جائیداد سے رکھا گیا ہو، ombudsperson محرومی کے دور کا مارکیٹ کرایہ دے سکتا ہے (Punjab Act X of 2021, s.8)۔'
};
const OMBUD_UR = {
  headline: 'پنجاب: مئی 2025 سے خالی · 4,000+ شکایات زیرِ التواء',
  cadence: 'مفت شکایت، وکیل ضروری نہیں · DC تحقیق 15 دن · حکم ≤60 دن · پابندی 7 دن · محرومی پر مارکیٹ کرایہ',
  caveat: 'خالی پن کے باوجود قانون باقی ہے — شکایات ابھی دائر ہو سکتی ہیں؛ LHC نے ombudsperson کا اختیار برقرار رکھا ہے'
};
const DISPUTE_UR = {
  head: 'تنازعہ کا اشارہ — بیٹی/بہن کا حصّہ روکا گیا',
  body: 'کلاسکل قاعدہ: والد زندہ ہو تو والد کی خطے کی چھوٹی بیٹی/بہن کا حصّہ رک سکتا ہے۔ اگر نام غائب ہو یا حصّہ نہ ملے، راستہ ہے:',
  l1: 'سپریم کورٹ: وراثت کے مقدمات میں مصنوعی تاخیر کے خلاف فیصلہ (15 نومبر 2026)',
  l2: 'LHC (PLD 2023 Lahore 711): ombudsperson کا اختیار تب بھی ہے جب civil court مقدمہ لے چکا ہو',
  l3: 'نیچے Haqooq کارڈ میں پنجاب ombudsperson کا راستہ + خالی دفتر کا اشارہ'
};

function pct(n: number, d: number): string {
  return `${Math.round((n / d) * 100)}%`;
}

function Chip({ children, tone = 'teal' }: { children: React.ReactNode; tone?: 'teal' | 'amber' | 'gray' | 'red' }) {
  const tones = {
    teal: 'bg-teal-50 text-teal-800 border-teal-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    gray: 'bg-gray-100 text-gray-600 border-gray-200',
    red: 'bg-red-50 text-red-700 border-red-200'
  };
  return <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

function SourceChip({ sourceId }: { sourceId: string }) {
  const s = sourceById(sourceId);
  if (!s) return <Chip tone="amber">source missing — offline step</Chip>;
  const domain = new URL(s.url).hostname.replace('www.', '');
  return (
    <a
      href={s.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-600 hover:border-teal-400 hover:text-teal-700"
      title={`${s.title} — fetched ${s.fetchedAt}`}
    >
      {domain} · {s.fetchedAt} ↗
    </a>
  );
}

function Section({ title, titleUrdu, id, n, children }: { title: string; titleUrdu: string; id?: string; n?: number; children: React.ReactNode }) {
  return (
    <section id={id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm scroll-mt-20">
      <h2 className="text-lg font-semibold text-[#1a1a1a]">
        {n !== undefined && <span className="mr-1 text-[#0f4c46] tabular">{n}.</span>}
        {title} <span className="font-normal text-[#0f766e]">{titleUrdu}</span>
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function ReportPage() {
  const [report, setReport] = useState<ReportOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { t: tr, lang } = useLang();
  const ur = lang === 'ur';
  const [graph, setGraph] = useState<HeirGraph>(DEMO_GRAPH);
  const [isDemo, setIsDemo] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [voiceProbe, setVoiceProbe] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [refNo] = useState(() => `MH-26-${Math.random().toString(36).slice(2, 7).toUpperCase()}`);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let payload: HeirGraph = DEMO_GRAPH;
      try {
        const stored = sessionStorage.getItem('mirashaq:graph');
        if (stored) {
          const parsed = JSON.parse(stored) as HeirGraph;
          if (parsed && Array.isArray(parsed.heirs) && parsed.marhum) {
            payload = parsed;
            setIsDemo(false);
          }
        }
      } catch { /* corrupt storage → demo */ }
      setGraph(payload);
      try {
        const res = await fetch('/api/report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || data.error) setError(data.message ?? 'Report unavailable');
        else setReport(data as ReportOutput);
      } catch {
        if (!cancelled) setError('Network error — could not reach the engine');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const assetProcedure: Record<string, string> = {
    bank: 'bank-sc',
    land: 'punjab-intiqal',
    society: 'society-transfer',
    vehicle: 'vehicle-transfer'
  };
  const procedures = (routesData as { procedures: { id: string; name: string; authority: string; needsSc: boolean | string; steps: string[]; sourceId: string; feeNote?: string; caveat?: string }[] }).procedures;
  const rights = (rightsData as { flags: { id: string; severity: string; text: string; sourceId: string }[] }).flags;
  const ombud = (ombudData as { jurisdictions: { id: string; status: string; headline: string; cadence: string; sourceId: string; caveat?: string }[] }).jurisdictions;
  const punjabOmbud = ombud.find((o) => o.id === 'PUNJAB');
  const scRoute = (nadraData as { routes: { id: string; name: string; steps: string[]; feeNote: string; sourceId: string; helpline?: string[] }[] }).routes.find((r) => r.id === 'nadra-sc-loa')!;
  const frc = (nadraData as { routes: { id: string; name: string; feeNote: string; sourceId: string }[] }).routes.find((r) => r.id === 'frc')!;
  const fees = (costsData as { fees: { id: string; label: string; amountPkr: number; sourceId: string; confidence?: string; note?: string }[] }).fees;

  const heirById = new Map(graph.heirs.map((h) => [h.id, h]));
  const awardable = report?.shares.filter((s) => !s.blocked && s.fraction) ?? [];

  return (
    <Shell crumbs={[{ label: tr.shell.home, href: '/' }, { label: isDemo ? tr.report.crumbDemo : tr.report.crumbMine }]}>
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      {/* Letterhead (official-document treatment) */}
      <header className="rounded-2xl border-2 border-[#0f4c46]/25 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start gap-4">
          <Image src="/icon-192.png" alt="" width={56} height={56} className="h-14 w-14" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0f4c46]">{tr.report.kicker}</p>
            <h1 className={`text-xl font-semibold text-[#1a1a1a] ${lang === 'ur' ? 'nastaliq' : ''}`}>{tr.report.titleEn}</h1>
            <p className="text-sm text-gray-500">{isDemo ? tr.report.subtitleDemo : tr.report.subtitleMine}</p>
          </div>
          <dl className="text-right text-xs text-gray-600 tabular">
            <div><dt className="inline font-semibold">{tr.report.ref}:</dt> <dd className="inline">{refNo}</dd></div>
            <div><dt className="inline font-semibold">{tr.report.date}:</dt> <dd className="inline">{new Date().toISOString().slice(0, 10)}</dd></div>
            <div className="mt-1 flex justify-end gap-1.5">
              {report && <Chip tone="gray">{tr.report.engineChip} {report.engineVersion}</Chip>}
            </div>
          </dl>
        </div>
      </header>

      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
        {lang === 'ur' ? (
          <><strong>{tr.report.disclaimerUr.split('۔')[0]}۔</strong> {tr.report.disclaimerUr.split('۔').slice(1).join('۔').trim()}</>
        ) : (
          <><strong>Educational guidance only — not legal advice.</strong> Every claim below shows its source and date. Official confirmation is required before acting.</>
        )}
      </div>

      {/* Contents (document TOC) */}
      <nav aria-label="Report contents" className="mt-4 rounded-xl border border-gray-200 bg-white p-4 text-sm shadow-sm">
        <p className="font-semibold text-[#0f4c46]">{tr.report.contents}</p>
        <ol className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
          {tr.report.toc.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="text-gray-700 underline-offset-2 hover:text-[#0f766e] hover:underline">{label}</a>
            </li>
          ))}
        </ol>
      </nav>

      {error && !report && (
        <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error} — <Link className="underline" href="/">{tr.flow.back} · {tr.flow.homeLink}</Link>
        </div>
      )}

      {!report && !error && (
        <div className="mt-8 animate-pulse space-y-4" aria-busy="true" aria-label="Computing report">
          <div className="h-40 rounded-2xl bg-gray-100" />
          <div className="h-32 rounded-2xl bg-gray-100" />
        </div>
      )}

      {report && (
        <div className="mt-5 space-y-5">
          {/* HISSE */}
          <Section id="hisse" n={1} title={tr.report.sec[0].t} titleUrdu={tr.report.sec[0].u}>
            {report.flags.aulRadd && (
              <div className="mb-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
                {ur ? <>خصوصی اصلاح لاگو: <strong>{report.flags.aulRadd}</strong> — انجن نے اس کمی کے لیے کلاسکل قاعدہ اپنایا۔</> : <>Special adjustment applied: <strong>{report.flags.aulRadd}</strong> — the engine followed the classical rule for this combination.</>}
              </div>
            )}
            {/* stacked bar */}
            <div className="flex h-8 w-full overflow-hidden rounded-lg border border-gray-200" role="img" aria-label="Share distribution bar">
              {awardable.map((s, i) => (
                <div
                  key={s.heirId}
                  style={{ width: pct(s.fraction!.n, s.fraction!.d), backgroundColor: OBAKE[i % OBAKE.length] }}
                  className="h-full"
                  title={`${heirById.get(s.heirId)?.rel ?? s.heirId}: ${pct(s.fraction!.n, s.fraction!.d)}`}
                />
              ))}
            </div>
            <ul className="mt-4 divide-y divide-gray-100">
              {awardable.map((s, i) => {
                const heir = heirById.get(s.heirId);
                const lbl = REL_LABELS[s.heirId] ?? { en: s.heirId, roman: '', urdu: '' };
                const count = heir && heir.count > 1 ? ` ×${heir.count}` : '';
                return (
                  <li key={s.heirId} className="flex items-center gap-3 py-2.5">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: OBAKE[i % OBAKE.length] }} />
                    <span className="flex-1">
                      <span className="font-medium">{lang === 'ur' ? lbl.urdu : lbl.en}{count}</span>{' '}
                      {lang !== 'ur' && <span className="text-sm text-gray-500">{lbl.roman}</span>}
                    </span>
                    <span className="text-end">
                      <span className="block text-base font-semibold tabular text-[#0f4c46]">{pct(s.fraction!.n, s.fraction!.d)}</span>
                      <span className="block font-mono text-[11px] text-gray-400">{s.fraction!.n}/{s.fraction!.d}</span>
                    </span>
                    {lang !== 'ur' && (s.notes ?? []).slice(0, 2).map((n) => (
                      <Chip key={n} tone="gray">{n}</Chip>
                    ))}
                    {s.asaba ? <Chip>{ur ? 'بقایا' : 'asaba · residue'}</Chip> : <Chip tone="gray">{ur ? 'فَرْض' : 'fard'}</Chip>}
                  </li>
                );
              })}
              {report.shares
                .filter((s) => s.blocked)
                .map((s) => {
                  const lbl = REL_LABELS[s.heirId] ?? { en: s.heirId, roman: '', urdu: '' };
                  return (
                    <li key={s.heirId} className="flex items-center gap-3 py-2.5 opacity-60">
                      <span className="h-3 w-3 shrink-0 rounded-full bg-gray-300" />
                      <span className="flex-1">
                        <span className="font-medium line-through">{lang === 'ur' ? lbl.urdu : lbl.en}</span>{' '}
                        {lang !== 'ur' && <span className="text-sm text-gray-500">{lbl.roman}</span>}
                      </span>
                      <Chip tone="red">
                        {ur ? 'روکا گیا' : 'blocked'}{s.blockReason === 'father_present' ? (ur ? ' · والد زندہ' : ' · father alive') : ''}
                      </Chip>
                    </li>
                  );
                })}
            </ul>
            <p className="mt-3 text-xs text-gray-500">
              {ur
                ? <>حصے بالکل درست ہیں — صرف نمائش میں گول۔ خالص اثاثہ: {report.estateNetPkr ? `PKR ${report.estateNetPkr.toLocaleString()}` : 'جیسا اعلان کیا گیا'}.</>
                : <>Fractions are exact — no rounding until display. Estate net: {report.estateNetPkr ? `PKR ${report.estateNetPkr.toLocaleString()}` : 'as declared'}.</>}
            </p>

            {/* PRD §7.3 — dispute flag when a daughter/sister line is blocked */}
            {report.shares.some((s) => s.blocked && s.blockReason === 'father_present') && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
                <p className="font-medium text-amber-900">{ur ? DISPUTE_UR.head : 'Dispute flag — beti/behen ka hissa roka gaya'}</p>
                <p className="mt-1 leading-relaxed text-amber-900">
                  {ur ? DISPUTE_UR.body : 'Classical rule: walid zinda ho toh father-line ki choti beti/behen blocked ho sakti hai. Agar naam gayab ho ya hissa na mile, rasta hai:'}
                </p>
                <ul className="mt-2 space-y-1.5 text-amber-900">
                  <li>
                    • {ur ? DISPUTE_UR.l1 : <>Supreme Court: succession cases me <strong>artificial delay ke khilaf</strong> faislā (15 Nov 2026)</>}{!ur && ' '}{' '}
                    <SourceChip sourceId="src-dawn-sc-2026" />
                  </li>
                  <li>
                    • {ur ? DISPUTE_UR.l2 : <>LHC (PLD 2023 Lahore 711): ombudsperson jurisdiction <strong>tab bhi hai</strong> jab civil court case le chuka ho</>}{' '}
                    <SourceChip sourceId="src-lhc-pld711" />
                  </li>
                  <li>• {ur ? DISPUTE_UR.l3 : 'Neeche Haqooq card me Punjab ombudsperson route + vacancy caveat'}</li>
                </ul>
              </div>
            )}
          </Section>

          {/* RAASTA */}
          <Section id="raasta" n={2} title={tr.report.sec[1].t} titleUrdu={tr.report.sec[1].u}>
            <div className="space-y-3">
              {graph.assets.map((a) => {
                const proc = procedures.find((p) => p.id === assetProcedure[a.type]);
                if (!proc) return null;
                return (
                  <div key={a.id} className="rounded-xl border border-gray-200 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{a.label}</span>
                      {a.valuePkr && <Chip tone="gray">PKR {a.valuePkr.toLocaleString()}</Chip>}
                      {proc.needsSc === true && <Chip tone="amber">{ur ? 'جاویدانی سرٹیفکیٹ چاہیے' : 'needs Succession Certificate'}</Chip>}
                      {proc.needsSc === false && <Chip>{ur ? 'اس میں SC نہیں' : 'no SC for this one'}</Chip>}
                    </div>
                    {(() => {
                      const u = ur ? PROC_UR[proc.id] : undefined;
                      const steps = u?.steps ?? proc.steps;
                      return (
                        <>
                          <p className="mt-1.5 text-sm text-gray-700">
                            <strong>{u?.name ?? proc.name}</strong> → {proc.authority}
                          </p>
                          <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm leading-relaxed text-gray-600">
                            {steps.map((st, i) => <li key={i}>{st}</li>)}
                          </ol>
                          {(u?.feeNote ?? proc.feeNote) && <p className="mt-2 text-sm leading-relaxed text-amber-800"><span className="font-semibold">Cost / fee: </span>{u?.feeNote ?? proc.feeNote}</p>}
                          {(u?.caveat ?? (proc.caveat && proc.caveat !== 'None' ? proc.caveat : undefined)) && (
                            <p className="mt-1 text-xs leading-relaxed text-amber-700"><span className="font-semibold">Note: </span>{u?.caveat ?? proc.caveat}</p>
                          )}
                        </>
                      );
                    })()}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <SourceChip sourceId={proc.sourceId} />
                    </div>
                  </div>
                );
              })}

              {/* PRD §7.4 — overseas heir card */}
              <div className="rounded-xl border border-gray-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">Agar koi waris bahar ho (overseas)</span>
                  <Chip tone="amber">embassy chain</Chip>
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
                  <li>
                    Embassy-attested special PoA → MoFA attestation → tehsil (community-observed route){' '}
                    <SourceChip sourceId="src-reddit-overseas" />
                  </li>
                  <li>
                    Biometric zaroori: Pak ID app / missions se — SFU route me <strong>har heir</strong> ka biometric{' '}
                    <SourceChip sourceId="src-act2020-nadra" />
                  </li>
                  <li>
                    FRC lein — CNIC vs NICOP confusion common (overseas workaround observed){' '}
                    <SourceChip sourceId="src-reddit-frc" />
                  </li>
                </ul>
              </div>

              {/* full asset-routing table (PRD §7 coverage: pension, vehicle, business, gold, whole estate…) */}
              <details className="rounded-xl border border-gray-200 p-4">
                <summary className="cursor-pointer text-sm font-medium">{ur ? 'بقیہ اثاثوں کا راستہ (مکمل راؤٹنگ ٹیبل)' : 'Baaki assets ka rasta (full routing table)'}</summary>
                <ul className="mt-3 divide-y divide-gray-100">
                  {(routingData as { rows: { asset: string; route: string; authority: string; sourceId: string; confidence: string }[] }).rows.map((r) => (
                    <li key={r.asset} className="flex flex-wrap items-baseline gap-x-2 gap-y-1 py-2 text-sm">
                      <span className="w-44 shrink-0 font-medium">{ur ? ROUTING_UR[r.asset]?.route ? r.asset : r.asset : r.asset}</span>
                      <span className="flex-1 text-gray-700">
                        {ur && ROUTING_UR[r.asset] ? `${ROUTING_UR[r.asset].route} → ${ROUTING_UR[r.asset].authority}` : `${r.route} → ${r.authority}`}
                      </span>
                      <SourceChip sourceId={r.sourceId} />
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          </Section>

          {/* PAPERS */}
          <Section id="papers" n={3} title={tr.report.sec[2].t} titleUrdu={tr.report.sec[2].u}>
            <div className="rounded-xl border border-gray-200 p-4">
              <p className="font-medium">{ur ? SC_UR.name : scRoute.name}</p>
              <ul className="mt-2 space-y-1.5">
                {(ur ? SC_UR.steps : scRoute.steps).map((st, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-gray-700">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#0f766e]" aria-label={st} />
                    {st}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm leading-relaxed text-gray-700">{ur ? SC_UR.feeNote : scRoute.feeNote}</p>
              {scRoute.helpline && (
                <p className="mt-1 text-sm text-gray-600">{ur ? 'NADRA ہیلپ لائن' : 'NADRA helpline'}: {scRoute.helpline.join(' · ')}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <SourceChip sourceId={scRoute.sourceId} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-gray-700">{ur ? FRC_UR.feeNote : frc.feeNote} — {ur ? FRC_UR.name : frc.name} ({ur ? FRC_UR.proves : 'proves the heir list'})</p>
              <div className="mt-1.5">
                <SourceChip sourceId={frc.sourceId} />
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {fees.slice(0, 4).map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-sm">
                  <span className="text-gray-700">{f.label}</span>
                  <span className="font-medium">Rs {f.amountPkr.toLocaleString()}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-gray-500">
              {ur ? `فیس ${costsData._meta.effective} سے نافذ — تاریخ کے ساتھ، ادائیگی سے پہلے دوبارہ چیک کریں۔` : `Fees effective ${costsData._meta.effective} — date-stamped, re-verify before paying.`}
            </p>
          </Section>

          {/* HAQOOQ */}
          <Section id="haqooq" n={4} title={tr.report.sec[3].t} titleUrdu={tr.report.sec[3].u}>
            <ul className="space-y-3">
              {rights.map((r) => (
                <li key={r.id} className={`rounded-xl border p-4 text-sm ${r.severity === 'caution' ? 'border-amber-200 bg-amber-50' : 'border-teal-100 bg-teal-50'}`}>
                  <p className="leading-relaxed text-gray-800">{ur ? RIGHTS_UR[r.id] ?? r.text : r.text}</p>
                  <div className="mt-2">
                    <SourceChip sourceId={r.sourceId} />
                  </div>
                </li>
              ))}
            </ul>
            {punjabOmbud && (
              <div className="mt-4 rounded-xl border border-gray-200 p-4">
                <p className="font-medium">Ombudsperson — {punjabOmbud.id}</p>
                <Chip tone={punjabOmbud.status === 'active' ? 'teal' : 'amber'}>{ur ? (punjabOmbud.status === 'active' ? 'فعال' : 'دفتر خالی') : punjabOmbud.status.replace(/_/g, ' ')}</Chip>
                <p className="mt-2 text-sm leading-relaxed text-gray-700">{ur ? OMBUD_UR.headline : punjabOmbud.headline}</p>
                <p className="mt-1 text-sm leading-relaxed text-gray-600">{ur ? OMBUD_UR.cadence : punjabOmbud.cadence}</p>
                {punjabOmbud.caveat && <p className="mt-1 text-xs leading-relaxed text-amber-700"><span className="font-semibold">Note: </span>{ur ? OMBUD_UR.caveat : punjabOmbud.caveat}</p>}
                <div className="mt-2">
                  <SourceChip sourceId={punjabOmbud.sourceId} />
                </div>
              </div>
            )}
          </Section>

          {/* ACTIONS (print/PDF · share · read-aloud) */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              onClick={() => window.print()}
              className="rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90"
            >
              {tr.report.print}
            </button>
            <button
              onClick={() => {
                const lines = [
                  `MirasHaq report — ${isDemo ? DEMO_LABEL : 'your case'}`,
                  ...awardable.map((s) => `${REL_LABELS[s.heirId]?.en ?? s.heirId}: ${s.fraction!.n}/${s.fraction!.d}`),
                  'Educational guidance only — not legal advice.'
                ];
                void navigator.clipboard?.writeText(lines.join('\n')).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                });
              }}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium hover:border-teal-400"
            >
              {copied ? `✓ ${tr.report.copied}` : `${tr.report.copy}` }
            </button>
            <button
              onClick={() => {
                const synth = window.speechSynthesis;
                if (!synth) return;
                if (speaking) {
                  synth.cancel();
                  setSpeaking(false);
                  return;
                }
                synth.cancel();
                const voices = synth.getVoices();
                const ur = voices.find((v) => (v.lang ?? '').toLowerCase().startsWith('ur'));
                const en = voices.find((v) => (v.lang ?? '').toLowerCase().startsWith('en'));
                const chosen = ur ?? en ?? null;
                setVoiceProbe(
                  ur
                    ? `ur-PK probe ✓ ${ur.name} (${ur.lang})`
                    : `ur-PK voice nahi mila — fallback ${chosen ? `${chosen.name} (${chosen.lang})` : 'system default'}`
                );
                const text =
                  awardable
                    .map((s) => `${REL_LABELS[s.heirId]?.en ?? s.heirId}: ${s.fraction!.n} of ${s.fraction!.d}`)
                    .join('. ') + '. Educational guidance only, not legal advice.';
                const u = new SpeechSynthesisUtterance(text);
                if (chosen) u.lang = chosen.lang;
                u.onend = () => setSpeaking(false);
                u.onerror = () => setSpeaking(false);
                synth.speak(u);
                setSpeaking(true);
              }}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium hover:border-teal-400"
            >
              {speaking ? (ur ? '■ روکیں' : '■ Rokein') : (ur ? 'رپورٹ سنیں' : 'Report sunao')}
            </button>
            {voiceProbe && (
              <span role="status" aria-live="polite" className="text-xs text-gray-500">
                {voiceProbe}
              </span>
            )}
          </div>

          {/* SOURCES */}
          <Section id="sources" n={5} title={tr.report.sec[4].t} titleUrdu={tr.report.sec[4].u}>
            <ul className="space-y-2.5">
              {SOURCES.map((s) => (
                <li key={s.id} className="text-sm">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-[#0f766e] hover:underline">
                    {s.title}
                  </a>
                  <span className="text-gray-500"> — {s.publisher} · fetched {s.fetchedAt}</span>
                </li>
              ))}
            </ul>
          </Section>

          <footer className="pb-10 text-center text-xs text-gray-500">
            <p>
              {ur
                ? `MirasHaq · صرف تعلیمی رہنمائی — قانونی مشورہ نہیں · انجن ${report.engineVersion} · ڈسکلیمر ${report.disclaimerId}`
                : `MirasHaq · educational guidance only, not legal advice · engine ${report.engineVersion} · disclaimer ${report.disclaimerId}`}
            </p>
            <p className="mt-1">{ur ? 'ڈیمو ڈیٹا فرضی ہے۔ کوئی سی آی سی، دستاویز یا آواز محفوظ نہیں۔' : 'Demo data is fictional. No CNICs, documents, or audio are stored.'}</p>
          </footer>
        </div>
      )}
    </div>
    </Shell>
  );
}
