// Phase 6.5C — answer composer + input analysis for /api/agent.
//
// The bug this exists to kill: a user narration that merely *looks like facts* used
// to produce a bare facts echo (`kind:'graph'`, empty reply, no sources, no next
// step) in Fast answer mode. Now every turn produces, in this order:
//   (a) a 1–2 line confirmation of understanding,
//   (b) a DIRECT answer with real guidance and [S#] source ids,
//   (c) ONE next-step button.
// Engine math is untouched: this module never computes a share. It reads the graph
// the deterministic engine produced and talks about it.
//
// No network, no React — pure functions so the route, the tests and the client can
// all use the same rules.

import flowsPkg from '@k/agent-flows.json';

export type Reg = 'en' | 'ur' | 'roman';

/* ————————————————— 1. language mirroring (F7) ————————————————— */

const ROMAN_URDU = [
  'mera', 'meri', 'mere', 'hai', 'hain', 'nahi', 'nahin', 'kya', 'kaise', 'kaisay', 'kyun',
  'kab', 'kahan', 'kis', 'kaun', 'aap', 'main', 'hum', 'abba', 'ammi', 'walid', 'walida',
  'biwi', 'shohar', 'beta', 'beti', 'bhai', 'behen', 'chacha', 'taya', 'mama', 'khala',
  'zameen', 'jaidad', 'jagah', 'hissa', 'haq', 'haqq', 'waris', 'wirasat', 'marhum',
  'marhuma', 'inteqal', 'ho', 'gaya', 'gayi', 'kar', 'karo', 'karein', 'chahiye', 'raha',
  'rahi', 'tha', 'thi', 'aur', 'mein', 'se', 'ko', 'ka', 'ki', 'ke', 'par', 'bhi', 'abhi',
  'kuch', 'sab', 'apna', 'apni', 'unka', 'unki', 'uska', 'uski', 'yeh', 'wo', 'jo', 'agar',
  'phir', 'lekin', 'magar', 'liya', 'diya', 'kya', 'hua', 'hui', 'ban', 'bana', 'batao',
  'bataen', 'madad', 'qanoon', 'adalat', 'darkhwast'
];

/** Match the user's register instead of defaulting to English (F7). */
export function detectRegister(text: string): Reg {
  const t = (text || '').toLowerCase();
  const urduChars = (t.match(/[\u0600-\u06FF]/g) ?? []).length;
  if (urduChars > 6) return 'ur';

  const words = t.split(/[^a-z]+/).filter(Boolean);
  const romanHits = words.filter((w) => ROMAN_URDU.includes(w)).length;
  // English function words are the counter-weight: a technical English sentence with
  // one Urdu word stays English.
  const EN = ['the', 'is', 'are', 'was', 'were', 'and', 'my', 'have', 'what', 'how', 'can',
    'should', 'which', 'who', 'this', 'that', 'property', 'father', 'mother', 'daughter',
    'died', 'claim', 'back', 'from', 'need', 'want', 'please', 'help'];
  const enHits = words.filter((w) => EN.includes(w)).length;

  // A mixed sentence ("i'm from punjab ... mera walid") is Roman Urdu when the Urdu
  // markers are at least as strong as the English ones — that is the register the
  // user is actually writing in, and the reply should mirror it.
  if (romanHits >= 3 && romanHits >= enHits * 0.8) return 'roman';
  if (romanHits >= 2 && enHits <= 1) return 'roman';
  if (romanHits >= 4 && romanHits >= enHits * 0.5) return 'roman';
  return 'en';
}

/* ————————————————— 2. situation + slot analysis (F5, F8) ————————————————— */

export type Intent =
  | 'held_by_relative'
  | 'sold_or_gifted'
  | 'numbers'
  | 'papers'
  | 'succession'
  | 'general';

export type Analysis = {
  register: Reg;
  intent: Intent;
  /** district / city as typed, for the case title and the jurisdiction line */
  place: string | null;
  province: 'PUNJAB' | 'SINDH' | 'KPK' | 'ICT' | null;
  /** how the user described the person holding the property */
  respondent: string | null;
  respondentRel: 'uncle' | 'brother' | 'cousin' | 'father' | 'mother' | 'other' | null;
  assetKinds: string[];
  assetNote: string | null;
  docsMentioned: string[];
  /** both / one / unknown parent deaths, or an explicit statement of two deaths */
  deaths: 'both_parents' | 'one_parent' | 'many' | 'unknown';
  wantsNumbers: boolean;
  wantsDraft: boolean;
  heirClassGaps: HeirClassGap[];
  missingQuestion: { text: string; chips?: string[] } | null;
};

export type HeirClassGap = 'spouse' | 'children' | 'parents' | 'siblings' | 'grandparents';

const PLACES = [
  'faisalabad', 'fsd', 'lahore', 'multan', 'gujranwala', 'sialkot', 'rawalpindi', 'islamabad',
  'peshawar', 'karachi', 'hyderabad', 'quetta', 'bahawalpur', 'sargodha', 'jhang', 'khanewal',
  'okara', 'sahiwal', 'sheikhupura', 'kasur', 'jhelum', 'gujrat', 'mardan', 'swat', 'abbottabad',
  'sukkur', 'larkana', 'nawabshah', 'dera ghazi khan', 'dg khan', 'chakwal', 'attock', 'vehari',
  'toba tek singh', 'chiniot', 'jhang', 'mianwali', 'bhakkar', 'layyah', 'muzaffargarh',
  'rahim yar khan', 'sibi', 'mirpur khas', 'turbat'
];

/** Tolerate the spelling a real user types: "faislabad" for Faisalabad, "multan" ok. */
function editDistance(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

function matchPlace(word: string): string | null {
  if (word.length < 4) return null;
  const exact = PLACES.find((p) => p === word);
  if (exact) return exact;
  for (const p of PLACES) {
    if (p.length < 5 || Math.abs(p.length - word.length) > 2) continue;
    if (editDistance(p, word) <= 1) return p;
    if (p.length >= 7 && editDistance(p, word) <= 2) return p;
  }
  return null;
}

const PROVINCE_NAMES: { re: RegExp; id: 'PUNJAB' | 'SINDH' | 'KPK' | 'ICT' }[] = [
  { re: /\bpunjab|پنجاب\b/i, id: 'PUNJAB' },
  { re: /\bsindh|سندھ\b/i, id: 'SINDH' },
  { re: /\bkpk|khyber|خیبر|پختونخوا\b/i, id: 'KPK' },
  { re: /\bislamabad|اسلام آباد|ict\b/i, id: 'ICT' }
];

// Word-bounded on EVERY alternative — "faisalabad" must never read as "aba" (father).
const RESPONDENTS: { re: RegExp; rel: Analysis['respondentRel']; ur: string }[] = [
  { re: /\b(?:uncle|chacha|taya|mamu|mama|phupha|khaloo)\b|ماموں|چچا|تایا/i, rel: 'uncle', ur: 'uncle' },
  { re: /\b(?:brother|bhai)\b|بھائی/i, rel: 'brother', ur: 'brother' },
  { re: /\b(?:cousin|chachera|tayara)\b|کزن/i, rel: 'cousin', ur: 'cousin' },
  { re: /\b(?:husband|shohar|khawand)\b|شوہر/i, rel: 'other', ur: 'husband' },
  { re: /\b(?:wife|biwi|begum)\b|بیوی/i, rel: 'other', ur: 'wife' },
  { re: /\b(?:stepbrother|sautela)\b/i, rel: 'other', ur: 'step-brother' },
  { re: /\b(?:father|walid|aba|abba)\b|والد/i, rel: 'father', ur: 'father' },
  { re: /\b(?:mother|walida|ammi)\b|والدہ/i, rel: 'mother', ur: 'mother' }
];

const ASSET_RES: { re: RegExp; kind: string }[] = [
  { re: /\bkanal|کنال\b/i, kind: 'land' },
  { re: /\bmarla|مرلہ\b/i, kind: 'land' },
  { re: /\bacre|ایکڑ\b/i, kind: 'land' },
  { re: /\bzameen|land|plot|jaidad|جائیداد|زمین\b/i, kind: 'land' },
  { re: /\bbank|account|بینک\b/i, kind: 'bank' },
  { re: /\bcar|gaari|vehicle|گاڑی\b/i, kind: 'vehicle' },
  { re: /\bhouse|makan|ghar|مکان\b/i, kind: 'society' },
  { re: /\bgold|sona|سونا\b/i, kind: 'gold' }
];

const DOC_RES: { re: RegExp; doc: string }[] = [
  { re: /\bfrc\b|\bfamily registration\b/i, doc: 'frc' },
  { re: /\bbirth certificate\b|\bb-form\b|\bbform\b/i, doc: 'birth_certificate' },
  { re: /\bdeath certificate\b/i, doc: 'death_certificate' },
  { re: /\bfard\b|\bmutation\b|\bintiqal\b/i, doc: 'fard_intiqal' },
  { re: /\bnikah ?nama\b|\bmarriage certificate\b/i, doc: 'nikah_nama' },
  { re: /\bcnic\b|\bshanakhti\b/i, doc: 'cnic' },
  { re: /\bproof\b|\bsaboot\b|\bsabut\b/i, doc: 'unspecified_proof' }
];

/**
 * Read what the user actually said: place, respondent, assets, deaths, intent and
 * which heir classes are still unknown. Deterministic — no model involved, so the
 * same sentence always analyses the same way (and the tests can pin it).
 */
export function analyse(text: string, knownHeirRels: string[] = []): Analysis {
  const t = text.toLowerCase();
  const register = detectRegister(text);

  // "from Punjab Faisalabad", "I live in Faisalabad", or a capitalised district name
  // scan forward word-by-word after the anchor so "from punjab faislabad" still finds Faisalabad
  const fromMatch = text.match(/\b(?:from|live in|rehna|rehta|rehti)\b/i);
  let fromPlace: string | null = null;
  if (fromMatch) {
    const tail = text.slice(fromMatch.index! + fromMatch[0].length).toLowerCase().split(/[^a-z]+/).filter(Boolean).slice(0, 4);
    for (let i = 0; i < tail.length; i++) {
      const two = tail[i + 1] ? `${tail[i]} ${tail[i + 1]}` : null;
      const hit = (two && PLACES.find((p) => p === two)) || matchPlace(tail[i]);
      if (hit) { fromPlace = hit; break; }
    }
  }
  const place = fromPlace ?? (t.split(/[^a-z]+/).map(matchPlace).find(Boolean) ?? null);
  const province = PROVINCE_NAMES.find((p) => p.re.test(t))?.id
    ?? (place ? 'PUNJAB' : null);

  // The respondent is whoever is HOLDING the property (F1: store the relation as stated).
  // A bare "my father died" must not become the respondent, so a relative who is said to
  // hold / take / occupy wins over a parent mentioned only as the deceased.
  const holderVerb = /took|rakh|rok|qabza|kabza|occup|dispossess|not giving|nahi de|le liya|le liye|لیا|قبضہ|bech|sold|gift/i.test(t);
  const holdingRels: Analysis['respondentRel'][] = ['uncle', 'brother', 'cousin', 'other'];
  const holderHit = holderVerb
    ? RESPONDENTS.find((r) => holdingRels.includes(r.rel) && r.re.test(t)) ?? null
    : null;
  const respondentHit = holderHit ?? RESPONDENTS.find((r) => r.re.test(t)) ?? null;
  const respondentRel = respondentHit ? respondentHit.rel : null;
  const respondent = respondentHit && (holderHit || !holderVerb || respondentHit.rel !== 'father' && respondentHit.rel !== 'mother')
    ? respondentHit.ur
    : holderHit ? holderHit.ur : null;

  const assetKinds = Array.from(new Set(ASSET_RES.filter((a) => a.re.test(t)).map((a) => a.kind)));
  const sizeMatch = t.match(/(\d+(?:\.\d+)?)\s*(kanal|marla|acre|کنال|مرلہ|ایکڑ)/i);
  const assetNote = sizeMatch ? `${sizeMatch[1]} ${sizeMatch[2].toLowerCase()}` : null;

  const docsMentioned = Array.from(new Set(DOC_RES.filter((d) => d.re.test(t)).map((d) => d.doc)));

  const bothParents = /both (my )?parents|parents (both )?(died|passed)|maa baap|walidain|والدین|دونوں والدین/i.test(t);
  const twoDeaths = /parents died|walidain inteqal|abba aur ammi|والد اور والدہ/i.test(t);
  const manyDeaths = /(died|death|inteqal|passed away).{0,40}(and|aur|,).{0,40}(died|death|inteqal|passed away)/i.test(t);
  const oneParent = /(father|walid|abba|والد)\s+(?:ka|ki)?\s*(?:inteqal|intiqal|death|died|passed)/i.test(t)
    || /(mother|walida|ammi|والدہ)\s+(?:ka|ki)?\s*(?:inteqal|intiqal|death|died|passed)/i.test(t);
  const deaths: Analysis['deaths'] = bothParents || twoDeaths
    ? 'both_parents'
    : manyDeaths ? 'many'
    : oneParent ? 'one_parent'
    : 'unknown';

  const wantsNumbers = /calculate|hisaab|hissa nikal|kitna hissa|shares|تقسم|حصہ کتنا|calculate shares/i.test(t);
  const wantsDraft = /draft|likh|darkhwast|application|notice|درخواست|لکھ/i.test(t);

  const heldByRelative = !!respondent && /took|rakh|rok|qabza|kabza|occup|dispossess|not giving|nahi de|nahi de raha|le liya|لیا|قبضہ/i.test(t);
  const soldOrGifted = /\bsold\b|\bgift\b|\bhiba\b|\btransfer\b|bech|بیچ|ہبہ|منتقلی/i.test(t);

  const intent: Intent =
    soldOrGifted ? 'sold_or_gifted'
    : heldByRelative ? 'held_by_relative'
    : wantsNumbers ? 'numbers'
    : /succession certificate|janshini|جانشینی|succession/i.test(t) ? 'succession'
    : /\bpaper|document|kaghaz|کاغذ/i.test(t) ? 'papers'
    : 'general';

  // ——— heir-class completeness (F5): which classes do we still know nothing about? ———
  const rels = new Set(knownHeirRels);
  const saidSpouse = /wife|biwi|husband|shohar|بیوی|شوہر|widow|bezwa/i.test(t);
  const saidChildren = /son|daughter|beta|beti|بیٹا|بیٹی|children|kids|aulaad|اولاد/i.test(t);
  const saidParents = /father|mother|walid|walida|abba|ammi|والد|والدہ/i.test(t);
  const saidSiblings = /brother|sister|bhai|behen|بھائی|بہن|uncle|chacha|taya|mamu|ماموں|چچا/i.test(t);

  const has = (cls: string[]) => cls.some((r) => rels.has(r));
  const gaps: HeirClassGap[] = [];
  if (!saidSpouse && !has(['wife', 'husband'])) gaps.push('spouse');
  if (!saidChildren && !has(['son', 'daughter'])) gaps.push('children');
  if (!saidParents && !has(['father', 'mother'])) gaps.push('parents');
  if (!saidSiblings && !has(['full_brother', 'full_sister', 'paternal_brother', 'maternal_brother'])) gaps.push('siblings');

  const missingQuestion = buildMissingQuestion(gaps, { intent, deaths, respondent, respondentRel, place, docsMentioned, assetKinds }, register);

  return {
    register, intent, place, province, respondent,
    respondentRel: respondentHit?.rel ?? null,
    assetKinds, assetNote, docsMentioned, deaths,
    wantsNumbers, wantsDraft,
    heirClassGaps: gaps, missingQuestion
  };
}

/** ONE missing fact per turn, with chips where the answer is enumerable (F8). */
function buildMissingQuestion(
  gaps: HeirClassGap[],
  ctx: { intent: Intent; deaths: Analysis['deaths']; respondent: string | null; respondentRel: Analysis['respondentRel']; place: string | null; docsMentioned: string[]; assetKinds: string[] },
  reg: Reg
): Analysis['missingQuestion'] {
  const pick = <T>(r: Record<Reg, T>): T => r[reg] ?? r.en;

  // Order of deaths comes first when two people died — it changes devolution (F4).
  if (ctx.deaths === 'both_parents' || ctx.deaths === 'many') {
    return {
      text: pick({
        en: 'Which parent died first — your father or your mother? The order changes who inherits from whom.',
        ur: 'پہلے کون انتقال کر گیا — والد یا والدہ؟ ترتیب سے وراثت بدل جاتی ہے۔',
        roman: 'Pehle kaun inteqal kar gaya — walid ya walida? Tarteeb se wirasat badal jati hai.'
      }),
      chips: [pick({ en: 'Father died first', ur: 'والد پہلے', roman: 'Walid pehle' }),
              pick({ en: 'Mother died first', ur: 'والدہ پہلے', roman: 'Walida pehle' }),
              pick({ en: 'Same time / not sure', ur: 'ایک ساتھ / معلوم نہیں', roman: 'Saath / maloom nahi' })]
    };
  }
  // asaba / uncle question only when the holder is a collateral, not a spouse
  if (gaps.includes('siblings') && ctx.respondent && (ctx.respondentRel === 'uncle' || ctx.respondentRel === 'cousin' || ctx.respondentRel === 'brother')) {
    return {
      text: pick({
        en: `Is the ${ctx.respondent} your late parent's brother (so also a legal heir of the estate), and is he alive?`,
        ur: `کیا ${ctx.respondent} مرحوم کے بھائی ہیں (یعنی وراثت میں قانونی وارث بھی)، اور کیا وہ حیات ہیں؟`,
        roman: `Kya ${ctx.respondent} marhum ke bhai hain (yani wirasat mein qanooni waris bhi), aur kya wo hayat hain?`
      }),
      chips: [pick({ en: 'Yes — parent’s brother, alive', ur: 'جی ہاں — والد کا بھائی، حیات', roman: 'Ji haan — walid ka bhai, hayat' }),
              pick({ en: 'Yes, but he has died', ur: 'ہاں، مگر وہ فوت ہو گئے', roman: 'Haan, magar wo foot ho gaye' }),
              pick({ en: 'No — only holding the land', ur: 'نہیں — صرف زمین رکھے ہوئے ہیں', roman: 'Nahi — sirf zameen rakhay huay' })]
    };
  }
  if (gaps.includes('spouse')) {
    return {
      text: pick({
        en: 'Was the deceased married at the time of death — is the spouse (wife or husband) still alive?',
        ur: 'انتقال کے وقت شادی شدہ تھے؟ شریکِ حیات (بیوی یا شوہر) حیات ہیں؟',
        roman: 'Inteqal ke waqt shaadi shuda thay? Shareek-e-hayat (biwi ya shohar) hayat hain?'
      }),
      chips: [pick({ en: 'Yes, alive', ur: 'جی ہاں، حیات', roman: 'Ji haan, hayat' }),
              pick({ en: 'No spouse', ur: 'شریکِ حیات نہیں', roman: 'Koi shareek-e-hayat nahi' }),
              pick({ en: 'Not sure', ur: 'معلوم نہیں', roman: 'Maloom nahi' })]
    };
  }
  if (gaps.includes('children')) {
    return {
      text: pick({
        en: 'Who are the children of the deceased — sons and daughters, and how many of each?',
        ur: 'مرحوم کی اولاد کون کون ہے — بیٹے اور بیٹیاں، کتنے؟',
        roman: 'Marhum ki aulaad kaun kaun hai — bete aur betiyan, kitne?'
      }),
      chips: [pick({ en: 'Only daughters', ur: 'صرف بیٹیاں', roman: 'Sirf betiyan' }),
              pick({ en: 'Sons and daughters', ur: 'بیٹے اور بیٹیاں', roman: 'Bete aur betiyan' }),
              pick({ en: 'Only sons', ur: 'صرف بیٹے', roman: 'Sirf bete' })]
    };
  }
  if (gaps.includes('parents')) {
    return {
      text: pick({
        en: 'Are the deceased’s own parents alive — father, mother, both, or neither?',
        ur: 'مرحوم کے والدین حیات ہیں — والد، والدہ، دونوں یا کوئی نہیں؟',
        roman: 'Marhum ke walidain hayat hain — walid, walida, dono ya koi nahi?'
      }),
      chips: [pick({ en: 'Both alive', ur: 'دونوں حیات', roman: 'Dono hayat' }),
              pick({ en: 'Mother only', ur: 'صرف والدہ', roman: 'Sirf walida' }),
              pick({ en: 'Neither alive', ur: 'کوئی نہیں', roman: 'Koi nahi' })]
    };
  }
  if (false && ctx.docsMentioned.includes('unspecified_proof')) {
    return {
      text: pick({
        en: 'For proof of parentage, which document do you already have — the Family Registration Certificate (FRC), a birth certificate, or a B-form? If none, the FRC from NADRA is the first one to get.',
        ur: 'رشتے کے ثبوت کے لیے کون سی دستاویز ہے — ایف آر سی، برتھ سرٹیفکیٹ، یا بی فارم؟ نہ ہو تو NADRA سے ایف آر سی پہلے لیں۔',
        roman: 'Rishtay ke saboot ke liye kaun si dastaveez hai — FRC, birth certificate, ya B-form? Na ho to NADRA se FRC pehle lein.'
      }),
      chips: [pick({ en: 'I have the FRC', ur: 'ایف آر سی ہے', roman: 'FRC hai' }),
              pick({ en: 'Birth certificate / B-form', ur: 'برتھ سرٹیفکیٹ / بی فارم', roman: 'Birth certificate / B-form' }),
              pick({ en: 'Nothing yet', ur: 'کچھ نہیں', roman: 'Kuch nahi' })]
    };
  }
  if (!ctx.place) {
    return {
      text: pick({
        en: 'Which district is the property in? That decides which court and which revenue office you go to.',
        ur: 'جائیداد کس ضلع میں ہے؟ اسی سے عدالت اور ریونیو دفتر طے ہوتا ہے۔',
        roman: 'Jaidad kis zile mein hai? Isi se adalat aur revenue daftar tay hota hai.'
      }),
      chips: [pick({ en: 'Faisalabad', ur: 'فیصل آباد', roman: 'Faisalabad' }),
              pick({ en: 'Lahore', ur: 'لاہور', roman: 'Lahore' }),
              pick({ en: 'Other district', ur: 'دوسرا ضلع', roman: 'Doosra zila' })]
    };
  }
  return null;
}

/* ————————————————— 3. the answer (F2) ————————————————— */

type FlowStep = { en: string; ur?: string; roman?: string; sourceId: string };
type FlowShape = {
  id: string;
  title: Record<string, string>;
  steps: FlowStep[];
  followups: Record<string, string[]>;
};

const FLOWS = (flowsPkg as { flows: FlowShape[] }).flows;
const byId = (id: string): FlowShape | null => FLOWS.find((f) => f.id === id) ?? null;

/** Which pack entry answers this intent. Real ids only — a miss returns null. */
export function flowForIntent(intent: Intent): FlowShape | null {
  if (intent === 'held_by_relative' || intent === 'sold_or_gifted') {
    // Main track: record → notice → suit → injunction (works in every province).
    // The free Punjab ombudsperson track is appended separately as a parallel route.
    return byId('property_recovery_cohair') ?? byId('woman_property_punjab');
  }
  if (intent === 'succession') return byId('succession_certificate_punjab');
  return null;
}

export type ComposedReply = {
  reply: string;
  guide: string | null;      // deterministic render of the flow steps (survives a model failure)
  sources: { ref: string; sourceId: string }[];
  followUps: string[];
  nextStep: { id: 'process' | 'shares' | 'papers' | 'answer'; label: Record<Reg, string> };
};

const NEXT = {
  process: { id: 'process', label: { en: 'Next: see the process', ur: 'اگلا: طریقہ کار دیکھیں', roman: 'Agla: tareeqa-e-kaar dekhein' } },
  shares: { id: 'shares', label: { en: 'Next: see the shares', ur: 'اگلا: حصے دیکھیں', roman: 'Agla: hisse dekhein' } },
  papers: { id: 'papers', label: { en: 'Next: prepare papers', ur: 'اگلا: کاغذات تیار کریں', roman: 'Agla: kaghazat tayyar karein' } },
  answer: { id: 'answer', label: { en: 'Next: ask a follow-up', ur: 'اگلا: اگلا سوال پوچھیں', roman: 'Agla: agla sawal poochein' } }
} as const;

const COPY = {
  understood: {
    en: 'Understood',
    ur: 'سمجھ گیا',
    roman: 'Samajh gaya'
  },
  held: {
    en: 'A relative is holding the whole estate and will not divide it. He can hold the land, but he cannot delete your share — a daughter’s share is protected by law (beti ka hissa mehfooz hai); possession does not change it.',
    ur: 'ایک رشتہ دار پوری جائیداد روکے ہوئے ہے اور تقسیم نہیں کرتا۔ وہ زمین اپنے پاس رکھ سکتا ہے، مگر آپ کا حصہ مٹا نہیں سکتا — بیٹی کا حصہ قانون سے محفوظ ہے، قبضے سے نہیں بدلتا۔',
    roman: 'Aik rishtedar poori jaidad rokay huay hai aur taqseem nahi karta. Wo zameen apne paas rakh sakta hai, magar aap ka hissa mita nahi sakta — beti ka hissa qanoon se mehfooz hai, qabzay se nahi badalta.'
  },
  sold: {
    en: 'Land sold or gifted without all the heirs agreeing is not automatically gone — a transfer made without the co-heirs can be challenged, but the time limits are strict, so the record comes first.',
    ur: 'سب وارثوں کی رضامندی کے بغیر بیچی یا ہبہ کی گئی زمین خود بخود ختم نہیں ہوتی — ایسی منتقلی کو چیلنج کیا جا سکتا ہے، مگر مدتیں سخت ہیں، اس لیے پہلے ریکارڈ لیں۔',
    roman: 'Sab warison ki razamandi ke baghair bechi ya hiba ki gayi zameen khud-ba-khud khatam nahi hoti — aisi muntaqili ko challenge kiya ja sakta hai, magar muddatein sakht hain, is liye pehle record lein.'
  },
  numbers: {
    en: 'The shares are computed by the deterministic engine, not by a language model.',
    ur: 'حصے ایک محدث انجن نکالتا ہے، کوئی لینگویج ماڈل نہیں۔',
    roman: 'Hisse aik deterministic engine nikalta hai, koi language model nahi.'
  },
  papers: {
    en: 'Papers for an inheritance claim follow a fixed order: proof of the relationship, proof of the estate, then the office that converts those into a legal share.',
    ur: 'وراثت کے کاغذات کی ایک مقرر ترتیب ہے: رشتے کا ثبوت، جائیداد کا ثبوت، پھر وہ دفتر جو انہیں قانونی حصے میں بدلتا ہے۔',
    roman: 'Wirasat ke kaghazat ki aik muqarrar tarteeb hai: rishtay ka saboot, jaidad ka saboot, phir wo daftar jo inhein qanooni hissay mein badalta hai.'
  },
  succession: {
    en: 'A succession certificate is the standard way to prove who inherits, and it is the paper banks and registries ask for first.',
    ur: 'جانشینی سرٹیفکیٹ یہ ثابت کرنے کا معیاری طریقہ ہے کہ وارث کون ہیں، اور بینک و رجسٹری سب سے پہلے یہی مانگتے ہیں۔',
    roman: 'Succession certificate yahi sabit karne ka mayaari tareeqa hai ke waris kaun hain, aur bank o registry sab se pehle yahi maangte hain.'
  },
  general: {
    en: 'Here is the route that fits what you described.',
    ur: 'آپ کی صورتحال کے لیے راستہ یہ ہے۔',
    roman: 'Aap ki soorat-e-haal ke liye raasta yeh hai.'
  }
} as const;

/**
 * Compose the answer. `graphSummary` is filled only when the deterministic engine
 * actually ran; the reply then talks about those shares instead of inventing any.
 */
export function composeAnswer(opts: {
  text: string;
  analysis: Analysis;
  graphSummary?: { heirCount: number; sum: number; lines: string[]; provisional: boolean; provisionalReasons: string[] } | null;
}): ComposedReply {
  const { analysis: a } = opts;
  const reg = a.register;
  const L = (r: Record<Reg, string>) => r[reg] ?? r.en;

  const bits: string[] = [];

  // (a) confirmation, 1–2 lines, with the facts we actually read
  const facts: string[] = [];
  if (a.place) facts.push(`${a.place.replace(/\b\w/g, (m) => m.toUpperCase())}`);
  if (a.deaths === 'both_parents') facts.push(L({ en: 'both parents deceased', ur: 'دونوں والدین کا انتقال', roman: 'dono walidain ka inteqal' }));
  else if (a.deaths === 'many') facts.push(L({ en: 'more than one death', ur: 'ایک سے زیادہ انتقال', roman: 'aik se zyada inteqal' }));
  if (a.respondent) facts.push(L({ en: `the ${a.respondent} is holding it`, ur: `${a.respondent} کے پاس ہے`, roman: `${a.respondent} ke paas hai` }));
  if (a.assetNote) facts.push(`${a.assetNote}${a.assetKinds.includes('land') ? L({ en: ' of land', ur: ' زمین', roman: ' zameen' }) : ''}`);
  else if (a.assetKinds.length) facts.push(a.assetKinds.join(', '));

  bits.push(
    `${L(COPY.understood)}${facts.length ? ` — ${facts.join(' · ')}` : ''}.`
  );

  // (b) the direct answer
  bits.push('');
  bits.push(L(COPY[a.intent === 'numbers' ? 'numbers' : a.intent === 'papers' ? 'papers' : a.intent === 'succession' ? 'succession' : a.intent === 'sold_or_gifted' ? 'sold' : a.intent === 'held_by_relative' ? 'held' : 'general']));

  // engine output, when it exists — reported, never recomputed
  if (opts.graphSummary) {
    const g = opts.graphSummary;
    const sumStr = Math.abs(g.sum - 1) < 1e-9 ? '1' : g.sum.toFixed(3);
    bits.push('');
    const provText = L({
      en: `PROVISIONAL — the engine ran on the heirs you named so far (${g.lines.join('; ')}), Σ = ${sumStr}. Assumed absent: ${g.provisionalReasons.join(', ')}. This is not a final distribution.`,
      ur: `عارضی — انجن نے صرف بتائے گئے وارثوں پر حساب کیا (${g.lines.join('; ')})، Σ = ${sumStr}۔ فرض کیا گیا کہ موجود نہیں: ${g.provisionalReasons.join(', ')}۔ یہ حتمی تقسیم نہیں۔`,
      roman: `PROVISIONAL — engine ne sirf bataye gaye warison par hisaab kiya (${g.lines.join('; ')}), Σ = ${sumStr}. Farz kiya gaya ke mojood nahi: ${g.provisionalReasons.join(', ')}. Yeh hatmi taqseem nahi.`
    });
    const finalText = L({
      en: `Engine shares (deterministic): ${g.lines.join('; ')} — Σ = ${sumStr}.`,
      ur: `انجن کے حصے (محدد): ${g.lines.join('; ')} — Σ = ${sumStr}۔`,
      roman: `Engine ke hisse (deterministic): ${g.lines.join('; ')} — Σ = ${sumStr}.`
    });
    bits.push(g.provisional ? provText : finalText);
  }

  // A request for papers still gets an answer here; the papers themselves are prepared
  // only in Full case mode after the fact gate (F3) — say so instead of going silent.
  if (a.wantsDraft) {
    bits.push('');
    bits.push(
      L({
        en: 'Papers are prepared in Full case mode, after you tick the facts on the case panel — nothing is drafted from a half-known case. The route below is what those papers are for.',
        ur: 'کاغذات مکمل کیس موڈ میں تیار ہوتے ہیں، جب آپ کیس پینل میں حقائق کی تصدیق کریں — ادھورے کیس پر کوئی ڈرافٹ نہیں بنتا۔ نیچے دیا راستہ انہی کاغذات کے لیے ہے۔',
        roman: 'Kaghazat mukammal case mode mein tayyar hote hain, jab aap case panel mein haqaiq ki tasdeeq karein — adhoore case par koi draft nahi banta. Neeche diya raasta inhi kaghazat ke liye hai.'
      })
    );
  }

  const flow = flowForIntent(a.intent);
  const sources: { ref: string; sourceId: string }[] = [];

  if (flow) {
    const langKey = reg === 'ur' ? 'ur' : 'en';
    const steps = flow.steps.slice(0, 5).map((s, i) => {
      sources.push({ ref: s.en.slice(0, 60), sourceId: s.sourceId });
      return `${i + 1}. ${(s as unknown as Record<string, string>)[langKey] ?? s.en} [${s.sourceId}]`;
    });
    bits.push('');
    bits.push(`${flow.title[langKey] ?? flow.title.en}`);
    bits.push(...steps);
  }

  // Parallel FREE route — Punjab only, and only for a woman denied her share (F2 guidance).
  if ((a.intent === 'held_by_relative' || a.intent === 'sold_or_gifted') && a.province === 'PUNJAB') {
    const wp = byId('woman_property_punjab');
    if (wp) {
      const langKey = reg === 'ur' ? 'ur' : 'en';
      bits.push('');
      bits.push(
        L({
          en: 'Parallel track — the FREE Punjab ombudsperson route: Punjab Enforcement of Women’s Property Rights Act, 2021 (Act X of 2021), no court fee and no lawyer:',
          ur: 'متوازی راستہ — پنجاب کا مفت اومبڈسپرسن راستہ: پنجاب انفورسمنٹ آف ویمنز پراپرٹی رائٹس ایکٹ 2021 (ایکٹ X 2021)، کوئی کورٹ فیس یا وکیل نہیں:',
          roman: 'Mutawazi raasta — Punjab ka muft Ombudsperson route: Punjab Enforcement of Women’s Property Rights Act, 2021 (Act X of 2021), koi court fee ya wakeel nahi:'
        })
      );
      for (const st of wp.steps.slice(0, 3)) {
        if (!sources.some((x) => x.sourceId === st.sourceId)) {
          sources.push({ ref: st.en.slice(0, 60), sourceId: st.sourceId });
        }
        bits.push(`• ${(st as unknown as Record<string, string>)[langKey] ?? st.en} [${st.sourceId}]`);
      }
    }
  }

  // office-status caveat, only where it is true and sourced
  if (a.intent === 'held_by_relative' || a.intent === 'sold_or_gifted') {
    bits.push('');
    bits.push(
      L({
        en: 'Office status: the Punjab ombudsperson post has been vacant since May 2025 and the backlog is large — file the complaint, but do not wait on it alone. [src-ombudsmanpunjab-how]',
        ur: 'دفتر کی صورتحال: پنجاب اومبڈسپرسن کا عہدہ مئی 2025 سے خالی ہے اور کام بہت جمع ہے — شکایت ضرور دیں، مگر اسی کے انتظار میں نہ رہیں۔ [src-ombudsmanpunjab-how]',
        roman: 'Daftar ki soorat-e-haal: Punjab Ombudsperson ka ohda May 2025 se khali hai aur kaam bohat jama hai — shikayat zaroor dein, magar sirf usi ke intezaar mein na rahein. [src-ombudsmanpunjab-how]'
      })
    );
    if (!sources.some((s) => s.sourceId === 'src-ombudsmanpunjab-how')) sources.push({ ref: 'Punjab Ombudsperson — how to complain', sourceId: 'src-ombudsmanpunjab-how' });
    if (!sources.some((s) => s.sourceId === 'src-punjab-women-property-2021')) sources.push({ ref: 'Punjab Enforcement of Women’s Property Rights Act, 2021', sourceId: 'src-punjab-women-property-2021' });
    // forced possession is a legal question, not a self-help one
    bits.push(
      L({
        en: 'If someone has taken physical possession, do not try to re-take it yourself — that is where people get a criminal case against them. Seek legal help for recovery/possession; the desk can only show the route. [src-qanoon-property-recovery]',
        ur: 'اگر کسی نے قبضہ کر لیا ہے تو خود زبردستی واپس لینے کی کوشش نہ کریں — اسی میں لوگوں کے خلاف فوجداری مقدمہ بن جاتا ہے۔ قبضے کی واپسی کے لیے قانونی مدد لیں؛ یہاں صرف راستہ دکھایا جا سکتا ہے۔ [src-qanoon-property-recovery]',
        roman: 'Agar kisi ne qabza kar liya hai to khud zabardasti wapas lene ki koshish na karein — isi mein logon ke khilaf foujdari muqadma ban jata hai. Qabzay ki wapsi ke liye qanooni madad lein; yahan sirf raasta dikhaya ja sakta hai. [src-qanoon-property-recovery]'
      })
    );
    if (!sources.some((s) => s.sourceId === 'src-qanoon-property-recovery')) sources.push({ ref: 'Property recovery route (record first)', sourceId: 'src-qanoon-property-recovery' });
  }

  // (c) exactly one question, if a class is still unknown
  if (a.missingQuestion) {
    bits.push('');
    bits.push(a.missingQuestion.text);
  }

  const nextStep = opts.graphSummary || a.wantsNumbers ? NEXT.shares : flow ? NEXT.process : a.wantsDraft ? NEXT.papers : NEXT.answer;

  const seen = new Set<string>();
  const uniqSources = sources.filter((s) => (seen.has(s.sourceId) ? false : (seen.add(s.sourceId), true)));

  return {
    reply: bits.join('\n'),
    guide: null,
    sources: uniqSources,
    followUps: flow ? (flow.followups[reg === 'ur' ? 'ur' : 'en'] ?? []).slice(0, 2) : [],
    nextStep
  };
}

/** Plain render used when the model fails — deterministic, still an ANSWER (F2). */
export function guideOnly(text: string, knownHeirRels: string[] = []): string {
  const a = analyse(text, knownHeirRels);
  return composeAnswer({ text, analysis: a }).reply;
}
