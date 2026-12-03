// Phase-4 draft renderer (brief §2) — the ONE pipeline behind /drafts and the
// agent's "Ask agent to draft" route.
//
// Rules (R4, hard):
//   1. Fills EVERY field the case already knows — from CaseFacts/HeirGraph ONLY.
//   2. Unknown fields render as explicit fill-in instructions:
//        [CNIC: fill before filing — masked for privacy]
//      NEVER a vague [___] for known data (and never [___] at all).
//   3. The renderer NEVER invents a fact: no defaults, no guesses, no "TBD".
//   4. Share fractions come from the engine (computeShares) only — never from
//      arithmetic on counts performed here.
// Pure functions — no React, no network. Client AND tests import this.

import { computeShares } from '@/engine/faraid';
import type { HeirGraph, ShareResult } from '@/engine/types';
import { ENGINE_VERSION } from '@/engine/faraid';
import type { CaseFacts } from '@/lib/case-facts';
import type { DraftTemplate, RawBlock, Bi, TemplateSource } from './schema';

export type DraftLang = 'en' | 'ur';

export type RenderCtx = {
  facts: CaseFacts;
  graph: HeirGraph | null;
  engineVersion?: string;
  now?: Date;
};

export type FillIn = { token: string; instruction: string; lang: DraftLang };

export type RenderedBlock =
  | { kind: 'text'; style: 'h1' | 'h2' | 'h3' | 'p'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'kv'; rows: { k: string; v: string }[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'sig'; lines: string[] }
  | { kind: 'pagebreak' };

export type RenderedDraft = {
  templateId: string;
  templateVersion: string;
  engineVersion: string;
  generatedDate: string; // YYYY-MM-DD
  lang: DraftLang;
  title: string;
  authority: string;
  statuteRefs: string[];
  blocks: RenderedBlock[];
  fillIns: FillIn[];
  attachments: string[];
  feeNote: string | null;
  processNote: string;
  warnings: string[];
  sources: TemplateSource[];
  footerLine: string;
  /** Plain text for artifacts / .txt download. */
  plainText: string;
};

// ---------------------------------------------------------------------------
// Token vocabulary — label + reason are bilingual; resolution is ctx-only.
// ---------------------------------------------------------------------------

type TokenDef = {
  label: Bi;
  /** Why the field is missing when it is (shown inside the instruction). */
  reason?: Bi;
  resolve: (c: RenderCtx) => string | null;
};

const REL_LABELS: Record<string, Bi> = {
  wife: { en: 'Wife', ur: 'بیوی' },
  husband: { en: 'Husband', ur: 'شوہر' },
  son: { en: 'Son', ur: 'بیٹا' },
  daughter: { en: 'Daughter', ur: 'بیٹی' },
  father: { en: 'Father', ur: 'والد' },
  mother: { en: 'Mother', ur: 'والدہ' },
  full_brother: { en: 'Full brother', ur: 'بھائی' },
  full_sister: { en: 'Sister', ur: 'بہن' },
  paternal_brother: { en: 'Paternal brother', ur: 'چچا بھائی' },
  paternal_sister: { en: 'Paternal sister', ur: 'چچی بہن' },
  maternal_brother: { en: 'Maternal brother', ur: 'ماما بھائی' },
  maternal_sister: { en: 'Maternal sister', ur: 'پھوپھی بہن' },
  grandson: { en: 'Grandson', ur: 'پوتا' },
  granddaughter: { en: 'Granddaughter', ur: 'پوتی' },
  grandfather: { en: 'Grandfather', ur: 'دادا' },
  grandmother: { en: 'Grandmother', ur: 'دادی' },
  uncle: { en: 'Uncle', ur: 'چچا' },
  nephew: { en: 'Nephew', ur: 'بھانجا' }
};

const relBi = (rel: string): Bi => REL_LABELS[rel] ?? { en: rel.replace(/_/g, ' '), ur: rel };

const relLabel = (rel: string, lang: DraftLang) => relBi(rel)[lang];

const instr = (label: Bi, reason: Bi | undefined, lang: DraftLang): string =>
  `[${label[lang]}: ${lang === 'en' ? 'fill before filing' : 'فائلنگ سے پہلے بھریں'} — ${(reason ?? { en: 'not in case facts', ur: 'کیس کے حقائق میں نہیں' })[lang]}]`;

/** Explicit instruction for a token the renderer will NOT guess. */
const fillFor = (token: string, lang: DraftLang): string => {
  const def = TOKENS[token];
  if (!def) return instr({ en: token, ur: token }, undefined, lang);
  return instr(def.label, def.reason, lang);
};

const heirsOf = (c: RenderCtx) => (c.graph?.heirs ?? []).filter((h) => h.alive);

/** Engine shares — the ONLY source of fractions (R4). Null when no graph. */
const engineShares = (c: RenderCtx): ShareResult[] | null =>
  c.graph ? computeShares(c.graph).shares : null;

const fracStr = (s: ShareResult | undefined): string | null =>
  s && !s.blocked && s.fraction ? `${s.fraction.n}/${s.fraction.d}` : null;

const knownAssets = (c: RenderCtx) => c.graph?.assets ?? [];

const firstLocation = (c: RenderCtx): string | null =>
  knownAssets(c).map((a) => a.note).find((n) => !!n) ?? c.facts.assets.map((a) => a.location).find((l) => !!l) ?? null;

const TOKENS: Record<string, TokenDef> = {
  'deceased.name': {
    label: { en: 'Marhum name', ur: 'مرحوم کا نام' },
    reason: { en: 'deceased name not in case facts', ur: 'مرحوم کا نام کیس کے حقائق میں نہیں' },
    resolve: (c) => c.facts.deceased.name ?? null
  },
  'deceased.death_date': {
    label: { en: 'Date of death', ur: 'وفات کی تاریخ' },
    reason: { en: 'date of death not in case facts', ur: 'وفات کی تاریخ کیس کے حقائق میں نہیں' },
    resolve: (c) => c.facts.deceased.death_date ?? null
  },
  'deceased.province': {
    label: { en: 'Province', ur: 'صوبہ' },
    reason: { en: 'province not in case facts', ur: 'صوبہ کیس کے حقائق میں نہیں' },
    resolve: (c) => c.facts.deceased.province ?? null
  },
  'deceased.sect': {
    label: { en: 'Sect', ur: 'مذہب' },
    reason: { en: 'sect not in case facts', ur: 'مذہب کیس کے حقائق میں نہیں' },
    resolve: (c) => c.facts.deceased.sect ?? null
  },
  'heirs.names': {
    label: { en: 'Heirs', ur: 'ورثہ' },
    reason: { en: 'no heirs recorded in case', ur: 'کیس میں کوئی ورثہ درج نہیں' },
    resolve: (c) => {
      const hs = heirsOf(c);
      if (!hs.length) return null;
      return hs
        .map((h) => `${relLabel(h.rel, 'en')}${h.count > 1 ? ` ×${h.count}` : ''}`)
        .join(', ');
    }
  },
  'heirs.names_ur': {
    label: { en: 'Heirs', ur: 'ورثہ' },
    reason: { en: 'no heirs recorded in case', ur: 'کیس میں کوئی ورثہ درج نہیں' },
    resolve: (c) => {
      const hs = heirsOf(c);
      if (!hs.length) return null;
      return hs
        .map((h) => `${relLabel(h.rel, 'ur')}${h.count > 1 ? ` ×${h.count}` : ''}`)
        .join('، ');
    }
  },
  'assets.list': {
    label: { en: 'Property details', ur: 'املاک کی تفصیل' },
    reason: { en: 'no assets recorded in case', ur: 'کیس میں کوئی اثاثہ درج نہیں' },
    resolve: (c) => {
      const as = knownAssets(c);
      if (!as.length) {
        const f = c.facts.assets;
        if (!f.length) return null;
        return f
          .map((a) => `${a.type}${a.location ? ` — ${a.location}` : ''}${a.value ? ` — Rs ${a.value.toLocaleString('en-US')}` : ''}`)
          .join('; ');
      }
      return as
        .map((a) => `${a.label}${a.valuePkr != null && !/Rs\s/.test(a.label) ? ` — Rs ${a.valuePkr.toLocaleString('en-US')}` : ''}`)
        .join('; ');
    }
  },
  'estate.total_known': {
    label: { en: 'Total known assets', ur: 'مجموعی معلوم اثاثے' },
    reason: { en: 'no valued assets in case', ur: 'کیس میں کوئی قدر والا اثاثہ نہیں' },
    resolve: (c) => {
      const vals = knownAssets(c).map((a) => a.valuePkr).filter((v): v is number => typeof v === 'number');
      const factVals = c.facts.assets.map((a) => a.value).filter((v): v is number => typeof v === 'number');
      const all = vals.length ? vals : factVals;
      if (!all.length) return null;
      const sum = all.reduce((a, b) => a + b, 0);
      return `Rs ${sum.toLocaleString('en-US')} (known assets only)`;
    }
  },
  'dispute': {
    label: { en: 'Matter in dispute', ur: 'تنازعہ' },
    reason: { en: 'no dispute recorded in case', ur: 'کیس میں کوئی تنازعہ درج نہیں' },
    resolve: (c) => c.facts.dispute ?? null
  },
  'court.forum': {
    label: { en: 'Court forum', ur: 'عدالت' },
    reason: { en: 'property location not in case facts', ur: 'ملک کی جگہ کیس کے حقائق میں نہیں' },
    resolve: (c) => {
      const loc = firstLocation(c);
      return loc ? `District Judge, ${loc}` : null;
    }
  }
};

// Tokens that are NEVER resolvable from case facts (privacy / not collected).

const PRIVACY: Bi = { en: 'masked for privacy — never stored', ur: 'رازداری کے لیے محفوظ — کبھی محفوظ نہیں' };
const NOT_IDENTIFIED: Bi = { en: 'case facts do not identify the aggrieved heir', ur: 'کیس کے حقائق میں مدعیہ کی نشاندہی نہیں' };
const NOT_IN_CASE: Bi = { en: 'not in case facts', ur: 'کیس کے حقائق میں نہیں' };
const ATTACH: Bi = { en: 'not listed in case documents — attach before filing', ur: 'کیس کے کاغزات میں نہیں — فائلنگ سے پہلے منسلک کریں' };

const EXTRA_TOKENS: Record<string, TokenDef> = {
  'complainant.name': { label: { en: 'Complainant name', ur: 'شاکیہ کا نام' }, reason: NOT_IDENTIFIED, resolve: () => null },
  'complainant.cnic': { label: { en: 'CNIC', ur: 'CNIC' }, reason: PRIVACY, resolve: () => null },
  'complainant.relation': { label: { en: 'Relation to marhum', ur: 'مرحوم سے رشتہ' }, reason: NOT_IDENTIFIED, resolve: () => null },
  'heir.cnic': { label: { en: 'CNIC', ur: 'CNIC' }, reason: PRIVACY, resolve: () => null },
  'deceased.cnic': { label: { en: 'Marhum CNIC', ur: 'مرحوم کا CNIC' }, reason: PRIVACY, resolve: () => null },
  'attestation.oath': {
    label: { en: 'Oath Commissioner stamp & signature', ur: 'قس کمیشنر کی مہر اور دستخط' },
    reason: { en: 'attestation happens in person — not a case fact', ur: 'تصدیق حضوری ہوتی ہے — کیس کا حقیقہ نہیں' },
    resolve: () => null
  },
  'doc.death_cert': {
    label: { en: 'Death certificate', ur: 'وفات کا سرٹیفکیٹ' },
    reason: ATTACH,
    resolve: (c) => {
      const held = (c.facts.documents_held ?? []).join(' ').toLowerCase();
      return /death|وفات/.test(held) ? 'Held ✓ (listed in case documents)' : null;
    }
  },
  'doc.frc': {
    label: { en: 'FRC (Family Registration Certificate)', ur: 'FRC (فیملی رجسٹریشن سرٹیفکیٹ)' },
    reason: ATTACH,
    resolve: (c) => {
      const held = (c.facts.documents_held ?? []).join(' ').toLowerCase();
      return /frc|family registration/.test(held) ? 'Held ✓ (listed in case documents)' : null;
    }
  },
  'doc.cnic_cancellation': {
    label: { en: 'Marhum CNIC cancellation certificate', ur: 'مرحوم کے CNIC منسوخی کا سرٹیفکیٹ' },
    reason: ATTACH,
    resolve: (c) => {
      const held = (c.facts.documents_held ?? []).join(' ').toLowerCase();
      return /cnic.*cancel|منسوخ/.test(held) ? 'Held ✓ (listed in case documents)' : null;
    }
  },
  'heirs.residences': {
    label: { en: "Heirs' residences", ur: 'ورثہ کے پتے' },
    reason: { en: 'residences not in case facts', ur: 'ورثہ کے پتے کیس کے حقائق میں نہیں' },
    resolve: () => null
  },
  'debts.other': {
    label: { en: 'Other debts of the estate', ur: 'ارادی کے دیگر قرض' },
    reason: { en: 'debts not recorded in case', ur: 'کیس میں قرض درج نہیں' },
    resolve: () => null
  },
  'impediment.s370': {
    label: { en: 'Confirmation of no s.370 impediment', ur: 's.370 کی رکاوٹ نہ ہونے کی تصدیق' },
    reason: { en: 'petitioner must confirm personally', ur: 'درخواست دینے والا ذاتی طور پر تصدیق کرے' },
    resolve: () => null
  },
  'revenue.office': {
    label: { en: 'Tehsil / AC revenue office', ur: 'تحصیل / AC رونقی دفتر' },
    reason: { en: 'per-district office not verified — confirm at your Tehsil', ur: 'ضلع وار دفتر تصدیق نہیں — اپنی تحصیل میں تصدیق کریں' },
    resolve: () => null
  },
  'property.cadastral': {
    label: { en: 'Khewat / Khatuni / Khasra numbers', ur: 'خیوٹ / کھتونی / کھسرہ نمبر' },
    reason: { en: 'cadastral numbers not in case facts', ur: 'خیوٹ/کھتونی/کھسرہ نمبر کیس کے حقائق میں نہیں' },
    resolve: () => null
  },
  'generated.date': {
    label: { en: 'Generated date', ur: 'تیار کی تاریخ' },
    resolve: (c) => (c.now ?? new Date()).toISOString().slice(0, 10)
  },
  'share.wife': shareToken('wife', { en: 'Wife share', ur: 'بیوی کا حصہ' }),
  'share.son': shareToken('son', { en: 'Son share', ur: 'بیٹے کا حصہ' }),
  'share.daughter': shareToken('daughter', { en: 'Daughter share', ur: 'بیٹی کا حصہ' }),
  'share.full_brother': shareToken('full_brother', { en: 'Brother share', ur: 'بھائی کا حصہ' }),
  'share.mother': shareToken('mother', { en: 'Mother share', ur: 'والدہ کا حصہ' }),
  'share.father': shareToken('father', { en: 'Father share', ur: 'والد کا حصہ' })
};
Object.assign(TOKENS, EXTRA_TOKENS);

function shareToken(heirId: string, label: Bi): TokenDef {
  return {
    label,
    reason: { en: 'compute shares in the workspace first (engine)', ur: 'پہلے ورک اسپیس میں حصے بنائیں (انجن)' },
    resolve: (c) => fracStr(engineShares(c)?.find((s) => s.heirId === heirId))
  };
}

// ---------------------------------------------------------------------------
// Substitution — walk text, resolve every {{token}}, collect fill-ins.
// ---------------------------------------------------------------------------

function substitute(text: string, lang: DraftLang, c: RenderCtx, fillIns: FillIn[]): string {
  return text.replace(/\{\{\s*([a-z0-9_.]+)\s*\}\}/gi, (_m, token: string) => {
    const def = TOKENS[token];
    if (!def) {
      // Unknown token in a template is a template bug — surface it as an
      // explicit instruction rather than leaking raw syntax or inventing data.
      const out = instr({ en: token, ur: token }, { en: 'unknown template field', ur: 'نامعلوم ٹیمپلیٹ فیلڈ' }, lang);
      fillIns.push({ token, instruction: out, lang });
      return out;
    }
    const val = def.resolve(c);
    if (val != null && val !== '') return val;
    const out = fillFor(token, lang);
    fillIns.push({ token, instruction: out, lang });
    return out;
  });
}

const bi = (b: Bi, lang: DraftLang) => b[lang];

// ---------------------------------------------------------------------------
// Schedules (engine-built tables).
// ---------------------------------------------------------------------------

function heirsSchedule(c: RenderCtx, lang: DraftLang, fillIns: FillIn[]): RenderedBlock {
  const head = lang === 'en' ? ['Heir', 'Count', 'Share (engine)', 'Status'] : ['ورثہ', 'تعداد', 'حصہ (انجن)', 'حالت'];
  if (!c.graph) {
    // No engine graph → explicit instruction, never a guessed fraction (R4).
    const out = fillFor('share.wife', lang).replace(/Wife share|بیوی کا حصہ/, lang === 'en' ? 'Heir shares' : 'ورثہ کے حصے');
    fillIns.push({ token: 'heirs.schedule', instruction: out, lang });
    return { kind: 'text', style: 'p', text: out };
  }
  const shares = engineShares(c);
  const hs = heirsOf(c);
  const rows = hs.map((h) => {
    const s = shares?.find((x) => x.heirId === h.id);
    const frac = fracStr(s);
    const status = s?.blocked
      ? lang === 'en'
        ? (s.notes?.length ? s.notes.join(', ') : `Excluded (${s.blockReason || 'hijab'})`)
        : (s.notes?.length ? s.notes.join('، ') : `مستثنی (${s.blockReason || 'حجاب'})`)
      : s?.asaba
        ? lang === 'en' ? 'Asaba (residue)' : 'عصب (بقیہ)'
        : lang === 'en' ? 'Fard' : 'فرض';
    return [relLabel(h.rel, lang), String(h.count), frac ?? '—', status];
  });
  if (!rows.length) {
    return { kind: 'table', head, rows: [[lang === 'en' ? '(no heirs recorded)' : '(کوئی ورثہ درج نہیں)', '', '', '']] };
  }
  return { kind: 'table', head, rows };
}

function propertySchedule(c: RenderCtx, lang: DraftLang): RenderedBlock {
  const as = knownAssets(c);
  const head = lang === 'en' ? ['#', 'Property', 'Location', 'Value (PKR)'] : ['نمبر', 'ملک', 'جائے وقوعہ', 'قدر (PKR)'];
  const rows = as.map((a, i) => [
    String(i + 1),
    a.label,
    a.note ?? '—',
    a.valuePkr != null ? a.valuePkr.toLocaleString('en-US') : '—'
  ]);
  if (!rows.length) {
    return { kind: 'table', head, rows: [[lang === 'en' ? '(no assets recorded)' : '(کوئی اثاثہ درج نہیں)', '', '', '']] };
  }
  return { kind: 'table', head, rows };
}

// ---------------------------------------------------------------------------
// Block resolution + pagination.
// ---------------------------------------------------------------------------

function resolveBlock(b: RawBlock, t: DraftTemplate, lang: DraftLang, c: RenderCtx, fillIns: FillIn[]): RenderedBlock | null {
  switch (b.type) {
    case 'h1':
    case 'h2':
    case 'h3':
      return { kind: 'text', style: b.type, text: substitute(b[lang], lang, c, fillIns) };
    case 'p':
      return { kind: 'text', style: 'p', text: substitute(b[lang], lang, c, fillIns) };
    case 'ol':
    case 'ul':
      return { kind: 'list', ordered: b.type === 'ol', items: b.items.map((it) => substitute(it[lang], lang, c, fillIns)) };
    case 'kv':
      return {
        kind: 'kv',
        rows: b.rows.map((r) => ({ k: bi(r.k, lang), v: substitute(r[lang === 'en' ? 'v_en' : 'v_ur'], lang, c, fillIns) }))
      };
    case 'heirs_schedule':
      return heirsSchedule(c, lang, fillIns);
    case 'property_schedule':
      return propertySchedule(c, lang);
    case 'meta': {
      // Template metadata rendered INTO the document (citations must live
      // inside the draft — brief §3: "cite source IDs + fetch dates inside
      // the template").
      if (b.which === 'statutes') {
        // One compact line: statute citations must sit inside the document
        // without pushing sheet 1 past the A4 boundary.
        const prefix = lang === 'en' ? 'Statutes: ' : 'مراجع قانون: ';
        return { kind: 'text', style: 'p', text: prefix + t.statute_refs.join(' · ') };
      }
      if (b.which === 'sources') {
        return {
          kind: 'list',
          ordered: false,
          items: t.sources.map((s) => `${s.id} — ${s.title} (fetched ${s.fetchedAt})`)
        };
      }
      if (b.which === 'warnings') {
        return { kind: 'list', ordered: false, items: t.warnings.map((w) => bi(w, lang)) };
      }
      if (b.which === 'attachments') {
        return { kind: 'list', ordered: true, items: t.attachments.map((a) => bi(a, lang)) };
      }
      if (b.which === 'fee') {
        return { kind: 'text', style: 'p', text: t.fee_note ? bi(t.fee_note, lang) : (lang === 'en' ? 'No fee noted.' : 'کوئی فیس درج نہیں۔') };
      }
      return { kind: 'text', style: 'p', text: bi(t.process_note, lang) };
    }
    case 'fill': {
      const out = fillFor(b.token, lang);
      fillIns.push({ token: b.token, instruction: out, lang });
      // Render fill as a labelled paragraph so it stands out in the document.
      return { kind: 'text', style: 'p', text: out };
    }
    case 'sig':
      return { kind: 'sig', lines: b.lines.map((l) => substitute(l[lang], lang, c, fillIns)) };
    case 'pagebreak':
      return { kind: 'pagebreak' };
  }
}

function plain(blocks: RenderedBlock[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.kind === 'pagebreak') { out.push('\n--- page ---\n'); continue; }
    if (b.kind === 'text') out.push(b.text);
    else if (b.kind === 'list') out.push(b.items.map((x, i) => (b.ordered ? `${i + 1}. ` : '• ') + x).join('\n'));
    else if (b.kind === 'kv') out.push(b.rows.map((r) => `${r.k}: ${r.v}`).join('\n'));
    else if (b.kind === 'table') out.push([b.head.join(' | '), ...b.rows.map((r) => r.join(' | '))].join('\n'));
    else if (b.kind === 'sig') out.push(b.lines.join('\n'));
  }
  return out.join('\n');
}

/** Render a template for a case — the single source of draft truth (R4). */
export function renderTemplate(tpl: DraftTemplate, ctx: RenderCtx, lang: DraftLang): RenderedDraft {
  const fillIns: FillIn[] = [];
  const blocks: RenderedBlock[] = [];
  for (const b of tpl.body_blocks) {
    const rb = resolveBlock(b, tpl, lang, ctx, fillIns);
    if (rb) blocks.push(rb);
  }

  const engineVersion = ctx.engineVersion ?? ENGINE_VERSION;
  const generatedDate = (ctx.now ?? new Date()).toISOString().slice(0, 10);
  const sourceIds = tpl.sources.map((s) => s.id).join(', ');

  const footerLine =
    lang === 'en'
      ? `Engine ${engineVersion} · Template ${tpl.id} v${tpl.version} · Sources: ${sourceIds} · Generated ${generatedDate} · Educational draft — verify before filing. Not legal advice.`
      : `انجن ${engineVersion} · ٹیمپلیٹ ${tpl.id} v${tpl.version} · ماخذ: ${sourceIds} · تیار ${generatedDate} · تعلیمی مسودہ — فائلنگ سے پہلے تصدیق کریں۔ قانونی مشورہ نہیں۔`;

  const plainText = [
    lang === 'en' ? tpl.title_en : tpl.title_ur,
    `Authority: ${tpl.authority}`,
    `Statutes: ${tpl.statute_refs.join(' · ')}`,
    '',
    plain(blocks),
    '',
    tpl.fee_note ? `Fee: ${bi(tpl.fee_note, lang)}` : '',
    `Process: ${bi(tpl.process_note, lang)}`,
    ...tpl.warnings.map((w) => `WARNING: ${bi(w, lang)}`),
    ...tpl.attachments.map((a) => `Attachment: ${bi(a, lang)}`),
    `Sources: ${tpl.sources.map((s) => `${s.id} (fetched ${s.fetchedAt})`).join('; ')}`,
    footerLine
  ].filter(Boolean).join('\n');

  return {
    templateId: tpl.id,
    templateVersion: tpl.version,
    engineVersion,
    generatedDate,
    lang,
    title: lang === 'en' ? tpl.title_en : tpl.title_ur,
    authority: tpl.authority,
    statuteRefs: tpl.statute_refs,
    blocks,
    fillIns,
    attachments: tpl.attachments.map((a) => bi(a, lang)),
    feeNote: tpl.fee_note ? bi(tpl.fee_note, lang) : null,
    processNote: bi(tpl.process_note, lang),
    warnings: tpl.warnings.map((w) => bi(w, lang)),
    sources: tpl.sources,
    footerLine,
    plainText
  };
}

/** Split rendered blocks at pagebreaks → exactly the pages to print (2 for all bundled templates). */
export function paginate(blocks: RenderedBlock[]): RenderedBlock[][] {
  const pages: RenderedBlock[][] = [[]];
  for (const b of blocks) {
    if (b.kind === 'pagebreak') pages.push([]);
    else pages[pages.length - 1].push(b);
  }
  return pages.filter((p) => p.length > 0);
}
