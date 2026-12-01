---
name: faraid-engine-verification
description: Mandatory verification protocol for the deterministic faraid share engine — use whenever engine code, vectors, or expected outputs change, and before any merge touching src/engine/.
---

# Faraid engine verification protocol

**Owner:** QA (Faraid Engine Engineer) · **Applies to:** `src/engine/**`, `tests/vectors/**`, `scripts/oracle-crosscheck.*`

## Gate checklist (run in order; all must pass)

1. **Vector count:** suite ≥ 30 (Phase 1+); no vector without `provenance` ∈ {hand_verified, upstream_vector, oracle_only}.
2. **Invariant:** every non-`radd` vector's awarded fractions sum to exactly 1 (`tests/unit/vectors.test.ts` green).
3. **Special-case coverage:** at least one vector each for — aul, radd, umariyyatain, akdariyyah, hijab (paternal siblings behind father), wasiyyah > 1/3 cap, maternal siblings share.
4. **Independent cross-check:** no PyPI oracle exists (checked 1 Dec 2026 — `inheritance-calc` unpublished); the cross-check stack is: upstream golden suite (52 cases) + web-verified worked examples as vectors (faraidhub/legalpk-style tables, cited in `provenanceNote`) + manual law-paper vectors. Every mismatch is either (a) fixed in engine/vector, or (b) documented in the vector's `provenanceNote` with reasoning and sources. NEVER silently accept a mismatch. (V2 correction on 1 Dec is the worked example of this protocol.)
5. **Upstream drift check:** if `islamic-utils` was re-forked, diff its faraid tests against ours; record additions in `docs/adr/`.
6. **Determinism:** run `npm test` twice — identical results; engine is pure (no Date.now/random/network inside `src/engine/`).
7. **Error paths:** `computeShares` throws `EngineError` with stable codes for invalid graphs (wife+husband, count > 99) — assert in tests.
8. **Version stamp:** `ENGINE_VERSION` bumped; report output carries it (challenge: "which version computes your hisse?").

## Red lines
- ❌ No LLM output feeding share math — engine consumes only `HeirGraph`.
- ❌ No vector added without provenance (an oracle-only vector is a placeholder, not proof).
- ❌ No "close enough" rounding — fractions stay exact until display.

## On failure
Freeze the affected feature (per `agent.md` §7), add a reproducing vector first, then fix (TDD skill: red → green).
