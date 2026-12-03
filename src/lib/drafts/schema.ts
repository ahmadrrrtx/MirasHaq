// Phase-4 draft template schema (plan-agent-workspace §drafts · brief §1).
// JSON-shaped, versioned, Firestore-storable + bundled fallback. Pure types and
// validation — no React, no network. Client, server AND tests import this.

export type Bi = { en: string; ur: string };

export type RawBlock =
  | { type: 'h1' | 'h2' | 'h3' | 'p'; en: string; ur: string }
  | { type: 'ol' | 'ul'; items: Bi[] }
  | { type: 'kv'; rows: { k: Bi; v_en: string; v_ur: string }[] }
  | { type: 'heirs_schedule' } // engine-built table (shares from computeShares ONLY)
  | { type: 'property_schedule' } // engine/graph-built asset table
  | { type: 'meta'; which: 'sources' | 'warnings' | 'attachments' | 'fee' | 'process' | 'statutes' } // expands template metadata into the document body
  | { type: 'fill'; token: string } // forced explicit fill-in instruction
  | { type: 'sig'; lines: Bi[] } // signature / attestation block
  | { type: 'pagebreak' }; // pagination control — keeps output a clean 2-page A4

export type TemplateSource = { id: string; title: string; fetchedAt: string };

export type DraftTemplate = {
  id: string;
  title_en: string;
  title_ur: string;
  authority: string;
  statute_refs: string[];
  required_slots: string[];
  body_blocks: RawBlock[];
  attachments: Bi[];
  fee_note: Bi | null;
  process_note: Bi;
  warnings: (Bi & { sourceId?: string })[];
  sources: TemplateSource[];
  version: string; // semver — printed in every draft footer
};

export type TemplateBundle = {
  _meta: { builtAt: string; disclaimer: string };
  templates: DraftTemplate[];
};

/** Runtime shape check for Firestore reads (read-time validation, R5). */
export function isDraftTemplate(v: unknown): v is DraftTemplate {
  if (!v || typeof v !== 'object') return false;
  const t = v as Record<string, unknown>;
  const bi = (x: unknown) => !!x && typeof x === 'object' && typeof (x as Bi).en === 'string' && typeof (x as Bi).ur === 'string';
  return (
    typeof t.id === 'string' &&
    typeof t.title_en === 'string' &&
    typeof t.title_ur === 'string' &&
    typeof t.authority === 'string' &&
    Array.isArray(t.statute_refs) && t.statute_refs.every((s) => typeof s === 'string') &&
    Array.isArray(t.required_slots) && t.required_slots.every((s) => typeof s === 'string') &&
    Array.isArray(t.body_blocks) &&
    Array.isArray(t.attachments) && t.attachments.every(bi) &&
    (t.fee_note === null || bi(t.fee_note)) &&
    !!t.process_note && bi(t.process_note) &&
    Array.isArray(t.warnings) &&
    Array.isArray(t.sources) && (t.sources as unknown[]).every(
      (s) => !!s && typeof s === 'object' && typeof (s as TemplateSource).id === 'string' && typeof (s as TemplateSource).fetchedAt === 'string'
    ) &&
    typeof t.version === 'string'
  );
}

export function isTemplateBundle(v: unknown): v is TemplateBundle {
  if (!v || typeof v !== 'object') return false;
  const b = v as Record<string, unknown>;
  return Array.isArray(b.templates) && b.templates.length > 0 && b.templates.every(isDraftTemplate);
}
