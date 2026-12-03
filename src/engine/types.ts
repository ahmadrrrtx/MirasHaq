// MirasHaq — deterministic faraid domain types (design-spec §10, docs/TRD §3)
// Engine rule: ALL share math happens in these pure functions. LLM = parse/explain only.

export type Gender = 'M' | 'F';

export type HeirRel =
  | 'wife' | 'husband'
  | 'son' | 'daughter'
  | 'father' | 'mother'
  | 'grandfather' | 'grandmother'
  | 'full_brother' | 'full_sister'
  | 'paternal_brother' | 'paternal_sister'
  | 'maternal_brother' | 'maternal_sister'
  | 'uncle' | 'cousin'
  // Children of a predeceased child — inherit under MFLO 1961 s.4 (representation).
  | 'grandson' | 'granddaughter';

export interface Heir {
  id: string;
  rel: HeirRel;
  gender: Gender;
  count: number;      // 0..99 — children/uterine siblings can be many
  alive: boolean;
}

export interface Asset {
  id: string;
  type: 'bank' | 'land' | 'society' | 'vehicle' | 'business' | 'pension' | 'gold' | 'other';
  label: string;
  valuePkr?: number;
  note?: string;
}

export interface HeirGraph {
  marhum: { gender: Gender };
  heirs: Heir[];
  assets: Asset[];
  estate: {
    debtsPkr?: number;
    wasiyyahPkr?: number;
    funeralPkr?: number;        // pre-faraid waterfall step 1
    wasiyyahToHeir?: boolean;   // beneficiary is a forced heir (needs consent)
    wasiyyahConsent?: boolean;  // all heirs consent to an heir-beneficiary bequest
  };
  jurisdiction: 'ICT' | 'PUNJAB' | 'SINDH' | 'KPK';
  /**
   * MFLO 1961 s.4 — orphaned grandchildren represent their predeceased parent.
   * Defaults to TRUE: the Ordinance is the law of Pakistan. Turning it off
   * computes the classical (no-representation) result and labels it as such.
   */
  mfloS4?: boolean;
}

export interface Fraction { n: number; d: number }

export interface ShareResult {
  heirId: string;
  fraction: Fraction | null;   // null → asaba/residue computed, or blocked
  blocked?: boolean;
  blockReason?: 'father_present' | 'no_wasiyyah_right' | 'excluded_no_mflo' | 'other';
  asaba?: boolean;             // inherits residue after fard
  notes?: string[];            // e.g. radd, aul, umariyyatain
}

export interface HeirEntry {
  heirId: string;
  type: HeirRel;
  count: number;
  blocked: boolean;
  blockReason?: string;
  /** Collective family share (fraction of the distributable estate). */
  finalShare: { n: number; d: number } | null;
  /** Share of the line before intra-line splitting (grandchildren pools). */
  poolShare: { n: number; d: number } | null;
  perPersonPkr: number;
  familyTotalPkr: number;
  mfloNote?: string;
}

export interface ReportOutput {
  shares: ShareResult[];
  estateNetPkr?: number;
  flags: { haqooq: string[]; aulRadd?: string; disputes: string[] };
  engineVersion: string;
  disclaimerId: string;
  /** Pre-faraid waterfall (funeral → debts → wasiyyat cap → net), computed from graph.estate. */
  waterfall?: import('./waterfall').WaterfallResult;

  /**
   * Per-heir render entries: count, collective family share, pool share,
   * PKR amounts and the MFLO representation note. `finalShare` is the
   * family's collective slice; `poolShare` is what the line takes before
   * splitting (grandchildren carry a pool).
   */
  heirEntries: HeirEntry[];
}

export class EngineError extends Error {
  constructor(message: string, public readonly code: string) { super(message); }
}
