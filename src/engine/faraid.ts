// faraid.ts — MirasHaq deterministic share engine
// Port base: vendored islamic-utils v0.3.0 (MIT, azkal182) — see src/engine/vendor/ + NOTICE.
// Adapter maps our HeirGraph contract → upstream InheritanceInput → ReportOutput.
// Skills: test-driven-development · faraid-engine-verification (every change).

import { computeInheritance } from './vendor/islamic-utils/src/inheritance/calculator';
import { HeirType } from './vendor/islamic-utils/src/inheritance/types';
import type { InheritanceInput } from './vendor/islamic-utils/src/inheritance/types';
import type { HeirGraph, HeirRel, ReportOutput, ShareResult } from './types';
import { EngineError } from './types';

export const ENGINE_VERSION = '0.1.0+islamic-utils-0.3.0';

/**
 * Pakistan practice policy (ADR-0002), NARROWED after vector analysis:
 * raddIncludesSpouse applies ONLY when the spouse is the SOLE heir — Bayt-ul-Mal
 * is inoperative in PK, so the residue must go to a sole widow/widower.
 * With other sharers present, classical + PK practice excludes the spouse from
 * radd (spouse keeps fard only) — upstream DEFAULT governs those graphs.
 */
const PK_SOLE_SPOUSE_POLICY = { raddIncludesSpouse: true } as const;

/** Our simplified rel → upstream HeirType (Phase 2 expands: nephews, paternal uncles, split grandmothers). */
const REL_TO_TYPE: Record<HeirRel, HeirType> = {
  wife: HeirType.WIFE,
  husband: HeirType.HUSBAND,
  son: HeirType.SON,
  daughter: HeirType.DAUGHTER,
  father: HeirType.FATHER,
  mother: HeirType.MOTHER,
  grandfather: HeirType.GRANDFATHER_PATERNAL,
  grandmother: HeirType.GRANDMOTHER_MATERNAL, // Phase 2: split maternal/paternal
  full_brother: HeirType.BROTHER_FULL,
  full_sister: HeirType.SISTER_FULL,
  paternal_brother: HeirType.BROTHER_PATERNAL,
  paternal_sister: HeirType.SISTER_PATERNAL,
  maternal_brother: HeirType.BROTHER_UTERINE,
  maternal_sister: HeirType.SISTER_UTERINE,
  uncle: HeirType.UNCLE_FULL, // chacha/taya = father's full brother (asaba line)
  cousin: HeirType.COUSIN_FULL
};

const TYPE_TO_REL = new Map(Object.entries(REL_TO_TYPE).map(([r, t]) => [t, r as HeirRel]));

const MALE = new Set<HeirRel>([
  'husband', 'son', 'father', 'grandfather', 'full_brother', 'paternal_brother',
  'maternal_brother', 'uncle', 'cousin'
]);

export function computeShares(graph: HeirGraph): ReportOutput {
  validate(graph);

  const total = graph.assets.reduce((s, a) => s + (a.valuePkr ?? 0), 0);
  const debts = graph.estate.debtsPkr ?? 0;
  const wasiyyah = graph.estate.wasiyyahPkr ?? 0;
  const gross = Math.max(total, debts + wasiyyah + 1); // nominal floor keeps fractions exact

  const alive = graph.heirs.filter((h) => h.alive && h.count > 0);
  const soleSpouse =
    alive.length === 1 && (alive[0].rel === 'wife' || alive[0].rel === 'husband');

  const input: InheritanceInput = {
    estate: { grossValue: gross, debts, wasiyyah },
    heirs: alive.map((h) => ({ type: REL_TO_TYPE[h.rel], count: h.count })),
    deceased: { gender: graph.marhum.gender === 'M' ? 'male' : 'female' },
    policy: soleSpouse ? PK_SOLE_SPOUSE_POLICY : undefined
  };

  const res = computeInheritance(input);
  if (!res.success) {
    throw new EngineError(res.error?.message ?? 'upstream calculation failed', 'UPSTREAM_ERROR');
  }
  const result = res.data;

  const heirByRel = new Map(graph.heirs.map((h) => [h.rel, h]));
  const shares: ShareResult[] = result.shares.map((s) => {
    const rel = TYPE_TO_REL.get(s.heirType);
    const heir = rel ? heirByRel.get(rel) : undefined;
    if (s.isBlocked) {
      const byFather = s.blockedBy?.includes(HeirType.FATHER) ?? false;
      return {
        heirId: heir?.id ?? s.heirType,
        fraction: null,
        blocked: true,
        blockReason: byFather ? 'father_present' : 'other',
        notes: s.notes
      };
    }
    return {
      heirId: heir?.id ?? s.heirType,
      fraction: { n: s.finalShare.numerator, d: s.finalShare.denominator },
      asaba: s.category === 'asabah' || s.category === 'furudh_and_asabah',
      notes: s.notes
    };
  });

  const aul = result.summary.aulApplied;
  const radd = result.summary.raddApplied;
  const special = result.summary.specialCase;

  return {
    shares,
    estateNetPkr: result.netEstate,
    flags: {
      haqooq: [], // Phase 2: rights.ts flags (minors/dowry/SC-delay cards)
      aulRadd: aul ? `aul${special ? ` (${special})` : ''}` : radd ? `radd${special ? ` (${special})` : ''}` : undefined,
      disputes: []
    },
    engineVersion: ENGINE_VERSION,
    disclaimerId: 'mirashaq-disclaimer-v1'
  };
}

function validate(g: HeirGraph): void {
  const wife = g.heirs.find((h) => h.rel === 'wife');
  const husband = g.heirs.find((h) => h.rel === 'husband');
  if (wife && husband) throw new EngineError('wife and husband are mutually exclusive', 'GRAPH_INVALID');
  const seen = new Set<string>();
  for (const h of g.heirs) {
    if (h.count < 0 || h.count > 99) throw new EngineError(`count out of range: ${h.rel}`, 'GRAPH_INVALID');
    if (seen.has(h.rel)) throw new EngineError(`duplicate heir rel: ${h.rel}`, 'GRAPH_INVALID');
    seen.add(h.rel);
  }
  if (g.heirs.length === 0) throw new EngineError('no heirs provided', 'GRAPH_INVALID');
}

export function heirGender(rel: HeirRel): 'M' | 'F' {
  return MALE.has(rel) ? 'M' : 'F';
}
