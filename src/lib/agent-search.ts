// Deterministic retrieval + intent detection for Miras Agent (plan-agent-great §4).
// Research rule: always-inject top-k (middleware-style), never trust the LLM to search.
import statutesPkg from '@k/statutes-index.json';
import flowsPkg from '@k/agent-flows.json';
import anatomyPkg from '@k/doc-anatomy.json';

export type StatuteHit = { act: string; section: string; heading: string; text: string; score: number };
export type Flow = (typeof flowsPkg.flows)[number];
export type AnatomyKind = (typeof anatomyPkg.kinds)[number];

type CorpusRow = { act: string; chapter: string; section: string; heading: string; text: string; sourceId?: string; fetchedAt?: string; verbatim?: boolean };
const SECTIONS = (statutesPkg as { sections: CorpusRow[] }).sections;
const FLOWS = (flowsPkg as { flows: Flow[] }).flows;
const KINDS = (anatomyPkg as { kinds: AnatomyKind[] }).kinds;

const STOP = new Set([
  'the', 'a', 'an', 'of', 'to', 'in', 'is', 'are', 'and', 'or', 'for', 'on', 'my', 'i',
  'me', 'we', 'you', 'it', 'that', 'this', 'with', 'from', 'at', 'by', 'be', 'was', 'were',
  'ka', 'ke', 'ki', 'hai', 'hain', 'ho', 'kya', 'kaise', 'kab', 'konsa', 'mera', 'meri', 'mere',
  'میں', 'کا', 'کے', 'کی', 'ہے', 'ہیں', 'اور', 'یا', 'کے لیے', 'کیا', 'کیسے', 'کب'
]);

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .split(/[^\p{L}\p{N}§]+/u)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP.has(t));
}

/** BM25-lite: term overlap over section text/heading/act, + section-number bonus. */
export function searchStatutes(query: string, k = 3): StatuteHit[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const scored: StatuteHit[] = [];
  for (const s of SECTIONS) {
    const text = s.text.toLowerCase();
    const head = s.heading.toLowerCase();
    const act = s.act.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (text.includes(t)) score += 1;
      if (head.includes(t)) score += 2;
      if (act.includes(t)) score += 1;
      if (s.section.toLowerCase() === t || `section ${s.section}` === t || `s.${s.section}` === t) score += 6;
    }
    if (score > 0) scored.push({ act: s.act, section: s.section, heading: s.heading, text: s.text, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}

export function detectFlow(query: string): Flow | null {
  const q = query.toLowerCase();
  let best: { flow: Flow; hits: number } | null = null;
  for (const f of FLOWS) {
    let hits = 0;
    for (const lang of ['en', 'ur', 'roman'] as const) {
      for (const kw of f.triggers[lang] ?? []) {
        if (q.includes(kw.toLowerCase())) hits += 1;
      }
    }
    if (hits > 0 && (!best || hits >= best.hits)) best = { flow: f, hits };
  }
  return best?.flow ?? null;
}

const ANATOMY_TRIGGERS: Record<string, string[]> = {
  legal_notice: ['legal notice', 'notice bhej', 'نوٹس', 'notice send'],
  ombudsperson_complaint: ['ombudsperson complaint', 'shikayat darj', 'شکایت', 'complaint form'],
  succession_petition: ['succession petition', 'sc application', 'وراثتی درخواست', 'petition draft'],
  affidavit: ['affidavit', 'قسم نامه', 'قسم نامہ', 'oath'],
  intiqal_file: ['intiqal file', 'mutation file', 'انتقال فائل', 'intiqal documents']
};

export function detectAnatomy(query: string): AnatomyKind | null {
  const q = query.toLowerCase();
  for (const kind of KINDS) {
    for (const kw of ANATOMY_TRIGGERS[kind.id] ?? []) {
      if (q.includes(kw)) return kind;
    }
  }
  return null;
}

/** Does this text look like family facts (→ run the parse/engine path)? */
export function looksLikeFacts(q: string): boolean {
  const t = q.toLowerCase();
  const kws = [
    'wife', 'husband', 'son', 'daughter', 'father', 'mother', 'brother', 'sister',
    'biwi', 'shohar', 'beta', 'beti', 'walid', 'walida', 'bhai', 'behen', 'marhum', 'marhuma',
    'بیوی', 'شہر', 'بیٹا', 'بیٹی', 'والد', 'والدہ', 'بھائی', 'بہن', 'مرحوم', 'مرحومہ',
    'heirs', 'waris', 'وارث', 'ورثہ'
  ];
  return kws.some((k) => t.includes(k));
}

/* ————— Laws section: trilingual browse/search over the statute index ————— */
import lawsPkg from '@k/laws-trilingual.json';

export type ThinkMode = 'quick' | 'deep' | 'research';
export type LawLang = 'en' | 'roman' | 'ur';

type LawEntry = {
  key: string;
  heading_roman: string;
  heading_ur: string;
  summary_en: string;
  summary_roman: string;
  summary_ur: string;
};
const LAW_ENTRIES = new Map<string, LawEntry>(
  (lawsPkg as { entries: LawEntry[] }).entries.map((e) => [e.key, e])
);

export type LawHit = {
  key: string;
  slug: string;
  act: string;
  section: string;
  heading: string;
  text: string;
  headingLocalized: string;
  summaryLocalized: string;
  hasTranslation: boolean;
  /** Where this row's text comes from + when it was fetched (Phase-6 provenance stamp). */
  sourceId: string;
  fetchedAt: string;
  /** true = verbatim official text from the dataset; false = plain-English summary of the official text. */
  verbatim: boolean;
};

// Every act in knowledge/statutes-index.json MUST have an explicit branch here.
// The old fallback silently mapped unknown acts to 'ppc' (the PPC trap) — it is
// now a named throw, so a new act fails loudly in tests instead of masquerading.
export const ACT_SLUGS = ['mflo', 'tpa', 'lim', 'ppc', 'succ', 'lasc', 'wpra-pb', 'wpra-kp', 'ida', 'gw'] as const;
export type ActSlug = (typeof ACT_SLUGS)[number];

const ACT_MATCHERS: { slug: ActSlug; test: (a: string) => boolean }[] = [
  { slug: 'mflo', test: (a) => a.startsWith('Muslim Family Laws') },
  { slug: 'tpa', test: (a) => a.startsWith('Transfer of Property') },
  { slug: 'lim', test: (a) => a.startsWith('Limitation') },
  { slug: 'ppc', test: (a) => a.startsWith('Pakistan Penal') },
  { slug: 'succ', test: (a) => a.startsWith('Succession Act') },
  { slug: 'lasc', test: (a) => a.startsWith('Letters of Administration') },
  { slug: 'wpra-pb', test: (a) => a.startsWith('Punjab Enforcement of Women') },
  { slug: 'wpra-kp', test: (a) => a.startsWith('Khyber Pakhtunkhwa Enforcement') },
  { slug: 'ida', test: (a) => a.startsWith('Illegal Dispossession') },
  { slug: 'gw', test: (a) => a.startsWith('Guardian and Wards') }
];

export function slugOfAct(act: string): ActSlug {
  const hit = ACT_MATCHERS.find((m) => m.test(act));
  if (!hit) throw new Error(`slugOfAct: no slug for act "${act}" — add a branch in src/lib/agent-search.ts`);
  return hit.slug;
}

function localized(e: LawEntry | undefined, lang: LawLang, kind: 'heading' | 'summary'): string {
  if (!e) return '';
  if (lang === 'ur') return kind === 'heading' ? e.heading_ur : e.summary_ur;
  if (lang === 'roman') return kind === 'heading' ? e.heading_roman : e.summary_roman;
  return kind === 'heading' ? '' : e.summary_en; // en heading falls back to source heading
}

/** Browse (empty q) or search the statute corpus. act = slug filter. */
export function searchLaws(
  q: string,
  opts: { act?: string; lang?: LawLang; limit?: number } = {}
): { total: number; results: LawHit[] } {
  const lang = opts.lang ?? 'en';
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), 60);
  const slugFilter = ACT_SLUGS.includes(opts.act as ActSlug) ? (opts.act as ActSlug) : null;
  const tokens = tokenize(q);

  let rows = SECTIONS.filter((s) => !slugFilter || slugOfAct(s.act) === slugFilter);
  if (tokens.length > 0) {
    const scored: { s: (typeof rows)[number]; score: number }[] = [];
    for (const s of rows) {
      const head = s.heading.toLowerCase();
      const text = s.text.toLowerCase();
      const act = s.act.toLowerCase();
      let score = 0;
      for (const t of tokens) {
        if (head.includes(t)) score += 3;
        if (text.includes(t)) score += 1;
        if (act.includes(t)) score += 1;
        if (s.section.toLowerCase() === t) score += 5;
      }
      if (score > 0) scored.push({ s, score });
    }
    scored.sort((a, b) => b.score - a.score);
    rows = scored.slice(0, limit).map((x) => x.s);
  } else {
    // browse: stable act order then section number
    const order = (a: string) => {
      const i = ACT_MATCHERS.findIndex((m) => m.test(a));
      return i === -1 ? ACT_MATCHERS.length : i;
    };
    rows = [...rows].sort((a, b) => order(a.act) - order(b.act) || num(a.section) - num(b.section)).slice(0, limit);
  }

  const results: LawHit[] = rows.map((s) => {
    const key = `${slugOfAct(s.act)}|${s.section}`;
    const entry = LAW_ENTRIES.get(key);
    return {
      key,
      slug: slugOfAct(s.act),
      act: s.act,
      section: s.section,
      heading: s.heading,
      text: s.text,
      headingLocalized: localized(entry, lang, 'heading') || s.heading,
      summaryLocalized: localized(entry, lang, 'summary'),
      hasTranslation: Boolean(entry),
      sourceId: s.sourceId ?? 'src-dataset-paklaw',
      fetchedAt: s.fetchedAt ?? '2026-12-01',
      verbatim: s.verbatim !== false
    };
  });
  const total = slugFilter
    ? SECTIONS.filter((s) => slugOfAct(s.act) === slugFilter).length
    : SECTIONS.length;
  return { total, results };
}

function num(section: string): number {
  const n = parseInt(section, 10);
  return Number.isNaN(n) ? 9_999 : n;
}

/* ————— Thinking modes (user chooses how the agent thinks) ————— */
export const MODE_CONFIG: Record<ThinkMode, { k: number; excerpt: number; tokens: number }> = {
  quick: { k: 1, excerpt: 600, tokens: 450 },
  deep: { k: 3, excerpt: 900, tokens: 950 },
  research: { k: 5, excerpt: 1300, tokens: 1300 }
};

export function normalizeMode(x: unknown): ThinkMode {
  return x === 'quick' || x === 'research' ? x : 'deep';
}

// [LEGAL AID] context — helplines, NGOs, regional complaint routes (knowledge/legal-aid.json).
import aidPkg from '@k/legal-aid.json';

type Aid = typeof aidPkg & {
  helplines: { id: string; label: { en: string; ur: string }; number: string; sourceId: string }[];
  orgs: { id: string; name: string; help: { en: string; ur: string }; contact: string | null; sourceId: string }[];
  routes: { id: string; region: string; label: { en: string; ur: string }; how: { en: string; ur: string }; contact: string | null; sourceId: string }[];
};
const AID = aidPkg as Aid;

/** Compact block appended to buildContext when the user asks about help/offices/NGOs. */
export function buildLegalAidContext(locale: 'en' | 'ur' = 'en'): string {
  const L = locale === 'ur' ? 'ur' : 'en';
  const src = new Set<string>();
  const hl = AID.helplines.map((h) => { src.add(h.sourceId); return `- ${h.label[L]}: ${h.number}`; }).join('\n');
  const orgs = AID.orgs.map((o) => { src.add(o.sourceId); return `- ${o.name}${o.contact ? ` (${o.contact})` : ''} — ${o.help[L]}`; }).join('\n');
  const routes = AID.routes.map((r) => { src.add(r.sourceId); return `- [${r.region}] ${r.label[L]} → ${r.how[L]}${r.contact ? ` | ${r.contact}` : ''}`; }).join('\n');
  return [
    '[LEGAL AID — verified helplines, NGOs and complaint routes; mention these when the user asks where to go or who can help]',
    `Helplines:\n${hl}`,
    `Organisations:\n${orgs}`,
    `Routes:\n${routes}`,
    `sourceIds: ${Array.from(src).join(', ')}`,
    'Always say: free routes first (ombudsperson), lawyer for civil court; this is educational guidance, not legal advice.'
  ].join('\n\n');
}
