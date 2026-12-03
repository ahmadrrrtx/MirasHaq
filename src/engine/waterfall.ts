// Phase-5 pre-faraid waterfall (brief §2): estate → funeral expenses → debts →
// wasiyyat (max 1/3 of the residue; heir-beneficiary only with heirs' consent —
// we FLAG and never auto-apply) → net distributable. Pure math: every step
// exposes its arithmetic so the UI can show the working (R4: no hidden numbers).

export type WaterfallWarningCode =
  | 'wasiyyat_capped'
  | 'wasiyyat_heir_needs_consent'
  | 'funeral_over_estate'
  | 'debts_over_estate';

export type WaterfallWarning = {
  code: WaterfallWarningCode;
  params: { requestedPkr?: number; capPkr?: number; funeralPkr?: number; debtsPkr?: number };
};

export type WaterfallStepKey =
  | 'estate'
  | 'after_funeral'
  | 'after_debts'
  | 'wasiyyah'
  | 'net';

export type WaterfallStep = {
  key: WaterfallStepKey;
  /** Running value after this step (PKR). */
  valuePkr: number;
  /** Language-neutral arithmetic, e.g. "850,000 - 50,000 = 800,000". */
  arithmetic: string;
};

export type WaterfallResult = {
  steps: WaterfallStep[];
  wasiyyah: {
    requestedPkr: number;
    appliedPkr: number;
    /** Maximum bequest: one third of the residue after funeral + debts. */
    capPkr: number;
    capped: boolean;
    heirBeneficiary: boolean;
    consent: boolean;
  };
  warnings: WaterfallWarning[];
  netDistributablePkr: number;
};

/** Deterministic en-style grouping so tests can assert exact strings. */
export function fmtPkr(n: number): string {
  const rounded = Math.round(n);
  const neg = rounded < 0;
  const digits = Math.abs(rounded).toString();
  const out = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return neg ? `-${out}` : out;
}

export type WaterfallInput = {
  estatePkr: number;
  funeralPkr?: number;
  debtsPkr?: number;
  wasiyyahPkr?: number;
  wasiyyahToHeir?: boolean;
  wasiyyahConsent?: boolean;
};

export function computeWaterfall(input: WaterfallInput): WaterfallResult {
  const gross = Math.max(0, input.estatePkr);
  const funeral = Math.max(0, input.funeralPkr ?? 0);
  const debts = Math.max(0, input.debtsPkr ?? 0);
  const requested = Math.max(0, input.wasiyyahPkr ?? 0);
  const toHeir = input.wasiyyahToHeir === true;
  const consent = input.wasiyyahConsent === true;

  const warnings: WaterfallWarning[] = [];
  if (funeral > gross) {
    warnings.push({ code: 'funeral_over_estate', params: { funeralPkr: funeral, requestedPkr: gross } });
  }
  const afterFuneral = Math.max(0, gross - funeral);
  if (debts > afterFuneral) {
    warnings.push({ code: 'debts_over_estate', params: { debtsPkr: debts, requestedPkr: afterFuneral } });
  }
  const afterDebts = Math.max(0, afterFuneral - debts);

  // Bequest cap: one third of what remains after funeral + debts (Quran 4:12,
  // "a third, and a third is enough"). Floor so we never exceed the third.
  const capPkr = Math.floor(afterDebts / 3);

  let applied = 0;
  if (requested > 0) {
    if (toHeir && !consent) {
      // Heir-beneficiary: flag, never auto-apply (Quran 4:11 — "no bequest for
      // an heir unless the heirs consent after death").
      warnings.push({ code: 'wasiyyat_heir_needs_consent', params: { requestedPkr: requested, capPkr } });
    } else if (requested > capPkr) {
      applied = capPkr;
      warnings.push({ code: 'wasiyyat_capped', params: { requestedPkr: requested, capPkr } });
    } else {
      applied = requested;
    }
  }

  const net = Math.max(0, afterDebts - applied);

  const steps: WaterfallStep[] = [
    {
      key: 'estate',
      valuePkr: gross,
      arithmetic: fmtPkr(gross)
    },
    {
      key: 'after_funeral',
      valuePkr: afterFuneral,
      arithmetic: `${fmtPkr(gross)} - ${fmtPkr(funeral)} = ${fmtPkr(afterFuneral)}`
    },
    {
      key: 'after_debts',
      valuePkr: afterDebts,
      arithmetic: `${fmtPkr(afterFuneral)} - ${fmtPkr(debts)} = ${fmtPkr(afterDebts)}`
    },
    {
      key: 'wasiyyah',
      valuePkr: afterDebts - applied,
      arithmetic:
        requested === 0
          ? `${fmtPkr(afterDebts)} - 0 = ${fmtPkr(afterDebts)}`
          : `${fmtPkr(afterDebts)} / 3 = ${fmtPkr(capPkr)} (cap) · applied ${fmtPkr(applied)} · ${fmtPkr(afterDebts)} - ${fmtPkr(applied)} = ${fmtPkr(afterDebts - applied)}`
    },
    { key: 'net', valuePkr: net, arithmetic: fmtPkr(net) }
  ];

  return {
    steps,
    wasiyyah: {
      requestedPkr: requested,
      appliedPkr: applied,
      capPkr,
      capped: requested > applied,
      heirBeneficiary: toHeir,
      consent
    },
    warnings,
    netDistributablePkr: net
  };
}
