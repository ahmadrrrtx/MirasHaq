// Guide entries — SSG pages rendered from the SAME knowledge JSON the report cites
// (single source of truth; legal-gate validates every sourceId).
import nadra from '@k/nadra-route.json';
import plra from '@k/plra-intiqal.json';
import routing from '@k/asset-routing.json';
import costs from '@k/costs.json';

export type Guide = {
  slug: string;
  title: string;
  titleUrdu: string;
  intro: string;
  introUr?: string;
  steps?: string[];
  stepsUr?: string[];
  rows?: { label: string; value: string }[];
  feeNote?: string;
  feeNoteUr?: string;
  caveat?: string;
  caveatUr?: string;
  sourceIds: string[];
};

const none = (s?: string) => (s && s !== 'None' ? s : undefined);

const n = nadra as { routes: { id: string; name: string; steps?: string[]; feeNote?: string; helpline?: string[]; sourceId: string; caveat?: string }[] };
const p = plra as { procedures: { id: string; name: string; authority: string; needsSc: boolean | string; steps: string[]; sourceId: string; feeNote?: string; caveat?: string }[] };
const r = routing as { rows: { asset: string; route: string; authority: string; sourceId: string }[] };
const c = costs as { _meta: { effective: string }; fees: { id: string; label: string; amountPkr: number; sourceId: string; note?: string }[] };

const sc = n.routes.find((x) => x.id === 'nadra-sc-loa')!;
const frc = n.routes.find((x) => x.id === 'frc')!;

function proc(id: string) {
  const x = p.procedures.find((y) => y.id === id);
  if (!x) throw new Error(`missing procedure ${id}`);
  return x;
}

const feeRows = c.fees.map((f) => ({ label: f.label, value: `PKR ${f.amountPkr.toLocaleString()}${f.note ? ` — ${f.note}` : ''}` }));

export const GUIDES: Guide[] = [
  {
    slug: 'sc-certificate',
    title: 'Succession Certificate / LoA (NADRA route)',
    titleUrdu: 'جاویدانی / خطِ مجازت',
    intro: 'Uncontested cases where all heirs agree: NADRA’s Succession Facilitation Unit issues the certificate or a letter of administration — 5 statutory steps.',
    introUr: 'جب تمام ورثہ راضی ہوں: NADRA کی Succession Facilitation Unit جاویدانی سرٹیفکیٹ یا خطِ مجازت جاری کرتی ہے — 5 قانونی مراحل۔',
    steps: sc.steps,
    stepsUr: [
      'درخواست (ورثہ اور مرحوم کی تفصیلات)',
      'ورثہ اور اثاثوں کا اعلان',
      'عام اعلان (نوٹس)',
      'درخواست دہندگان کی بائیو میٹرک تصدیق',
      'جاری یا رد (رد → عدالت کا راستہ)'
    ],
    feeNote: none(sc.feeNote),
    feeNoteUr: 'آئینی: اگر اثاثے 1 لاکھ یا اس سے زیادہ تو روپے 20,000؛ اس سے کم تو 10,000 (Act 2020)',
    caveat: none(sc.caveat),
    rows: sc.helpline ? [{ label: 'NADRA helpline', value: sc.helpline.join(' · ') }] : undefined,
    sourceIds: [sc.sourceId]
  },
  {
    slug: 'frc',
    title: 'Family Registration Certificate (FRC)',
    titleUrdu: 'فیملی رجسٹریشن سرٹیفکیٹ',
    intro: 'The FRC proves who the legal heirs are — start here when the family tree itself is in question.',
    introUr: 'FRC ثابت کرتا ہے کہ قانونی ورثہ کون ہیں — جب خاندان کی فہرست ہی تناظر میں ہو تو یہیں سے شروع کریں۔',
    steps: frc.steps,
    stepsUr: ['NADRA سے درخواست (مرکز یا آن لائن)', 'بائیو میٹرک / شناخت کی تصدیق', 'جاری ہونا'],
    feeNote: none(frc.feeNote),
    feeNoteUr: 'تقریباً روپے 1,000 (فیس فہرست 30 اگست 2026 سے نافذ — استعمال سے پہلے دوبارہ چیک کریں)',
    rows: [{ label: 'What it proves', value: 'Registered family members / legal heirs' }],
    sourceIds: [frc.sourceId]
  },
  {
    slug: 'intiqal-punjab',
    title: 'Intiqal — land mutation (Punjab)',
    titleUrdu: 'انتقال — زمین کی منتقلی',
    intro: 'Punjab land passes through the mutation (intiqal) process at the tehsil — note: PLRA practice differs from general “SC-first” guides; both routes are shown with a resolution rule.',
    introUr: 'پنجاب میں زمین کی منتقلی تہsil میں ہوتی ہے — نوٹس: PLRA کی عملی عام "پہلے SC" رہنمائی سے مختلف ہے؛ دونوں راستے حل کے قاعدے کے ساتھ۔',
    steps: proc('punjab-intiqal').steps,
    stepsUr: [
      'وراثتی دستاویزات حاصل کریں (جہاں ضروری ہو، دیگر اثاثوں کے لیے SC/LoA)',
      '5 منتقلی دستاویزیں تیار کریں (PLRA / پکیرہ رہنمائی کے مطابق)',
      'تعلقہ محکمہ جائیداد (پٹواری / ای سی) میں درج کریں',
      'ضروری تصدیق + اعلان / نوٹس',
      'تہsil حکم → حقِ ملکیت ریکارڈ میں منتقلی درج'
    ],
    feeNote: none(proc('punjab-intiqal').feeNote),
    caveat: none(proc('punjab-intiqal').caveat),
    caveatUr: 'ضلع کے دفترروں کی فہرست تصدیق شدہ نہیں — ہمیشہ اپنے تہsil پر تصدیق کریں',
    rows: [{ label: 'Authority', value: proc('punjab-intiqal').authority }, { label: 'Succession Certificate needed?', value: proc('punjab-intiqal').needsSc === true ? 'Yes' : proc('punjab-intiqal').needsSc === false ? 'No — PLRA route' : String(proc('punjab-intiqal').needsSc) }],
    sourceIds: [proc('punjab-intiqal').sourceId]
  },
  {
    slug: 'bank-sc',
    title: 'Bank accounts & lockers',
    titleUrdu: 'بینک اکاؤنٹ',
    intro: 'Banks release balances and locker contents only against a succession certificate (or court order).',
    introUr: 'بینک بیلنس اور لاکر کا سامان صرف جاویدانی سرٹیفکیٹ (یا عدالتی حکم) کے خلاف دیتا ہے۔',
    steps: proc('bank-sc').steps,
    stepsUr: ['جاویدانی سرٹیفکیٹ حاصل کریں', 'ادارے میں SC + شناختی کارڈ پیش کریں', 'ہدایت کے مطابق اکاؤنٹ رسائی / منتقلی'],
    feeNote: none(proc('bank-sc').feeNote),
    caveat: none(proc('bank-sc').caveat),
    rows: [{ label: 'Authority', value: proc('bank-sc').authority }],
    sourceIds: [proc('bank-sc').sourceId]
  },
  {
    slug: 'society-transfer',
    title: 'Society / plot transfer',
    titleUrdu: 'سوسائٹی منتقلی',
    intro: 'Housing societies run their own transfer desks — documents mirror the SC route, fees are society-specific (observed figures are community-reported, not statutory).',
    introUr: 'ہسنگ سوسائٹیاں اپنے منتقلی ڈیسک چلاتی ہیں — دستاویزات SC کے راستے جیسی ہیں، فیس سوسائٹی کی اپنی ہے (نگرانی میں دیکھی گئی رقم عوامی طور پر بتائی گئی ہے، آئینی نہیں)۔',
    steps: proc('society-transfer').steps,
    stepsUr: [
      'وراثتی دستاویزات + ورثہ کے NOC کے ساتھ سوسائٹی میں درخواست',
      'سوسائٹی منتقلی خط جاری کرتی ہے (اپنی فیس فہرست)',
      'سوسائٹی ضوابط / رجسٹرار کے مطابق منتقلی رجسٹر'
    ],
    feeNote: none(proc('society-transfer').feeNote),
    feeNoteUr: 'نگرانی: ایک کیس میں منتقلی خط کی فیس روپے 1,50,000 — سوسائٹی-خصوصی، اپنی چیک کریں',
    caveat: none(proc('society-transfer').caveat),
    rows: [{ label: 'Authority', value: proc('society-transfer').authority }],
    sourceIds: [proc('society-transfer').sourceId]
  },
  {
    slug: 'vehicle-transfer',
    title: 'Vehicle transfer (excise)',
    titleUrdu: 'گاڑی منتقلی',
    intro: 'Excise & Taxation transfers the registration book after the certificate route.',
    introUr: 'ایکسائز اینڈ ٹیکسیشن سرٹیفکیٹ کے راستے کے بعد رجسٹریشن بک منتقل کرتی ہے۔',
    steps: proc('vehicle-transfer').steps,
    stepsUr: ['وراثتی دستاویزات', 'ایکسائز اینڈ ٹیکسیشن منتقلی تشریعات + فیس'],
    feeNote: none(proc('vehicle-transfer').feeNote),
    rows: [{ label: 'Authority', value: proc('vehicle-transfer').authority }],
    sourceIds: [proc('vehicle-transfer').sourceId]
  },
  {
    slug: 'overseas',
    title: 'Overseas heirs — PoA & biometrics',
    titleUrdu: 'بیرونِ ملک وارث',
    intro: 'An heir abroad needs an embassy-attested power of attorney chain and completes biometrics through Pak ID / missions.',
    introUr: 'بیرونِ ملک وارث کو سفارت سے تصدیق شدہ وکالت نامہ (PoA) کی زنجیر چاہیے اور بائیو میٹرک Pak ID / سفارت خانوں سے مکمل ہوتی ہے۔',
    steps: [
      'Embassy-attested special PoA → MoFA attestation → tehsil (community-observed route)',
      'Biometric verification via Pak ID app / Pakistani missions (required in the SFU route)',
      'FRC to prove the heir list (CNIC vs NICOP confusion is common — take the FRC)'
    ],
    stepsUr: [
      'سفارت سے تصدیق شدے خاص PoA → MoFA تصدیق → تہsil (نگرانی میں دیکھا گیا راستہ)',
      'Pak ID ایپ / پاکستانی سفارت خانوں سے بائیو میٹرک تصدیق (SFU راستے میں لازمی)',
      'ورثہ کی فہرست ثابت کرنے کے لیے FRC (CNIC اور NICOP کی الجھن عام ہے — FRC ساتھ رکھیں)'
    ],
    sourceIds: ['src-reddit-overseas', 'src-act2020-nadra', 'src-reddit-frc'],
    caveat: 'Observed route — confirm the current embassy format before attestation.',
    caveatUr: 'نگرانی میں دیکھا گیا راستہ — تصدیق سے پہلے سفارت کا موجودہ فارم چیک کریں۔'
  },
  {
    slug: 'fees',
    title: 'Official fee schedule',
    titleUrdu: 'افیس فیس',
    intro: 'Date-stamped statutory fees — re-verify before paying anything.',
    introUr: 'تاریخ-والے آئینی فیس — کچھ بھی ادائیگی سے پہلے دوبارہ چیک کریں۔',
    rows: feeRows,
    feeNote: `Fees effective ${c._meta.effective} — always re-confirm with the issuing office.`,
    feeNoteUr: `فیس ${c._meta.effective} سے نافذ — ہمیشہ جاری کنندہ دفتر سے دوبارہ تصدیق کریں۔`,
    sourceIds: Array.from(new Set(c.fees.map((f) => f.sourceId)))
  },
  {
    slug: 'asset-routing',
    title: 'Which office for which asset?',
    titleUrdu: 'ہر جائیداد کا راستہ',
    intro: 'The master routing table — every asset type to its authority and document set.',
    introUr: 'ماستر راؤٹنگ ٹیبل — ہر قسم کا اثاثہ اس کے ادارے اور دستاویزی سیٹ تک۔',
    rows: r.rows.map((row) => ({ label: row.asset, value: `${row.route} → ${row.authority}` })),
    sourceIds: Array.from(new Set(r.rows.map((row) => row.sourceId)))
  }
];

export const GUIDE_SLUGS = GUIDES.map((g) => g.slug);

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
