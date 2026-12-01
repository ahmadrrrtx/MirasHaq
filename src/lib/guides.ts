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
  steps?: string[];
  rows?: { label: string; value: string }[];
  feeNote?: string;
  caveat?: string;
  sourceIds: string[];
};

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
    steps: sc.steps,
    feeNote: sc.feeNote,
    caveat: sc.caveat,
    rows: sc.helpline ? [{ label: 'NADRA helpline', value: sc.helpline.join(' · ') }] : undefined,
    sourceIds: [sc.sourceId]
  },
  {
    slug: 'frc',
    title: 'Family Registration Certificate (FRC)',
    titleUrdu: 'فیملی رجسٹریشن سرٹیفکیٹ',
    intro: 'The FRC proves who the legal heirs are — start here when the family tree itself is in question.',
    feeNote: frc.feeNote,
    rows: [{ label: 'What it proves', value: 'Registered family members / legal heirs' }],
    sourceIds: [frc.sourceId]
  },
  {
    slug: 'intiqal-punjab',
    title: 'Intiqal — land mutation (Punjab)',
    titleUrdu: 'انتقال — زمین کی منتقلی',
    intro: 'Punjab land passes through the mutation (intiqal) process at the tehsil — note: PLRA practice differs from general “SC-first” guides; both routes are shown with a resolution rule.',
    steps: proc('punjab-intiqal').steps,
    feeNote: proc('punjab-intiqal').feeNote,
    caveat: proc('punjab-intiqal').caveat,
    rows: [{ label: 'Authority', value: proc('punjab-intiqal').authority }, { label: 'Succession Certificate needed?', value: proc('punjab-intiqal').needsSc === true ? 'Yes' : proc('punjab-intiqal').needsSc === false ? 'No — PLRA route' : String(proc('punjab-intiqal').needsSc) }],
    sourceIds: [proc('punjab-intiqal').sourceId]
  },
  {
    slug: 'bank-sc',
    title: 'Bank accounts & lockers',
    titleUrdu: 'بینک اکاؤنٹ',
    intro: 'Banks release balances and locker contents only against a succession certificate (or court order).',
    steps: proc('bank-sc').steps,
    feeNote: proc('bank-sc').feeNote,
    caveat: proc('bank-sc').caveat,
    rows: [{ label: 'Authority', value: proc('bank-sc').authority }],
    sourceIds: [proc('bank-sc').sourceId]
  },
  {
    slug: 'society-transfer',
    title: 'Society / plot transfer',
    titleUrdu: 'سوسائٹی منتقلی',
    intro: 'Housing societies run their own transfer desks — documents mirror the SC route, fees are society-specific (observed figures are community-reported, not statutory).',
    steps: proc('society-transfer').steps,
    feeNote: proc('society-transfer').feeNote,
    caveat: proc('society-transfer').caveat,
    rows: [{ label: 'Authority', value: proc('society-transfer').authority }],
    sourceIds: [proc('society-transfer').sourceId]
  },
  {
    slug: 'vehicle-transfer',
    title: 'Vehicle transfer (excise)',
    titleUrdu: 'گاڑی منتقلی',
    intro: 'Excise & Taxation transfers the registration book after the certificate route.',
    steps: proc('vehicle-transfer').steps,
    feeNote: proc('vehicle-transfer').feeNote,
    rows: [{ label: 'Authority', value: proc('vehicle-transfer').authority }],
    sourceIds: [proc('vehicle-transfer').sourceId]
  },
  {
    slug: 'overseas',
    title: 'Overseas heirs — PoA & biometrics',
    titleUrdu: 'بیرونِ ملک وارث',
    intro: 'An heir abroad needs an embassy-attested power of attorney chain and completes biometrics through Pak ID / missions.',
    steps: [
      'Embassy-attested special PoA → MoFA attestation → tehsil (community-observed route)',
      'Biometric verification via Pak ID app / Pakistani missions (required in the SFU route)',
      'FRC to prove the heir list (CNIC vs NICOP confusion is common — take the FRC)'
    ],
    sourceIds: ['src-reddit-overseas', 'src-act2020-nadra', 'src-reddit-frc'],
    caveat: 'Observed route — confirm the current embassy format before attestation.'
  },
  {
    slug: 'fees',
    title: 'Official fee schedule',
    titleUrdu: 'افیس فیس',
    intro: 'Date-stamped statutory fees — re-verify before paying anything.',
    rows: feeRows,
    feeNote: `Fees effective ${c._meta.effective} — always re-confirm with the issuing office.`,
    sourceIds: Array.from(new Set(c.fees.map((f) => f.sourceId)))
  },
  {
    slug: 'asset-routing',
    title: 'Which office for which asset?',
    titleUrdu: 'ہر جائیداد کا راستہ',
    intro: 'The master routing table — every asset type to its authority and document set.',
    rows: r.rows.map((row) => ({ label: row.asset, value: `${row.route} → ${row.authority}` })),
    sourceIds: Array.from(new Set(r.rows.map((row) => row.sourceId)))
  }
];

export const GUIDE_SLUGS = GUIDES.map((g) => g.slug);

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
