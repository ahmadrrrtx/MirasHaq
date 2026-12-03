// Phase-5 share explanations (brief §4): every heir's "why" as a CODE +
// citation that the UI renders trilingually (i18n), never a fabricated fiqh
// opinion — codes map to classical rules with their sources. R4: explanations
// describe the engine's output, they never change it.

import type { HeirGraph, ReportOutput, ShareResult } from './types';

export type ExplainCode =
  // awarded — fard rules
  | 'wife_child' | 'wife_no_child'
  | 'husband_child' | 'husband_no_child'
  | 'mother_children' | 'mother_siblings' | 'mother_third' | 'mother_gharrawain'
  | 'father_with_son' | 'father_with_daughters' | 'father_residue'
  | 'son_asaba' | 'daughter_one' | 'daughter_two_more' | 'daughter_with_son'
  | 'full_sister_fard' | 'full_sister_asaba'
  | 'maternal_sibling' | 'grandmother_fard' | 'grandfather_fard'
  | 'asaba_residue' | 'asaba_empty' | 'radd_return' | 'awl_reduction'
  | 'mflo_representation'
  // blocked — hajb
  | 'hajb_descendants' | 'hajb_father' | 'hajb_grandfather' | 'hajb_mother'
  | 'hajb_full_brother' | 'hajb_spouse_none' | 'hajb_mflo_off' | 'hajb_other';

export type ShareExplanation = {
  heirId: string;
  code: ExplainCode;
  /** Citation string the UI shows verbatim (already language-neutral). */
  citation: string;
  /** True when this explanation is a total exclusion (hajb). */
  blocked: boolean;
};

const CITE = {
  q411: 'Quran 4:11',
  q412: 'Quran 4:12',
  q4176: 'Quran 4:176',
  bukhari: 'Sahih al-Bukhari',
  mughni: 'Ibn Qudama, al-Mughni',
  umar: "Umar's ruling (Muwatta, Fara'id)",
  zayd: 'Zayd ibn Thabit (ijma of the Companions)',
  mflo: 'Muslim Family Laws Ordinance 1961, s.4'
} as const;

function hasLivingChild(g: HeirGraph): boolean {
  return g.heirs.some(
    (h) => h.alive && h.count > 0 && (h.rel === 'son' || h.rel === 'daughter')
  );
}

/**
 * A child/grandchild only counts for spouse/parent share-reduction when they
 * actually INHERIT: grandchild lines require MFLO s.4 (representation) and a
 * share in the report — mere graph presence is not enough (R4: describe, don't
 * invent).
 */
function inheritingDescendant(graph: HeirGraph, report: ReportOutput): boolean {
  if (hasLivingChild(graph)) return true;
  const mflo = graph.mfloS4 ?? true;
  if (!mflo) return false;
  return report.shares.some(
    (s) =>
      (s.heirId === 'grandson' || s.heirId === 'granddaughter' ||
        graph.heirs.some((h) => h.id === s.heirId && (h.rel === 'grandson' || h.rel === 'granddaughter'))) &&
      !s.blocked &&
      s.fraction !== null
  );
}

function hasSon(g: HeirGraph): boolean {
  return g.heirs.some((h) => h.alive && h.count > 0 && h.rel === 'son');
}

function hasLivingDescendantOrGrandchild(g: HeirGraph, report?: ReportOutput): boolean {
  if (hasLivingChild(g)) return true;
  if (!report) {
    // graph-only fallback: grandchildren count only under MFLO s.4 (default on)
    const mflo = g.mfloS4 ?? true;
    return mflo && g.heirs.some((h) => h.alive && h.count > 0 && (h.rel === 'grandson' || h.rel === 'granddaughter'));
  }
  return inheritingDescendant(g, report);
}

function siblingCount(g: HeirGraph): number {
  const SIB = [
    'full_brother', 'full_sister', 'paternal_brother', 'paternal_sister',
    'maternal_brother', 'maternal_sister'
  ];
  return g.heirs
    .filter((h) => h.alive && h.count > 0 && SIB.includes(h.rel))
    .reduce((s, h) => s + h.count, 0);
}

function inheritingGrandchild(graph: HeirGraph, report: ReportOutput): boolean {
  const mflo = graph.mfloS4 ?? true;
  if (!mflo) return false;
  return report.shares.some(
    (s) => !s.blocked && s.fraction !== null &&
      graph.heirs.some((h) => h.id === s.heirId && (h.rel === 'grandson' || h.rel === 'granddaughter'))
  );
}

function spousePresent(g: HeirGraph): boolean {
  return g.heirs.some((h) => h.alive && h.count > 0 && (h.rel === 'wife' || h.rel === 'husband'));
}

function bothParentsPresent(g: HeirGraph): boolean {
  return (
    g.heirs.some((h) => h.alive && h.count > 0 && h.rel === 'father') &&
    g.heirs.some((h) => h.alive && h.count > 0 && h.rel === 'mother')
  );
}

/** Why this heir receives what the engine gave them (or why they are blocked). */
export function explainShare(graph: HeirGraph, share: ShareResult, report: ReportOutput): ShareExplanation {
  const rel = graph.heirs.find((h) => h.id === share.heirId)?.rel ?? share.heirId;
  const blocked = share.blocked === true;
  const mflo = graph.mfloS4 ?? true;

  if (blocked) {
    if (share.blockReason === 'excluded_no_mflo' || (!mflo && (rel === 'grandson' || rel === 'granddaughter'))) {
      return { heirId: share.heirId, code: 'hajb_mflo_off', citation: CITE.mflo, blocked: true };
    }
    if (share.blockReason === 'father_present') {
      return { heirId: share.heirId, code: 'hajb_father', citation: CITE.mughni, blocked: true };
    }
    if (rel === 'full_brother' || rel === 'full_sister' || rel === 'paternal_brother' || rel === 'paternal_sister') {
      if (hasLivingDescendantOrGrandchild(graph, report)) {
        return { heirId: share.heirId, code: 'hajb_descendants', citation: CITE.mughni, blocked: true };
      }
      if (graph.heirs.some((h) => h.alive && h.count > 0 && h.rel === 'father')) {
        return { heirId: share.heirId, code: 'hajb_father', citation: CITE.mughni, blocked: true };
      }
      if (graph.heirs.some((h) => h.alive && h.count > 0 && h.rel === 'grandfather')) {
        // Hanafi default: grandfather standing in the father's place excludes siblings.
        return { heirId: share.heirId, code: 'hajb_grandfather', citation: CITE.mughni, blocked: true };
      }
      if (rel.startsWith('paternal') && graph.heirs.some((h) => h.alive && h.count > 0 && h.rel === 'full_brother')) {
        return { heirId: share.heirId, code: 'hajb_full_brother', citation: CITE.mughni, blocked: true };
      }
      return { heirId: share.heirId, code: 'hajb_other', citation: CITE.mughni, blocked: true };
    }
    if (rel === 'maternal_brother' || rel === 'maternal_sister') {
      return { heirId: share.heirId, code: 'hajb_descendants', citation: CITE.q412, blocked: true };
    }
    if (rel === 'grandfather') {
      return { heirId: share.heirId, code: 'hajb_father', citation: CITE.mughni, blocked: true };
    }
    if (rel === 'grandmother') {
      return { heirId: share.heirId, code: 'hajb_mother', citation: CITE.mughni, blocked: true };
    }
    if (rel === 'wife' || rel === 'husband') {
      return { heirId: share.heirId, code: 'hajb_spouse_none', citation: CITE.q412, blocked: true };
    }
    return { heirId: share.heirId, code: 'hajb_other', citation: CITE.mughni, blocked: true };
  }

  // ── awarded ──
  const radd = report.flags.aulRadd?.startsWith('radd') === true;

  // Under radd every non-spouse fixed heir is scaled up by the returned
  // residue — their printed number is no longer the raw fard, so say that.
  if (radd && rel !== 'wife' && rel !== 'husband') {
    return { heirId: share.heirId, code: 'radd_return', citation: CITE.mughni, blocked: false };
  }

  if (rel === 'wife' || rel === 'husband') {
    const child = inheritingDescendant(graph, report);
    const fard = rel === 'wife' ? (child ? 1 / 8 : 1 / 4) : child ? 1 / 4 : 1 / 2;
    const actual = share.fraction ? share.fraction.n / share.fraction.d : fard;
    // Under radd the printed number is no longer the raw fard (e.g. sole wife
    // takes the whole estate) — never claim a fard she does not hold.
    if (radd && Math.abs(actual - fard) > 1e-9) {
      return { heirId: share.heirId, code: 'radd_return', citation: CITE.mughni, blocked: false };
    }
    if (rel === 'wife') {
      return child
        ? { heirId: share.heirId, code: 'wife_child', citation: CITE.q412, blocked: false }
        : { heirId: share.heirId, code: 'wife_no_child', citation: CITE.q412, blocked: false };
    }
    return child
      ? { heirId: share.heirId, code: 'husband_child', citation: CITE.q412, blocked: false }
      : { heirId: share.heirId, code: 'husband_no_child', citation: CITE.q412, blocked: false };
  }
  if (rel === 'mother') {
    if (hasLivingChild(graph) || inheritingGrandchild(graph, report)) {
      return { heirId: share.heirId, code: 'mother_children', citation: CITE.q411, blocked: false };
    }
    if (siblingCount(graph) >= 2) {
      return { heirId: share.heirId, code: 'mother_siblings', citation: CITE.q411, blocked: false };
    }
    if (spousePresent(graph) && bothParentsPresent(graph)) {
      return { heirId: share.heirId, code: 'mother_gharrawain', citation: CITE.umar, blocked: false };
    }
    // Radd tops the fixed share up beyond1/6 — label it, don't claim a fard she no longer has.
    if (radd && share.fraction && share.fraction.n / share.fraction.d > 1 / 6 + 1e-9) {
      return { heirId: share.heirId, code: 'radd_return', citation: CITE.mughni, blocked: false };
    }
    return { heirId: share.heirId, code: 'mother_third', citation: CITE.q411, blocked: false };
  }
  if (rel === 'father') {
    if (hasSon(graph)) return { heirId: share.heirId, code: 'father_with_son', citation: CITE.q411, blocked: false };
    if (hasLivingChild(graph)) return { heirId: share.heirId, code: 'father_with_daughters', citation: CITE.q411, blocked: false };
    return { heirId: share.heirId, code: 'father_residue', citation: CITE.q411, blocked: false };
  }
  if (rel === 'son') return { heirId: share.heirId, code: 'son_asaba', citation: CITE.q411, blocked: false };
  if (rel === 'daughter') {
    const count = graph.heirs.find((h) => h.rel === 'daughter')?.count ?? 1;
    if (hasSon(graph)) return { heirId: share.heirId, code: 'daughter_with_son', citation: CITE.q411, blocked: false };
    return count >= 2
      ? { heirId: share.heirId, code: 'daughter_two_more', citation: CITE.q411, blocked: false }
      : { heirId: share.heirId, code: 'daughter_one', citation: CITE.q411, blocked: false };
  }
  if (rel === 'grandson' || rel === 'granddaughter') {
    if (share.notes?.some((n) => n.includes('MFLO'))) {
      return { heirId: share.heirId, code: 'mflo_representation', citation: CITE.mflo, blocked: false };
    }
    return share.asaba
      ? { heirId: share.heirId, code: 'asaba_residue', citation: CITE.bukhari, blocked: false }
      : { heirId: share.heirId, code: 'mflo_representation', citation: CITE.mflo, blocked: false };
  }
  if (rel === 'full_sister' || rel === 'full_sister'.concat()) {
    // fallthrough below
  }
  if (rel === 'full_sister' || rel === 'paternal_sister') {
    return share.asaba
      ? { heirId: share.heirId, code: 'full_sister_asaba', citation: CITE.q4176, blocked: false }
      : { heirId: share.heirId, code: 'full_sister_fard', citation: CITE.q4176, blocked: false };
  }
  if (rel === 'maternal_brother' || rel === 'maternal_sister') {
    return { heirId: share.heirId, code: 'maternal_sibling', citation: CITE.q412, blocked: false };
  }
  if (rel === 'grandmother') return { heirId: share.heirId, code: 'grandmother_fard', citation: CITE.q411, blocked: false };
  if (rel === 'grandfather') return { heirId: share.heirId, code: 'grandfather_fard', citation: CITE.q411, blocked: false };

  // Asaba who received nothing (residue already consumed, e.g. Hanafi Mushtarakah).
  if (share.asaba && share.fraction && share.fraction.n === 0) {
    return { heirId: share.heirId, code: 'asaba_empty', citation: CITE.bukhari, blocked: false };
  }
  // Radd takes precedence over plain residue when the flag says so.
  if (report.flags.aulRadd?.startsWith('radd') && share.asaba) {
    return { heirId: share.heirId, code: 'radd_return', citation: CITE.mughni, blocked: false };
  }
  if (report.flags.aulRadd?.startsWith('aul')) {
    return { heirId: share.heirId, code: 'awl_reduction', citation: CITE.zayd, blocked: false };
  }
  return { heirId: share.heirId, code: 'asaba_residue', citation: CITE.bukhari, blocked: false };
}

/** All explanations aligned with report.shares (order preserved). */
export function explainShares(graph: HeirGraph, report: ReportOutput): ShareExplanation[] {
  return report.shares.map((s) => explainShare(graph, s, report));
}
