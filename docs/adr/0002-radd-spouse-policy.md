# ADR-0002: Radd includes spouse (Pakistan practice override)

**Date:** 2026-12-01 · **Status:** Accepted · **Owner:** QA + LC (flagged for counsel review)

## Context
Vendored `islamic-utils` v0.3.0 defaults `raddIncludesSpouse: false` ("Most madhabs exclude spouse from radd"). Our seed vector **V3** (female marhum, husband sole heir) expects radd → husband receives 100%.

## Decision (v2 — NARROWED 1 Dec 2026 after vector analysis)
Adapter passes **`raddIncludesSpouse: true` ONLY when the spouse is the sole heir** (`PK_SOLE_SPOUSE_POLICY`). All multi-heir graphs use upstream DEFAULT (spouse excluded from radd).

**Why narrowed:** extending spouse-radd to every graph would break the classical rule exercised by golden C93 (husband + daughter → husband must stay 1/4; daughter takes the remainder). PK practice matches classical here: the spouse keeps the fard and the *other* sharers take the residue — only the **sole** spouse case needs the override (no Bayt-ul-Mal to receive the surplus).

## Reasoning
- In Pakistan the Bayt-ul-Mal is inoperative, so the classical "remainder → Bayt-ul-Mal" path has no destination; practice returns the residue to the fixed-share heirs, including a sole spouse.
- Upstream explicitly parameterizes this as policy — we use the supported override rather than fork the rule engine.
- **School difference is real (verified 1 Dec 2026):** the classical Hanafi scheme excludes the spouse from radd (lawstories.in Sunni/Hanafi scheme table: "Husband and wife both excluded"), while radd to a sole spouse is Hanafi/Hanbali when no Bayt-ul-Mal operates (faraidhub.com). PK practice with no Bayt-ul-Mal = spouse receives the estate — our override matches what a Pakistani succession certificate would grant a sole widow/widower.

## Consequences
- Vector V3 encodes the PK behavior (`preRadd` documents the 1/4 fard before radd).
- **Open question for LC (legal corpus §F):** confirm with a PK practitioner reference before judging; one-line revert (`PK_POLICY = DEFAULT`) if counsel directs — vectors V3 changes with it.
- Judges asking about ikhtilaf get the honest answer: "school differences exist; we follow PK practice and show the policy."
