// Deterministic retrieval + intent detection for Miras Agent (plan-agent-great §4).
// Research rule: always-inject top-k (middleware-style), never trust the LLM to search.
import statutesPkg from '@k/statutes-index.json';
import flowsPkg from '@k/agent-flows.json';
import anatomyPkg from '@k/doc-anatomy.json';

export type StatuteHit = { act: string; section: string; heading: string; text: string; score: number };
export type Flow = (typeof flowsPkg.flows)[number];
export type AnatomyKind = (typeof anatomyPkg.kinds)[number];

const SECTIONS = (statutesPkg as { sections: { act: string; chapter: string; section: string; heading: string; text: string }[] }).sections;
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
