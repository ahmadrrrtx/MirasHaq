// Phase-3 slot-based intake (plan-agent-workspace §slot-intake):
// a case is a fixed set of fact slots; the agent asks ONLY for missing ones.
// Pure data + pure functions — no React, no network. Client AND test import this.

export type CaseAsset = { type: string; value?: number; location?: string };
export type CaseFacts = {
  deceased: { name?: string; death_date?: string; province?: string; sect?: string };
  heirs: { rel: string; count: number; alive: boolean }[];
  assets: CaseAsset[];
  dispute?: string | null;
  documents_held?: string[];
};

/** The 9 intake slots (schema: deceased{death_date,province,sect}, heirs[], assets[{type,value,location}], dispute?, documents_held[]). */
export const SLOT_IDS = [
  'death_date', 'province', 'sect',
  'heirs', 'asset_types', 'asset_values', 'asset_locations',
  'dispute', 'documents_held'
] as const;
export type SlotId = (typeof SLOT_IDS)[number];

export type SlotReport = {
  known: number;
  total: number;
  missing: SlotId[];
  missingLabels: SlotId[];
};

const ALL_ASSETS = (a: CaseAsset[]) => a.length > 0;
const ALL_VALUED = (a: CaseAsset[]) => a.length > 0 && a.every((x) => typeof x.value === 'number' && x.value > 0);
const ALL_LOCATED = (a: CaseAsset[]) => a.length > 0 && a.every((x) => !!x.location);

/** Which of the 9 slots are filled. missingLabels == missing (labels resolved by i18n at render). */
export function computeSlots(f: CaseFacts | null): SlotReport {
  const flags: Record<SlotId, boolean> = {
    death_date: !!f?.deceased.death_date,
    province: !!f?.deceased.province,
    sect: !!f?.deceased.sect,
    heirs: (f?.heirs.length ?? 0) > 0 && f!.heirs.some((h) => h.alive),
    asset_types: f ? ALL_ASSETS(f.assets) : false,
    asset_values: f ? ALL_VALUED(f.assets) : false,
    asset_locations: f ? ALL_LOCATED(f.assets) : false,
    dispute: !!f?.dispute,
    documents_held: (f?.documents_held?.length ?? 0) > 0
  };
  const missing = SLOT_IDS.filter((id) => !flags[id]);
  const known = SLOT_IDS.length - missing.length;
  return { known, total: SLOT_IDS.length, missing, missingLabels: missing };
}

export const EMPTY_FACTS: CaseFacts = {
  deceased: {},
  heirs: [],
  assets: [],
  dispute: null,
  documents_held: []
};
