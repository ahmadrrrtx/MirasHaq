// faraid.ts — MirasHaq deterministic share engine
// Port base: vendored islamic-utils v0.3.0 (MIT, azkal182) — see src/engine/vendor/ + NOTICE.
// Adapter maps our HeirGraph contract → upstream InheritanceInput → ReportOutput.
// Skills: test-driven-development · faraid-engine-verification (every change).
//
// Phase 5 additions:
//  - Hanafi (Sunni) PK default policy: grandfather LIKE_FATHER, Mushtarakah
//    STANDARD (full brothers take nothing) — matches the honesty label.
//  - MFLO 1961 s.4 representation: orphaned grandchildren inherit the share
//    their predeceased parent would have (two-pass: synthetic child upstream,
//    then a second pass splits that share among the grandchildren).
//  - Pre-faraid waterfall (funeral → debts → wasiyyat cap → net) attached to
//    the report; fractions remain amount-independent (R4).

import { computeInheritance } from './vendor/islamic-utils/src/inheritance/calculator';
import { HeirType } from './vendor/islamic-utils/src/inheritance/types';
import type { InheritanceInput, InheritancePolicy } from './vendor/islamic-utils/src/inheritance/types';
import type { HeirEntry, HeirGraph, HeirRel, ReportOutput, ShareResult, Heir } from './types';
import { EngineError } from './types';
import { computeWaterfall, type WaterfallResult } from './waterfall';

export const ENGINE_VERSION = '0.1.0+islamic-utils-0.3.0';

/**
 * Pakistan practice policy (ADR-0002), NARROWED after vector analysis:
 * raddIncludesSpouse applies ONLY when the spouse is the SOLE heir — Bayt-ul-Mal
 * is inoperative in PK, so the residue must go to a sole widow/widower.
 * With other sharers present, classical + PK practice excludes the spouse from
 * radd (spouse keeps fard only) — upstream DEFAULT governs those graphs.
 *
 * Phase 5 (Hanafi default, honesty label §8):
 *  - grandfatherMode LIKE_FATHER — Abu Hanifa: grandfather excludes siblings
 *    (drives the classical Akdariyya result).
 *  - mushtarakahPolicy STANDARD — Hanafi: full brothers take nothing in the
 *    Mushtarakah case (upstream default UMAR shares with uterine siblings =
 *    Maliki/Shafi'i).
 */
const PK_POLICY = {
  raddIncludesSpouse: true,
  grandfatherMode: 'LIKE_FATHER',
  mushtarakahPolicy: 'STANDARD'
} as const satisfies Partial<InheritancePolicy>;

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
  cousin: HeirType.COUSIN_FULL,
  grandson: HeirType.GRANDSON_SON,
  granddaughter: HeirType.GRANDDAUGHTER_SON
};

const TYPE_TO_REL = new Map(Object.entries(REL_TO_TYPE).map(([r, t]) => [t, r as HeirRel]));

const MALE = new Set<HeirRel>([
  'husband', 'son', 'father', 'grandfather', 'full_brother', 'paternal_brother',
  'maternal_brother', 'uncle', 'cousin', 'grandson'
]);

const GRANDCHILDREN = new Set<HeirRel>(['grandson', 'granddaughter']);

/** Synthetic heir id standing in for the predeceased child under MFLO s.4. */
const REPRESENTED_CHILD_ID = '__represented_child';

export function computeShares(graph: HeirGraph): ReportOutput {
  validate(graph);

  const total = graph.assets.reduce((s, a) => s + (a.valuePkr ?? 0), 0);
  const funeral = graph.estate.funeralPkr ?? 0;
  const debts = graph.estate.debtsPkr ?? 0;
  const wasiyyahRequested = graph.estate.wasiyyahPkr ?? 0;

  // Pre-faraid waterfall — single source of truth for amounts (cap + consent).
  const waterfall: WaterfallResult = computeWaterfall({
    estatePkr: total,
    funeralPkr: funeral,
    debtsPkr: debts,
    wasiyyahPkr: wasiyyahRequested,
    wasiyyahToHeir: graph.estate.wasiyyahToHeir,
    wasiyyahConsent: graph.estate.wasiyyahConsent
  });

  // Nominal floor keeps fractions exact regardless of the amounts involved.
  const gross = Math.max(total, funeral + debts + waterfall.wasiyyah.appliedPkr + 1);

  const alive = graph.heirs.filter((h) => h.alive && h.count > 0);
  const grandchildren = alive.filter((h) => GRANDCHILDREN.has(h.rel));
  const mflo = graph.mfloS4 ?? true; // default: law of Pakistan (MFLO 1961 s.4)
  const directHeirs = alive.filter((h) => !GRANDCHILDREN.has(h.rel));

  // MFLO s.4 on → one synthetic predeceased child carries the represented line;
  // off → grandchildren simply do not inherit (classical result, labelled).
  const vendorHeirs: Heir[] = [...directHeirs];
  if (grandchildren.length > 0 && mflo) {
    vendorHeirs.push({
      id: REPRESENTED_CHILD_ID,
      rel: 'son',
      gender: 'M',
      count: 1,
      alive: true
    });
  }

  const soleSpouse =
    vendorHeirs.length === 1 &&
    (vendorHeirs[0].rel === 'wife' || vendorHeirs[0].rel === 'husband');

  const input: InheritanceInput = {
    estate: {
      grossValue: gross,
      funeralCosts: funeral,
      debts,
      wasiyyah: waterfall.wasiyyah.appliedPkr
    },
    heirs: vendorHeirs.map((h) => ({ type: REL_TO_TYPE[h.rel], count: h.count })),
    deceased: { gender: graph.marhum.gender === 'M' ? 'male' : 'female' },
    policy: soleSpouse
      ? { ...PK_POLICY, raddIncludesSpouse: true }
      : { ...PK_POLICY, raddIncludesSpouse: false }
  };

  const res = computeInheritance(input);
  if (!res.success) {
    throw new EngineError(res.error?.message ?? 'upstream calculation failed', 'UPSTREAM_ERROR');
  }
  const result = res.data;

  const heirByRel = new Map(graph.heirs.map((h) => [h.rel, h]));
  const idByType = new Map(vendorHeirs.map((h) => [REL_TO_TYPE[h.rel], h.id]));

  const shares: ShareResult[] = result.shares.map((s) => {
    const rel = TYPE_TO_REL.get(s.heirType);
    const heirId = idByType.get(s.heirType) ?? (rel ? heirByRel.get(rel)?.id : undefined) ?? s.heirType;
    if (s.isBlocked) {
      const byFather = s.blockedBy?.includes(HeirType.FATHER) ?? false;
      return {
        heirId,
        fraction: null,
        blocked: true,
        blockReason: byFather ? 'father_present' : 'other',
        notes: s.notes
      };
    }
    return {
      heirId,
      fraction: { n: s.finalShare.numerator, d: s.finalShare.denominator },
      asaba: s.category === 'asabah' || s.category === 'furudh_and_asabah',
      notes: s.notes
    };
  });

  // ── MFLO s.4 second pass: split the represented child's share among the
  // grandchildren exactly as their parent's heirs would divide it.
  const representedIdx = shares.findIndex((s) => s.heirId === REPRESENTED_CHILD_ID);
  if (representedIdx >= 0) {
    const rep = shares[representedIdx];
    const pot = rep.fraction;
    shares.splice(representedIdx, 1); // synthetic child never reaches the report
    if (pot && pot.n > 0) {
      const subInput: InheritanceInput = {
        estate: { grossValue: (pot.n / pot.d) * 1_000_000 },
        heirs: grandchildren.map((h) => ({ type: REL_TO_TYPE[h.rel], count: h.count })),
        deceased: { gender: 'male' },
        policy: { raddIncludesSpouse: false }
      };
      const sub = computeInheritance(subInput);
      if (sub.success) {
        for (const ss of sub.data.shares) {
          const rel = TYPE_TO_REL.get(ss.heirType);
          const gc = rel ? grandchildren.find((g) => g.rel === rel) : undefined;
          if (!gc || ss.isBlocked || !ss.finalShare) continue;
          // fraction of estate = pot fraction × share of pot
          const n = pot.n * ss.finalShare.numerator;
          const d = pot.d * ss.finalShare.denominator;
          const g = gcd(n, d);
          shares.push({
            heirId: gc.id,
            fraction: { n: n / g, d: d / g },
            asaba: ss.category === 'asabah' || ss.category === 'furudh_and_asabah',
            notes: [...(ss.notes ?? []), 'MFLO 1961 s.4 — represents their predeceased parent']
          });
        }
      }
    }
  } else if (grandchildren.length > 0 && !mflo) {
    // Classical (no representation): children of a predeceased child do not
    // inherit from their grandparent. Flagged, never silently dropped.
    for (const gc of grandchildren) {
      shares.push({
        heirId: gc.id,
        fraction: null,
        blocked: true,
        blockReason: 'excluded_no_mflo',
        notes: [
          'Children of a predeceased child do not inherit without representation (MFLO 1961 s.4 not applied)'
        ]
      });
    }
  }

  const aul = result.summary.aulApplied;
  const radd = result.summary.raddApplied;
  const special = result.summary.specialCase;

  // One entry per graph-heir with a real share (xf rows excluded).
  const byId = new Map(shares.map((sh) => [sh.heirId, sh]));
  const heirEntries = graph.heirs
    .map((ih): HeirEntry => {
      const sh = byId.get(ih.id);
      const n = ih.count;
      const f = sh?.fraction ?? null;
      // collective type share when a type has several members
      let collective: { n: number; d: number } | null = null;
      if (f) {
        if (f.n === 0 || n <= 1) collective = { ...f };
        else {
          const gg = gcd(f.n, f.d * n);
          collective = { n: f.n / gg, d: (f.d * n) / gg };
        }
      }
      return {
        heirId: ih.id,
        type: ih.rel,
        count: n,
        blocked: sh?.blocked ?? false,
        blockReason: sh?.blockReason,
        finalShare: collective,
        // the share the line takes before splitting (grandchildren carry pools)
        poolShare: f ? { ...f } : null,
        perPersonPkr: sh && f ? Math.round(((f.n / f.d) * waterfall.netDistributablePkr) / Math.max(n, 1)) : 0,
        familyTotalPkr: sh && f ? Math.round((f.n / f.d) * waterfall.netDistributablePkr) : 0,
        mfloNote:
          (ih.rel === 'grandson' || ih.rel === 'granddaughter') && (ih.alive && ih.count > 0) && (graph.mfloS4 ?? true)
            ? 'MFLO 1961 s.4 — represents their predeceased parent'
            : undefined
      };
    });

  return {
    shares,
    heirEntries,
    // Amounts come from OUR waterfall (funeral + consent-gated capped wasiyyat),
    // not the vendor's net — one source of truth for the Share Sheet.
    estateNetPkr: waterfall.netDistributablePkr,
    waterfall,
    flags: {
      haqooq: [], // Phase 2: rights.ts flags (minors/dowry/SC-delay cards)
      aulRadd: aul ? `aul${special ? ` (${special})` : ''}` : radd ? `radd${special ? ` (${special})` : ''}` : undefined,
      disputes: []
    },
    engineVersion: ENGINE_VERSION,
    disclaimerId: 'mirashaq-disclaimer-v1'
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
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
