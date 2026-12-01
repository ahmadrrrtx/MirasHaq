# LEDGER — MirasHaq Delivery Log
**Rule:** every work session appends an entry (Engagement Director maintains, team annotates). Oldest → newest. Times PKT. **Client = project owner.**

---
### Entry 001 — 27 Nov → 1 Dec · Research & agency formation (COMPLETE)
- [done] Elite 10-phase research → decision deliverable (initial name "Waris" 8.50/10 → superseded by ADR-0001)
- [done] Deep validation + full doc suite — 12 files / 12,221 words: `research/01–04`, `docs/PRD, TRD, architecture, database, security, design-spec, challenge`, `README`
- [done] Name due-diligence (GitHub/npm/PyPI/web) → **MirasHaq** locked — runner-up MirasNama rejected; WarisNama/Faraiz/Taqseem/Naslah killed with evidence (`docs/adr/0001-product-name.md`)
- [done] Skills: 9 upstream installed (`impeccable` v4.12.1, `frontend-design`, `webapp-testing`, `pdf`, `writing-plans`, `executing-plans`, `test-driven-development`, `verification-before-completion`, `systematic-debugging`) + 6 project skills written → **15 total** in `.claude/skills/`
- [done] `agent.md` agency charter (12 roles, skills matrix, red lines, DoD) + `IMPLEMENTATION_PLAN.md` (phases G0–G5 with exit gates)
- [done] Production scaffold: Next.js 15 + React 19 + TS strict · engine stubs (`src/engine/`) + 3 seed vectors · API routes `/api/{parse,report,sources}` · zod schemas · LLM chain skeleton · knowledge seed · CI · LICENSE/NOTICE (islamic-utils MIT attribution)
- [done] Verification green: `tsc` ✓ · eslint **0 errors** ✓ · vitest **5/5** ✓ · `next build` ✓ · dev server live on :3000
- [done] Git: commits `afc3e52` (scaffold) + `dbf4079` (lockfile/CI fix)

---
### Entry 002 — 1 Dec evening · Design gate + Phase 0 ignition
- [done] **Client registration confirmed by client directly** → G0 checkbox 1 ✔ (no further action)
- [done] This LEDGER created — all future updates logged here
- [done] **$5 GCP burn runbook for client** → `docs/phase0-gcp-burn-checklist.md` (console steps, screenshots list) — **URGENT: credit expires ~5:00 AM PKT 2 Dec (~8 h)**
- [wip] **LOGO (Design Lead):** two mark candidates prepared for client selection → on pick: production SVG wordmark (English + میراث حق), favicon, app icon, design-spec §9 updated
- [done] **LOGO FINALIZED:** client picked option 2 → traced to vector (`design/logo-mark.svg` + `logo-lockup.svg`), full icon set generated (`scripts/make-icons.py` → public/icon-*, favicon, apple-icon), wired into app (layout icons + home hero), design-spec §9 updated (v1.0)
- [next] Phase 0 remainder: engine port kickoff (islamic-utils MIT → `src/engine`, seed vectors green), API keys (.env), GitHub remote for submission
- [blocked] GCP burn — awaiting client's Google Cloud project ID / console confirmation
- [need from client] ① GCP project status (see checklist) ② Gemini + Groq API keys when convenient ③ GitHub repo target (personal or org)

---
### Entry 003 — 1 Dec evening · Phase 0 ignition: ENGINE PORTED + VERIFIED
- [done] **Faraid engine live:** vendored islamic-utils v0.3.0 (MIT) → `src/engine/vendor/` (18 files / ~4,756 lines), MirasHaq adapter (`faraid.ts`: HeirGraph → upstream → ReportOutput), `ENGINE_VERSION=0.1.0+islamic-utils-0.3.0`
- [done] **Test stack: 126/126 green** — upstream golden suite (52) + calculator/hijab/estate/flags/fraction (65) + our engine×seed vectors (4) + vector structure (5); `tsc` clean
- [done] **Protocol catch (verification works!):** my hand-drafted V2 was WRONG (mother 1/6/father 7/12) — engine cross-check → web-verified correction to **Gharrawain** result (wife 1/4, mother 1/4, father 1/2, brother blocked) with cited sources (faraidhub + legalpk PK Hanafi example) in `provenanceNote`. Wrong "inheritance-calc PyPI oracle" claim removed from NOTICE/skill (package doesn't exist — checked)
- [done] **ADR-0002:** PK radd-includes-spouse policy override documented with school-difference sources (lawstories vs faraidhub; Bayt-ul-Mal inoperative in PK) — LC flag stands
- [next] Phase 1: expand vectors to ≥30 (law-paper worked examples incl. aul/umariyyatain/mushtarakah/akdariyyah), LLM chain adapters, `/api/parse` rate-limit + graph validation wiring, Firestore
- [need from client] ① **GCP $5 burn** (`docs/phase0-gcp-burn-checklist.md` — expires ~5:00 AM PKT!) ② Gemini+Groq API keys ③ GitHub remote target

---
### Entry 004 — 1 Dec night · Secrets secured, keys verified, Phase 1 core built
- [done] **Secrets stored OUTSIDE repo** at `/home/user/.secrets/mirashaq.env` (chmod 600): Gemini + Groq + GitHub PAT + GCP ids; repo `.env.local` = symlink (gitignored); git credential store at `/home/user/.secrets/.git-credentials`
- [done] **API keys VERIFIED LIVE:** Gemini key authenticates (gemini-3.8-flash — sometimes 503 high-demand, chain handles) · Groq key 200 (models list + chat; current workhorse `openai/gpt-oss-120b`, whisper-large-v3-turbo available for STT)
- [⚠️ BLOCKED] **GitHub push: token rejected (401 Bad credentials)** — repo `ahmadrrrtx/MirasHaq` unreachable with given PAT. Fix: regenerate fine-grained PAT with **Contents: Read and write** on that repo (exact steps sent to client). All commits ready locally.
- [done] **Vectors 3 → 36** (past the ≥30 gate): golden-suite ports + Gharrawain + aul 7/8/13 + hijab + radd + family cases; per-vector provenance
- [done] **2 upstream bugs found & patched (documented local patches):** (1) hijab E1 wrongly blocked full/paternal siblings behind ANY daughter → split E1a/E1b + added E8 equal-numbers rule; (2) special-case default returned EMPTY share map (zeroed everyone for sisters_maal_ghayr etc.) → unimplemented cases now fall through to standard path. Both proven by vectors V12/V13/V27/V29 + golden C63.
- [done] **ADR-0002 v2:** PK sole-spouse radd narrowed (multi-heir graphs keep classical spouse exclusion — C93 proof)
- [done] **LLM chain REAL:** Gemini→Groq adapters (8s/5s timeouts, circuit breaker ×3→60s, offline floor), extraction prompt with Roman-Urdu mapping + " mama/khala do not inherit" guardrails; `/api/parse` wired (zod + 10/min/IP rate limit + schema-invalid → guided-entry fallback, never a fabricated graph)
- [done] **Tests: 200/200 GREEN** incl. LIVE Gemini+Groq smoke (chain resilience proven: Gemini 503 → Groq carried the extraction) · `tsc` clean
- [wip] **Logo v2** (client: "not good") — new AI candidates generated this turn, pending pick → vector trace
- [done] **Logo v2 FINALIZED:** client picked the girih **seal + balance-scale** mark → auto-cropped canonical `design/logo-seal.png`, icon set regenerated (16→512 + apple + favicon), simplified vector `src/app/icon.svg` for small sizes, design-spec §9 updated. v1 tree retired to `logo-mark.svg` legacy.
- [next] Firestore rules emulator tests, Cerebras/OpenRouter adapters, report UI (Phase 2), push once PAT fixed
- [need from client] ① **Working GitHub PAT** (401 on current) ② GCP walkthrough (`docs/phase0-gcp-walkthrough.md`) — Option B lets me burn the $5 from here if you create the service account JSON ③ logo pick

---
_Updated: 1 Dec 2026 (night) · ED_
