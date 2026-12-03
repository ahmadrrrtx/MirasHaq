// Guide entries — SSG pages rendered from the SAME knowledge JSON the report cites
// (single source of truth; legal-gate validates every sourceId and every claim trace).
//
// Phase-6 schema: flagship guides are authored in knowledge/guide-flagships.json with a
// full section set (overview / who it's for / legal basis / steps with office+token+fees+
// timeline / printable checklist / STATUTORY vs OBSERVED costs / pitfalls / FAQ / related
// drafts / sources with fetch dates / Urdu + last-reviewed). The other guides keep the
// routing data they always had, gain the same section shell where the pack supports it,
// and say "depth upgrade in progress" instead of pretending to be complete.
import nadra from '@k/nadra-route.json';
import plra from '@k/plra-intiqal.json';
import routing from '@k/asset-routing.json';
import costs from '@k/costs.json';
import flagships from '@k/guide-flagships.json';

type Bi = { en: string; ur: string };

export type GuideStep = {
  /** Where you go: office / counter. */
  office: string;
  /** What you must have in hand when you get there (token, file number, appointment). */
  token?: string;
  action: Bi;
  fees?: string;
  timeline?: Bi;
  sourceIds: string[];
};

export type ChecklistItem = { en: string; ur: string; sourceIds?: string[] };

export type GuideCost = {
  /** STATUTORY = fixed by an Act/rule. OBSERVED = reported practice, varies by office. */
  kind: 'STATUTORY' | 'OBSERVED';
  label: Bi;
  amount: string;
  sourceId?: string;
  fetchedAt?: string;
  /** true → amber "unverified" badge instead of a plain figure. */
  unverified?: boolean;
  note?: Bi;
};

export type GuideFaq = { q: Bi; a: Bi; sourceIds?: string[] };

export type RelatedDraft = { id: string; why: Bi };

export type Guide = {
  slug: string;
  title: string;
  titleUrdu: string;
  intro: string;
  introUr?: string;
  /** "flagship" = full depth; others say so honestly on the page. */
  depth?: 'flagship' | 'in-progress';
  lastReviewed?: string;
  overview?: Bi;
  whoFor?: { list?: string[]; listUr?: string[]; notFor?: string; notForUr?: string };
  legalBasis?: Bi;
  steps?: string[];
  stepsUr?: string[];
  /** Structured flagship steps (office · token · fees · timeline). */
  stepsDetail?: GuideStep[];
  checklist?: ChecklistItem[];
  checklistUr?: string[];
  costs?: GuideCost[];
  pitfalls?: { en: string; ur: string; sourceIds?: string[] }[];
  faq?: GuideFaq[];
  relatedDrafts?: RelatedDraft[];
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
const f = flagships as {
  _meta: { lastReviewed: string };
  guides: {
    slug: string;
    lastReviewed: string;
    overview: Bi;
    whoFor: { list: string[]; listUr: string[]; notFor: string; notForUr: string };
    legalBasis: Bi;
    steps: GuideStep[];
    checklist: ChecklistItem[];
    costs: GuideCost[];
    pitfalls: { en: string; ur: string; sourceIds?: string[] }[];
    faq: GuideFaq[];
    relatedDrafts: RelatedDraft[];
    sources: string[];
  }[];
};

const sc = n.routes.find((x) => x.id === 'nadra-sc-loa')!;
const frc = n.routes.find((x) => x.id === 'frc')!;

function proc(id: string) {
  const x = p.procedures.find((y) => y.id === id);
  if (!x) throw new Error(`missing procedure ${id}`);
  return x;
}

/** Flagship content for one slug, merged into the shipped Guide shape. */
function flagship(slug: string): Partial<Guide> & { sourceIds: string[] } {
  const g = f.guides.find((x) => x.slug === slug);
  if (!g) throw new Error(`missing flagship content ${slug}`);
  return {
    depth: 'flagship',
    lastReviewed: g.lastReviewed,
    overview: g.overview,
    whoFor: g.whoFor,
    legalBasis: g.legalBasis,
    stepsDetail: g.steps,
    checklist: g.checklist,
    costs: g.costs,
    pitfalls: g.pitfalls,
    faq: g.faq,
    relatedDrafts: g.relatedDrafts,
    sourceIds: g.sources
  };
}

const feeRows = c.fees.map((x) => ({ label: x.label, value: `PKR ${x.amountPkr.toLocaleString()}${x.note ? ` — ${x.note}` : ''}` }));

export const GUIDES: Guide[] = [
  {
    slug: 'sc-certificate',
    title: 'Succession Certificate / LoA (NADRA route)',
    titleUrdu: 'جاویدانی / خطِ مجازت',
    intro: 'Uncontested cases where all heirs agree: NADRA’s Succession Facilitation Unit issues the certificate or a letter of administration — 5 statutory steps.',
    introUr: 'جب تمام ورثہ راضی ہوں: NADRA کی Succession Facilitation Unit جاویدانی سرٹیفکیٹ یا خطِ مجازت جاری کرتی ہے — 5 قانونی مراحل۔',
    ...flagship('sc-certificate'),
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
    rows: sc.helpline ? [{ label: 'NADRA helpline', value: sc.helpline.join(' · ') }] : undefined
  },
  {
    slug: 'women-remedies',
    title: 'Women’s remedies — property taken or held back',
    titleUrdu: 'خواتین کے قانونی راستے — جائیداد سے محرومی',
    intro: 'Four doors, four clocks: the property Ombudsperson, the Illegal Dispossession Act, the Succession Act’s six-month summary route, and a civil suit — with the Punjab vacancy answered honestly.',
    introUr: 'چار دروازے، چار گھڑیاں: جائیداد کی محتسب، غیر قانونی قبضہ ایکٹ، جانشینی قانون کا چھ ماہ کا راستہ، اور سول مقدمہ — پنجاب کے عہدے کی حقیقت کے ساتھ۔',
    ...flagship('women-remedies')
  },
  {
    slug: 'frc',
    title: 'Family Registration Certificate (FRC)',
    titleUrdu: 'فیملی رجسٹریشن سرٹیفکیٹ',
    intro: 'The FRC proves who the legal heirs are — start here when the family tree itself is in question.',
    introUr: 'FRC ثابت کرتا ہے کہ قانونی ورثہ کون ہیں — جب خاندان کی فہرست ہی تناظر میں ہو تو یہیں سے شروع کریں۔',
    depth: 'in-progress',
    lastReviewed: f._meta.lastReviewed,
    steps: frc.steps,
    stepsUr: ['NADRA سے درخواست (مرکز یا آن لائن)', 'بائیو میٹرک / شناخت کی تصدیق', 'جاری ہونا'],
    feeNote: none(frc.feeNote),
    feeNoteUr: 'تقریباً روپے 1,000 (فیس فہرست 30 اگست 2026 سے نافذ — استعمال سے پہلے دوبارہ چیک کریں)',
    rows: [{ label: 'What it proves', value: 'Registered family members / legal heirs' }],
    checklist: [
      { en: 'Deceased’s CNIC / death certificate', ur: 'فوت شدہ کا شناختی کارڈ / موت کا سرٹیفکیٹ' },
      { en: 'CNIC of the family member applying', ur: 'درخواست دہندہ خاندان کے فرد کا شناختی کارڈ' },
      { en: 'Existing B-Form for any child under 18', ur: 'اٹھارہ سال سے کم بچے کا موجودہ بی فارم' },
      { en: 'Fee receipt (about Rs 1,000 per the 30 Aug 2026 list)', ur: 'فیس کی رسید (30 اگست 2026 کی فہرست کے مطابق تقریباً 1,000 روپے)' }
    ],
    relatedDrafts: [
      { id: 'nadra-sc-loa-pack', why: { en: 'The FRC is step 1 of the certificate pack.', ur: 'FRC سرٹیفکیٹ پیک کا پہلا مرحلہ ہے۔' } }
    ],
    sourceIds: [frc.sourceId, 'src-nadra-succession']
  },
  {
    slug: 'intiqal-punjab',
    title: 'Intiqal — land mutation (Punjab)',
    titleUrdu: 'انتقال — زمین کی منتقلی',
    intro: 'Punjab land passes through the mutation (intiqal) process at the tehsil — note: PLRA practice differs from general “SC-first” guides; both routes are shown with a resolution rule.',
    introUr: 'پنجاب میں زمین کی منتقلی تہsil میں ہوتی ہے — نوٹس: PLRA کی عملی عام "پہلے SC" رہنمائی سے مختلف ہے؛ دونوں راستے حل کے قاعدے کے ساتھ۔',
    ...flagship('intiqal-punjab'),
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
    rows: [{ label: 'Authority', value: proc('punjab-intiqal').authority }, { label: 'Succession Certificate needed?', value: proc('punjab-intiqal').needsSc === true ? 'Yes' : proc('punjab-intiqal').needsSc === false ? 'No — PLRA route' : String(proc('punjab-intiqal').needsSc) }]
  },
  {
    slug: 'bank-sc',
    title: 'Bank accounts & lockers',
    titleUrdu: 'بینک اکاؤنٹ',
    intro: 'Banks release balances and locker contents only against a succession certificate (or court order).',
    introUr: 'بینک بیلنس اور لاکر کا سامان صرف جاویدانی سرٹیفکیٹ (یا عدالتی حکم) کے خلاف دیتا ہے۔',
    depth: 'in-progress',
    lastReviewed: f._meta.lastReviewed,
    steps: proc('bank-sc').steps,
    stepsUr: ['جاویدانی سرٹیفکیٹ حاصل کریں', 'ادارے میں SC + شناختی کارڈ پیش کریں', 'ہدایت کے مطابق اکاؤنٹ رسائی / منتقلی'],
    feeNote: none(proc('bank-sc').feeNote),
    caveat: none(proc('bank-sc').caveat),
    rows: [{ label: 'Authority', value: proc('bank-sc').authority }],
    checklist: [
      { en: 'Succession certificate (or court order)', ur: 'جانشینی سرٹیفکیٹ (یا عدالتی حکم)' },
      { en: 'CNIC of every heir named in the certificate', ur: 'سرٹیفکیٹ میں درج ہر وارث کا شناختی کارڈ' },
      { en: 'Death certificate', ur: 'موت کا سرٹیفکیٹ' },
      { en: 'Account / locker numbers and the branch’s claim form', ur: 'اکاؤنٹ / لاکر نمبر اور برانچ کا کلیم فارم' }
    ],
    relatedDrafts: [
      { id: 'nadra-sc-loa-pack', why: { en: 'You need the certificate before the bank moves.', ur: 'بینک کارروائی سے پہلے سرٹیفکیٹ چاہیے۔' } }
    ],
    sourceIds: [proc('bank-sc').sourceId, 'src-succession-act-1925']
  },
  {
    slug: 'society-transfer',
    title: 'Society / plot transfer',
    titleUrdu: 'سوسائٹی منتقلی',
    intro: 'Housing societies run their own transfer desks — documents mirror the SC route, fees are society-specific (observed figures are community-reported, not statutory).',
    introUr: 'ہسنگ سوسائٹیاں اپنے منتقلی ڈیسک چلاتی ہیں — دستاویزات SC کے راستے جیسی ہیں، فیس سوسائٹی کی اپنی ہے (نگرانی میں دیکھی گئی رقم عوامی طور پر بتائی گئی ہے، آئینی نہیں)۔',
    depth: 'in-progress',
    lastReviewed: f._meta.lastReviewed,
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
    checklist: [
      { en: 'Succession certificate or LoA', ur: 'جانشینی سرٹیفکیٹ یا خطِ مجازت' },
      { en: 'Allotment letter and the society’s transfer form', ur: 'الاٹمنٹ لیٹر اور سوسائٹی کا منتقلی فارم' },
      { en: 'NOC / no-dues from the society', ur: 'سوسائٹی سے این او سی / بلا واجبات' },
      { en: 'CNICs of all heirs', ur: 'تمام ورثہ کے شناختی کارڈز' }
    ],
    costs: [
      { kind: 'OBSERVED', label: { en: 'Society transfer letter fee', ur: 'سوسائٹی منتقلی خط کی فیس' }, amount: 'Rs 150,000 in one reported case — society-specific', sourceId: 'src-pakera-intiqal', fetchedAt: '2026-12-01', note: { en: 'Observed, not statutory. Ask the society for its schedule in writing.', ur: 'مشاہدہ، قانونی نہیں۔ سوسائٹی سے تحریری شیڈول مانگیں۔' } }
    ],
    relatedDrafts: [
      { id: 'nadra-sc-loa-pack', why: { en: 'The society will ask for the certificate first.', ur: 'سوسائٹی پہلے سرٹیفکیٹ مانگے گی۔' } }
    ],
    sourceIds: [proc('society-transfer').sourceId]
  },
  {
    slug: 'vehicle-transfer',
    title: 'Vehicle transfer (excise)',
    titleUrdu: 'گاڑی منتقلی',
    intro: 'Excise & Taxation transfers the registration book after the certificate route.',
    introUr: 'ایکسائز اینڈ ٹیکسیشن سرٹیفکیٹ کے راستے کے بعد رجسٹریشن بک منتقل کرتی ہے۔',
    depth: 'in-progress',
    lastReviewed: f._meta.lastReviewed,
    steps: proc('vehicle-transfer').steps,
    stepsUr: ['وراثتی دستاویزات', 'ایکسائز اینڈ ٹیکسیشن منتقلی تشریعات + فیس'],
    feeNote: none(proc('vehicle-transfer').feeNote),
    rows: [{ label: 'Authority', value: proc('vehicle-transfer').authority }],
    checklist: [
      { en: 'Registration book and the deceased’s CNIC', ur: 'رجسٹریشن بک اور فوت شدہ کا شناختی کارڈ' },
      { en: 'Succession certificate / heirship document', ur: 'جانشینی سرٹیفکیٹ / وارثانہ دستاویز' },
      { en: 'Transfer form + fee challan', ur: 'منتقلی فارم + فیس چالان' }
    ],
    relatedDrafts: [
      { id: 'nadra-sc-loa-pack', why: { en: 'For the certificate the excise office asks for.', ur: 'ایکسائز دفتر کے مطلوبہ سرٹیفکیٹ کے لیے۔' } }
    ],
    sourceIds: [proc('vehicle-transfer').sourceId]
  },
  {
    slug: 'overseas',
    title: 'Overseas heirs — PoA & biometrics',
    titleUrdu: 'بیرونِ ملک وارث',
    intro: 'An heir abroad needs an embassy-attested power of attorney chain and completes biometrics through Pak ID / missions.',
    introUr: 'بیرونِ ملک وارث کو سفارت سے تصدیق شدہ وکالت نامہ (PoA) کی زنجیر چاہیے اور بائیو میٹرک Pak ID / سفارت خانوں سے مکمل ہوتی ہے۔',
    depth: 'in-progress',
    lastReviewed: f._meta.lastReviewed,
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
    caveat: 'Observed route — confirm the current embassy format before attestation.',
    caveatUr: 'نگرانی میں دیکھا گیا راستہ — تصدیق سے پہلے سفارت کا موجودہ فارم چیک کریں۔',
    checklist: [
      { en: 'Passport + NICOP (or CNIC if still valid)', ur: 'پاسپورٹ + نیکوپ (یا کارڈ اگر فعال ہو)' },
      { en: 'Special power of attorney, attested by the mission', ur: 'خصوصی وکالت نامہ، سفارت سے تصدیق شدہ' },
      { en: 'MoFA attestation of the PoA', ur: 'وکالت نامے کی وزارتِ خارجہ سے تصدیق' },
      { en: 'FRC showing your name as an heir', ur: 'FRC جس میں آپ کا نام بطور وارث ہو' }
    ],
    relatedDrafts: [
      { id: 'nadra-sc-loa-pack', why: { en: 'Includes the overseas authority line.', ur: 'بیرونِ ملک اختیار کی سطر شامل ہے۔' } }
    ],
    sourceIds: ['src-reddit-overseas', 'src-act2020-nadra', 'src-reddit-frc']
  },
  {
    slug: 'fees',
    title: 'Official fee schedule',
    titleUrdu: 'افیس فیس',
    intro: 'Date-stamped statutory fees — re-verify before paying anything.',
    introUr: 'تاریخ-والے آئینی فیس — کچھ بھی ادائیگی سے پہلے دوبارہ چیک کریں۔',
    depth: 'in-progress',
    lastReviewed: f._meta.lastReviewed,
    rows: feeRows,
    feeNote: `Fees effective ${c._meta.effective} — always re-confirm with the issuing office.`,
    feeNoteUr: `فیس ${c._meta.effective} سے نافذ — ہمیشہ جاری کنندہ دفتر سے دوبارہ تصدیق کریں۔`,
    sourceIds: Array.from(new Set(c.fees.map((x) => x.sourceId)))
  },
  {
    slug: 'asset-routing',
    title: 'Which office for which asset?',
    titleUrdu: 'ہر جائیداد کا راستہ',
    intro: 'The master routing table — every asset type to its authority and document set.',
    introUr: 'ماستر راؤٹنگ ٹیبل — ہر قسم کا اثاثہ اس کے ادارے اور دستاویزی سیٹ تک۔',
    depth: 'in-progress',
    lastReviewed: f._meta.lastReviewed,
    rows: r.rows.map((row) => ({ label: row.asset, value: `${row.route} → ${row.authority}` })),
    sourceIds: Array.from(new Set(r.rows.map((row) => row.sourceId)))
  }
];

export const GUIDE_SLUGS = GUIDES.map((g) => g.slug);

/** Guides with the full Phase-6 section set (checklists + related drafts + traces). */
export const FLAGSHIP_SLUGS = GUIDES.filter((g) => g.depth === 'flagship').map((g) => g.slug);

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
