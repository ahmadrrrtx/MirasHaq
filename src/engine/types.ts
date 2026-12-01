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
  | 'uncle' | 'cousin';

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
  estate: { debtsPkr?: number; wasiyyahPkr?: number };
  jurisdiction: 'ICT' | 'PUNJAB' | 'SINDH' | 'KPK';
}

export interface Fraction { n: number; d: number }

export interface ShareResult {
  heirId: string;
  fraction: Fraction | null;   // null → asaba/residue computed, or blocked
  blocked?: boolean;
  blockReason?: 'father_present' | 'no_wasiyyah_right' | 'other';
  asaba?: boolean;             // inherits residue after fard
  notes?: string[];            // e.g. radd, aul, umariyyatain
}

export interface ReportOutput {
  shares: ShareResult[];
  estateNetPkr?: number;
  flags: { haqooq: string[]; aulRadd?: string; disputes: string[] };
  engineVersion: string;
  disclaimerId: string;
}

export class EngineError extends Error {
  constructor(message: string, public readonly code: string) { super(message); }
}
