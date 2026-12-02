# Datasets verified — D1–D6 + official sources

_Ledger companion to `docs/plan-agent-great.md` §2. Build: `scripts/build-agent-corpus.py` → `knowledge/statutes-index.json` + `knowledge/agent-flows.json` + `knowledge/doc-anatomy.json`. Verified 2026-12-01._

**LC rule applied throughout:** only corpus *text* from these files feeds the agent, and every statute claim surfaces with a registered source (`src-dataset-paklaw` in `knowledge/sources.json`). Press figures are never shipped. Datasets are untrusted content (prompt-injection fixtures exist in tests).

---

## D1 — heyIamUmair/pakistani-law-family-criminal-property ✅ DOWNLOADED + HASHED

- **Repo:** https://huggingface.co/datasets/heyIamUmair/pakistani-law-family-criminal-property
- **License:** CC-BY-4.0 (per dataset card; attribution via source chip on /sources)
- **Location:** `research/datasets/*.csv` + `SHA256SUMS.txt` (raw files are local — the curated index is what ships; raw dir is gitignored, hashes recorded here)
- **Registered as:** `src-dataset-paklaw` (fetchedAt 2026-12-01)

| File | Rows | sha256 |
|---|---:|---|
| Muslim_Family_Laws_Ordinance_1961.csv | 11 | `9aa31ff397e5d0514022a91e476a2dc327e0a20453e142482373d4319f12986d` |
| Transfer_property.csv | 124 | `f5168693f38e57e6fe0b5846f09e005a89caae0f0997e81508c3942d028123aa` |
| 2-limitation-act-1908-pdf_extracted.csv | 28 | `1de9cf6001c7a822241b3f4d6acfbed6d59a50697bb86177976bca647429a349` |
| Pakistan_Penal_Code.csv | 502 | `bc230a5aeae4b44cdd083942d2402bd12252fad7b39fb5014acd965f269156f6` |
| Legal_QA_dataset_From_lawyers.csv (eval set) | 78 | `f9204bc5b512dfec451549e0ac50eae0d282bb1c0b5ffb4a3f872b35abc52b8b` |
| combined_legal_dataset.csv (copy of parts) | — | `06861c9fc95c63cb569f82c1be0823e6524f2bdcb89637e99dff13b06eaa44d6` |

- **Indexed:** 663 unique section rows (dedup) → `knowledge/statutes-index.json` (server-side only, not in client bundle — build First Load JS unchanged).
- **⚠️ Corpus gap (LC-critical):** the PPC CSV has **no sections 498 / 498-A / 498-B / 498-C** (verified: `498-family rows: 0`). The press figures for 498-A (5–10 yr / Rs 1M) and 498-C (3–7 yr / 5 lac) from plan-turn research therefore remain **UNVERIFIED** — the agent system prompt and `tests/unit/agent-corpus.test.ts` forbid citing them until official Pakistan Code text is read.
- **Noise noted:** MFLO chapter-title year column mislabels rows (1962/1963…); agent citations use act+section only.

## D2 — AyeshaJadoon/Pakistan_Laws_Dataset ⚠️ EXISTS, NOT FETCHED

- Confirmed via HF API: repo root carries `pdf_data.json` (payload ~46.9 MB, 969 laws, ODC-BY per dataset card).
- Not downloaded: D1 covers the section-level core at 1/100 the size; D2 stays as the fallback for full-act text if a future turn needs it.

## D3 — Kaggle supreme-court judgments (ammarshafiq) ⏳ PENDING

- Link + license (MIT, ~1,200 judgments to May 2025) verified in plan §2 research. Download needs Kaggle auth — deferred; judgments are not required for agent v2 (knowledge JSONs already carry the SC claims with sources).

## D4 — Zenodo statute corpus 10.5281/zenodo.20509007 ⏳ PENDING

- CC-BY-4.0, 95.9 MB, DOI recorded in plan §2. Deferred as redundant to D1 for current scope.

## D5 — mtoqeerzafar/pakistan-statutory-temporal-blindspot (Apache-2.0) ⏳ PENDING

- EN/UR faraid probe set — reserved as the **eval** harness for the agent's citation discipline (plan §2). Not fetched yet.

## D6 — QCRI/IslamicFaithQA ⏳ PENDING

- MIZAN faraid-related Q&A — reserved as oracle eval for the engine/agent. License to re-confirm at fetch time.

## Official sources

| Source | Status |
|---|---|
| ombudsperson.punjab.gov.pk (Act X of 2021 PDF) | ❌ unreachable from sandbox (TLS EOF ×2, HTTP 000) — **no official PDF retrieved**. Agent process facts ship only from already-LC'd knowledge entries (`src-punjab-women-property-2021`, `src-legum-punjab-act`, `src-lhc-pld711`). Retry next session. |
| pakistancode.gov.pk (943+ laws, EN/UR) | recorded in plan §2; not scraped — needed for 498 verification |
| knowledge/*.json (15 sources) | ✅ LC gate green — legal-gate test covers every `sourceId` |

## What shipped because of this verification

- `knowledge/statutes-index.json` — 663 sections, 4-file hashes embedded in `_meta`.
- `knowledge/agent-flows.json` — 6 rights flows, every `sourceId` asserted against `sources.json` by both builder and tests.
- `knowledge/doc-anatomy.json` — 5 document blueprints (shape-only, LC+CL, disclaimers).
- `src/app/api/agent` — always-inject top-3 retrieval + flow/anatomy injection + temp-0 LLM w/ forced citations (Gemini → Groq fallback → offline templates).
- Tests: `tests/unit/agent-corpus.test.ts` (14) incl. **498-absence guard**.
