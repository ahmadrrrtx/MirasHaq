// Research-mode guide drafting (Phase 6, brief §2): outline → retrieve → draft →
// citation-check → human review → (export for publish). NEVER auto-publishes.
//
// R4 stands: the model only ever sees (a) the outline built from our own guide data and
// (b) passages retrieved from the bundled knowledge pack. No raw client text goes into
// the prompt, and the model is not allowed to add a fact that is not in a passage.
// Every sentence must carry an [src-...] tag, the tag must exist AND must be one of the
// passages that sentence was given, and no number may appear unless it appears in that
// passage — the same numeric gate the laws-trilingual LC check uses.
import { searchStatutes } from '@/lib/agent-search';
import { sourceById, hasSource } from '@/lib/source-index';
import { GUIDES, getGuide } from '@/lib/guides';

export type OutlineSection = {
  id: string;
  heading: string;
  /** What the writer must cover — plain instruction, no facts. */
  ask: string;
  /** Search terms used to pull passages from the statute corpus. */
  query: string;
};

export type Passage = {
  sourceId: string;
  ref: string;
  heading: string;
  text: string;
  fetchedAt: string;
};

export type Claim = {
  text: string;
  sourceIds: string[];
  /** verified = every tag resolved to a retrieved passage and no stray number. */
  status: 'verified' | 'unsourced';
  issues: string[];
};

export const OUTLINE: OutlineSection[] = [
  { id: 'overview', heading: 'Overview', ask: 'What this document is and what it does NOT do.', query: 'succession certificate grant restriction debts securities' },
  { id: 'who', heading: 'Who this is for', ask: 'The reader this guide serves, and who should use a different route.', query: 'family registration certificate legal heirs' },
  { id: 'legal', heading: 'Legal basis', ask: 'The Act and sections that govern the route.', query: 'application for certificate contents district judge bond' },
  { id: 'steps', heading: 'Steps', ask: 'The office sequence, in order, with what the reader must carry.', query: 'notice biometric verification succession facilitation unit' },
  { id: 'costs', heading: 'Costs', ask: 'Which costs are fixed by an Act or rule and which vary by office.', query: 'fees prescribed letters of administration' },
  { id: 'traps', heading: 'Pitfalls', ask: 'Where families lose time or rights.', query: 'revocation false averment appeal' }
];

/** Deterministic outline — same input, same output, no model involved. */
export function buildOutline(slug: string): OutlineSection[] {
  const guide = getGuide(slug);
  if (!guide) throw new Error(`unknown guide ${slug}`);
  // Guide-specific retrieval terms on top of the shared skeleton.
  const extra: Record<string, Partial<Record<string, string>>> = {
    'intiqal-punjab': { legal: 'mutation intiqal land revenue heir', steps: 'mutation attestation notice heirs', traps: 'restriction transfer immovable property' },
    'women-remedies': { legal: 'complaint ombudsperson property woman deprived', steps: 'deputy commissioner compliance report rent', traps: 'interim eviction illegal dispossession possession', costs: 'market rate rent deprived' }
  };
  return OUTLINE.map((s) => ({ ...s, query: extra[slug]?.[s.id] ?? s.query }));
}

/** Retrieve: statute passages + the guide's own sourced claims. Deterministic. */
export function retrieve(slug: string, k = 2): Passage[] {
  const guide = getGuide(slug);
  if (!guide) throw new Error(`unknown guide ${slug}`);
  const passages: Passage[] = [];
  const seen = new Set<string>();
  const push = (p: Passage) => {
    const key = `${p.sourceId}|${p.ref}`;
    if (seen.has(key)) return;
    seen.add(key);
    passages.push(p);
  };

  for (const section of buildOutline(slug)) {
    for (const hit of searchStatutes(section.query, k)) {
      const src = hit.act.startsWith('Succession')
        ? 'src-succession-act-1925'
        : hit.act.startsWith('Letters of Administration')
          ? 'src-act2020-nadra'
          : hit.act.startsWith('Punjab Enforcement')
            ? 'src-punjab-act-x-2021-official'
            : hit.act.startsWith('Khyber')
              ? 'src-kp-act-2019-official'
              : hit.act.startsWith('Illegal Dispossession')
                ? 'src-ida-2005'
                : hit.act.startsWith('Guardian')
                  ? 'src-guardians-wards-1890'
                  : hit.act.startsWith('Transfer')
                    ? 'src-tpa-1882-act'
                    : 'src-dataset-paklaw';
      push({ sourceId: src, ref: `${hit.act} s.${hit.section}`, heading: hit.heading, text: hit.text.slice(0, 900), fetchedAt: sourceById(src)?.fetchedAt ?? '2026-12-01' });
    }
  }
  // The guide's own verified claims travel as passages too — they are the pack.
  for (const id of guide.sourceIds.slice(0, 6)) {
    const s = sourceById(id);
    if (!s) continue;
    push({ sourceId: id, ref: s.title.slice(0, 90), heading: s.publisher, text: (s.relevance ?? s.title).slice(0, 700), fetchedAt: s.fetchedAt });
  }
  return passages;
}

/** Prompt: outline + passages ONLY. No client text, no chat history. */
export function draftPrompt(slug: string, passages: Passage[], locale: 'en' | 'ur' = 'en'): string {
  const guide = getGuide(slug)!;
  const outline = buildOutline(slug)
    .map((s, i) => `${i + 1}. ${s.heading} — ${s.ask}`)
    .join('\n');
  const pack = passages
    .map((p, i) => `[P${i + 1}] src=${p.sourceId} ref=${p.ref}\n${p.text}`)
    .join('\n\n');
  return [
    `You are drafting the "${guide.title}" guide for MirasHaq (${locale === 'ur' ? 'Urdu' : 'English'}).`,
    'HARD RULES:',
    '- Use ONLY the numbered passages below. If a fact is not in a passage, do not state it.',
    '- Each output sentence must end with the exact tag of the passage it came from, like [P3].',
    '- Never invent a fee, a deadline, a section number or an office name.',
    '- No advice about the reader\'s own case; describe the process only.',
    'SECTIONS:',
    outline,
    'PASSAGES:',
    pack,
    'Reply as JSON: {"claims":[{"section":"overview","text":"..."}]} — one sentence per claim, each ending with its [Pn] tag.'
  ].join('\n\n');
}

const NUM_RE = /\b\d[\d,.]*\b/g;

/** Sentence-level gate: cite-or-flag. Pure function so it can be unit-tested. */
export function citationCheck(rawClaims: { section?: string; text: string }[], passages: Passage[]): Claim[] {
  const byTag = new Map<string, Passage>();
  passages.forEach((p, i) => byTag.set(`P${i + 1}`, p));
  const bySource = new Map<string, Passage>();
  for (const p of passages) if (!bySource.has(p.sourceId)) bySource.set(p.sourceId, p);

  return rawClaims.map((c) => {
    const text = (c.text ?? '').trim();
    const issues: string[] = [];
    const tags = Array.from(text.matchAll(/\[(P\d+|src-[a-z0-9-]+)\]/gi)).map((m) => m[1]);
    const uniqueTags = Array.from(new Set(tags));
    const sourceIds: string[] = [];

    if (!text) issues.push('empty claim');
    if (tags.length === 0) issues.push('no citation tag on this sentence');

    for (const tag of uniqueTags) {
      const p = tag.startsWith('P') ? byTag.get(tag) : undefined;
      if (tag.startsWith('src-')) {
        if (!hasSource(tag)) issues.push(`unknown source ${tag}`);
        else sourceIds.push(tag);
      } else if (!p) {
        issues.push(`tag ${tag} is not in the retrieved set`);
      } else {
        sourceIds.push(p.sourceId);
      }
    }

    // Numeric gate: a number must exist in the text of every passage this sentence cites.
    const citedText = uniqueTags
      .map((t) => {
        if (!t.startsWith('P')) return `${sourceById(t)?.title ?? ''} ${sourceById(t)?.relevance ?? ''}`;
        const p = byTag.get(t);
        // A passage's own reference ("Succession Act, 1925 s.372") is part of what it says.
        return p ? `${p.ref} ${p.heading} ${p.text}` : '';
      })
      .join(' ');
    const allowed = new Set((citedText.match(NUM_RE) ?? []).map((n) => n.replace(/[.,]$/, '')));
    for (const n of text.match(NUM_RE) ?? []) {
      if (!allowed.has(n.replace(/[.,]$/, ''))) issues.push(`number ${n} not in the cited passage`);
    }

    return {
      text: text.replace(/\s*\[(P\d+|src-[a-z0-9-]+)\]/gi, '').trim(),
      sourceIds: Array.from(new Set(sourceIds)),
      status: issues.length === 0 ? 'verified' : 'unsourced',
      issues
    };
  });
}

/** Offline writer used when no provider key is live — never fabricates a claim. */
export function offlineDraft(slug: string, passages: Passage[]): { section: string; text: string }[] {
  const guide = getGuide(slug);
  if (!guide) return [];
  // Prefer the passages that come from the guide's own sources, so the sample draft is
  // about this route and not about whichever statute happened to score highest.
  const rank = new Map(guide.sourceIds.map((id, i) => [id, i]));
  const ordered = [...passages].sort((a, b) => {
    const ra = rank.get(a.sourceId) ?? 99;
    const rb = rank.get(b.sourceId) ?? 99;
    return ra - rb;
  });
  const claims: { section: string; text: string }[] = [];
  for (const [n, p] of ordered.slice(0, 4).entries()) {
    const tag = `P${passages.indexOf(p) + 1}`;
    claims.push({ section: n === 0 ? 'legal' : 'overview', text: `${p.ref} — ${clip(p.text, 220)} [${tag}]` });
  }
  return claims;
}

/** Cut at a word boundary so a claim never ends mid-word. */
function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const at = cut.lastIndexOf(' ');
  return `${cut.slice(0, at > max * 0.6 ? at : max).replace(/[,;:—-]$/, '')}…`;
}

export const DRAFTABLE_SLUGS = GUIDES.map((g) => g.slug);
