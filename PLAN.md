# PLAN — MirasHaq Phases 1–8 (post-Phase-0) · 2026-12-03

> Note: your message referenced "Phases 1–8 below" but the list didn't arrive. Reconstructed
> from P1–P18 + hard rules; **order justified in §0** — override at GO if you had a different
> sequence in mind.

## 0. Ordering rationale (vs a naive "backend-first" order)
1. **Legal corrections first (Phase 1)** — live site carries a wrong SC date and an
   unsupported Punjab-ombudsperson claim (R4 violations, tiny diffs, zero regression risk).
   Favicon 500 rides along (1-line fix).
2. **Backend/DB second (Phase 2)** — brief hard requirement ("deployed, with a working
   database and backend"), longest lead time (needs design→deploy→evidence), and later phases
   (counters, eval telemetry) consume it.
3. **Agent workspace third (Phase 3)** — drafts (Phase 4) and tool-trace UI render inside it;
   building drafts first would be rework.
4. **Voice fifth (Phase 5)** — server route already exists; depends on stable `/api/agent`.
5. **Calculator sixth (Phase 6)** — engine-adjacent work gated by the vector suite (R1);
   needs workspace handoff target from Phase 3.
6. **Content seventh (Phase 7)** — guides/laws/source rewrites depend on final structures.
7. **Launch last (Phase 8)** — meta/SEO, a11y pass, public flip, evidence pack.
8. **R9 deployment tension (decision taken, override welcome):** R9 says "preview per phase,
   prod only after QA/approval" but your standing instruction was "auto-deploy next time you
   push" (verified working). **Default: keep main → auto-prod (green gate required), run phase
   work on `phase/N-*` branches with PR gate + optional CLI `--preview` deploy for review.**

---

## Phase 1 — Legal truth + hotfixes (R4) — est. 45–60 min
**Goal:** no wrong claims live; favicon fixed; sources given provenance tiers.

| # | Task | Files | Acceptance test | Min |
|---|---|---|---|---|
|1.1| Fix SC claim: date **13 Nov 2026**, cite **C.A. No. 909/2013**, restate holding (limitation-from-actual-denial + FRC-notice-mutation directions); update source entry (Dawn 15 Nov = article date) | `knowledge/rights-rules.json`, `knowledge/agent-flows.json`, `src/app/report/page.tsx:330`, `src/app/page.tsx:99`, `knowledge/sources.json` | `npm test` green; `legal-gate` passes; grep shows no bare "15 Nov 2026" as judgment date | 20|
|1.2| Punjab ombudsperson: replace unsupported "complaints can still be filed / LHC upheld" with dated facts (vacancy per Apr-2026 reporting + LHC-suspension Oct-2025 + Apr-2026 appointment) under **amber UNVERIFIED** badge until official notice fetched | `knowledge/ombudsperson.json`, `src/app/rights/page.tsx` (badge already exists) | badge renders; no unsourced certainty strings | 15|
|1.3| KP caveat: add PHC Dec-2025 (80+ rulings annulled, summary jurisdiction) as dated caveat | `knowledge/ombudsperson.json` | caveat string present + sourceId | 5|
|1.4| **H1 favicon:** delete one duplicate (`src/app/favicon.ico` OR `public/favicon.ico` — keep app-dir one, delete public copy) | `public/favicon.ico` | `curl /favicon.ico` → 200 (dev), no `conflicting-public-file-page` | 5|
|1.5| Sources hygiene v1: tag Reddit/MDN/TextIntoAudio as `tier:'observed'` (non-statute), keep but visually demote on /sources | `knowledge/sources.json`, `src/app/sources/page.tsx` | legal-gate: statute claims only cite `tier:'official'/'verified'` | 10|
- **Risks:** wording regressions in trilingual copy → rollback = `git revert` single commit.
- **Rollback:** Phase1 =1–2 commits on `phase/1-legal-truth`; revert restores prior claims.

## Phase 2 — Backend + DB (P1, P3) — est. 2–2.5 h (split into ≤45-min tasks)
**Goal:** deployed, working database + backend the brief demands — **without** violating R2
(no case data server-side).

| # | Task | Files | Acceptance | Min |
|---|---|---|---|---|
|2.1| Decide storage: **Firestore Spark (free)** per `docs/database.md` — collections limited to `sources` cache (optional), `telemetry/agg/{day}` (servedBy counts, errors — **no PII, no case fields**), `counters`. Supersede ADR-0003's "no Firestore v1" (brief > ADR; case data STILL on-device only). Note: firebase dep already present | `docs/adr/0004-backend-scope.md` (new), `docs/database.md` (rev) | ADR written & committed before code (R11: safe default, flagged at GO) | 20|
|2.2| Server SDK wiring: firebase admin (or client with strict rules) **server-only**; env keys in Vercel (2 LLM keys policy — firebase config is not a secret, but service account stays out of Vercel per standing rule → use **Firestore REST + firebase client SDK with locked rules** OR Vercel env with public-ish config) | `src/lib/server/db.ts` (new), `next.config.mjs` | keys unreachable from client (extend security-gate test) | 30|
|2.3| API: `POST /api/telemetry` (anonymous event: {day, event, servedBy}) + `GET /api/health` (db ping, version) | `src/app/api/telemetry/route.ts`, `src/app/api/health/route.ts` | curl twice → counter increments; health 200 with db:ok | 30|
|2.4| Wire: agent `done` handler emits telemetry (provider used, kind) fire-and-forget; rate-limited | `src/app/api/agent/route.ts` (small), `src/lib/rate-limit.ts` reuse | unit test w/ mocked db; no PII fields in payload schema (zod) | 20|
|2.5| Evidence: deploy + screenshot-ready endpoint; update `docs/credits-proof.md` usage section with backend step (billing screenshot = human) | `docs/credits-proof.md` | live `/api/health` 200 on prod URL | 10|
- **Risks:** Firestore rules misconfig (leak) → default-deny rules, only agg docs readable;
  ADR conflict surprise → flagged at GO.
- **Rollback:** feature-flag `DB_ENABLED!=1` → telemetry no-ops; revert commits; DB docs
  harmless.

## Phase 3 — Agent workspace v4 (P4, P5, P6) — est. 2.5–3 h
**Goal:** /agent stops being a marketing page; judges SEE the agent working.

| # | Task | Files | Acceptance | Min |
|---|---|---|---|---|
|3.1| Full-screen shell: agent route drops `<Shell>` (no site footer/nav); own top bar (logo, lang, new chat) | `src/app/agent/page.tsx`, new `src/components/agent-chrome.tsx` | footer absent in DOM; e2e smoke updated | 30|
|3.2| Right workspace panel: **Case · Family · Shares · Route · Drafts · Sources** (graph→shares via `computeShares` client-pure, flow→route, artifacts→drafts, citations→sources) | `src/app/agent/page.tsx`, new `src/components/workspace.tsx` | demo: facts turn populates Family+Shares; drafts appear in Drafts tab | 45|
|3.3| **Tool-trace strip:** render SSE `status` events as chips ("statutes: 6 hits", "flow: succession_punjab", "draft: filling template", "engine: faraid v0.1.0") + plan line | `page.tsx` (consume `live.phase/found/flow`), `stream-format.ts` if adding `tool` events | every turn shows ≥1 tool chip; engine chip only on graph turns | 30|
|3.4| Confirm gate upgrade: review dialog listing parsed facts (marhum gender, heirs, jurisdiction) with edit/correct before `/flow` (keep one-click path as "confirm & continue") | `page.tsx:263`, `i18n.ts` | dialog shows facts; cancel returns to chat | 20|
|3.5| Tests: unit for workspace reducers + e2e touch | `tests/unit/sprint5*.test.ts`, `tests/e2e/smoke.spec.ts` | `npm test` ≥ previous count, green | 15|
- **Risks:** layout regression on mobile → 360px check (R17 early slice); sessionStorage
  contract with /flow unchanged (keep `mirashaq:pending` key).
- **Rollback:** branch revert; /flow untouched so old path still works.

## Phase 4 — Drafts v2 (P7) — est. 2 h
**Goal:** drafts look like something an advocate would recognize.

| # | Task | Files | Acceptance | Min |
|---|---|---|---|---|
|4.1| Fill quality: prompt upgrade — require every `[___]` filled from convo OR listed in `missing`; add **statute footer** (kind.sourceIds → "Legal basis: X · s.Y — sourceId (fetched date)") | `api/agent/route.ts` draftCall/composeDraft | unit: composed draft contains legal-basis line | 30|
|4.2| **Urdu body:** `locale==='ur'` → Urdu script body (keep official headings EN where statutory) | `route.ts:346-350`, `applications.json` ur fields | ur draft test asserts Nastaliq body chars | 20|
|4.3| Attachment list + verification checklist sections (from `knowledge/doc-anatomy.json`) appended to every draft | `applications.ts`, `doc-card.tsx` | checklist rendered with checkboxes (client state) | 30|
|4.4| **Print-ready A4:** `DocCard` gets Print button → `window.print()` with `@media print` A4 CSS (margins, no chrome) + keep .txt download | `doc-card.tsx`, `globals.css` | print preview = A4 layout; test asserts print CSS exists | 25|
|4.5| Golden draft eval: 3 fixed conversations → assert no invented CNIC/fees/sections (extend injection suite) | `tests/unit/applications.test.ts` | green | 15|
- **Risks:** LLM fill variance (temp 0 already); fallback path must still work offline (R5).
- **Rollback:** composeDraft has explicit fallback branch — feature flag `DRAFT_V2=0`.

## Phase 5 — Voice input (P8) — est. 1.5 h
**Goal:** voice works where Web Speech doesn't (Firefox/mobile), Urdu/Roman/English.

| # | Task | Files | Acceptance | Min |
|---|---|---|---|---|
|5.1| `startRecording()` → MediaRecorder → Blob → `POST /api/transcribe` (route exists) → text into input; max 60s/4MB client-side trim | `agent/page.tsx` (new mic state machine) | Chrome+Firefox: recording → transcript in input | 40|
|5.2| Fallback chain: transcribe fail → Web Speech (if available) → typed; surface `micNetwork/micPermission…` states already defined | `page.tsx` | kill network → graceful message, no dead mic | 20|
|5.3| Language lists per i18n lang (ur→`ur-PK,ur-IN,ur` etc. already defined) applied to both paths | `page.tsx` | ur mode requests ur-PK | 10|
|5.4| Test: mock fetch/transcribe unit test + manual checklist in report | `tests/unit/sprint5-voice.test.ts` | green | 15|
- **Risks:** Groq STT quota →5/min limit already server-side; big files →413 handled.
- **Rollback:** flag `VOICE_V2=0` restores Web-Speech-only.

## Phase 6 — Calculator+ (P9) — est. 2.5 h (vector-gated)
**Goal:** pro-grade faraid calculator without touching R1.

| # | Task | Files | Acceptance | Min |
|---|---|---|---|---|
|6.1| **Pre-faraid waterfall** panel: assets → funeral (input) → debts → wasiyyah cap **≤⅓ of net** (clamp+warn) → net estate → shares. Funeral is informational (engine takes debts/wasiyyah) — label clearly | `flow/page.tsx`, `report/page.tsx` | unit: cap logic (wasiyyah>⅓ → warn + display⅓ max); no engine change | 35|
|6.2| **MFLO s.4 toggle** (orphaned grandchildren = representation): map to engine as `grandson/granddaughter` via count on predeceased son — ONLY if engine supports; else compute as `son's line` using vendored rules; **if engine lacks it → add vector FIRST (TDD), never LLM** | `src/engine/faraid.ts`, `vendor` untouched → adapter layer, `tests/vectors/classic.json` +N | new vectors green; existing 36 unchanged | 45|
|6.3| **Hajb explanations:** blocked-share cards (father present → brothers blocked etc.) already partially shown; add plain-language "why blocked" + source | `report/page.tsx`, `rights.ts` | blocked card has explanation + sourceId | 20|
|6.4| **Send-to-agent handoff:** report/flow button → `/agent` prefilled message graph summary (sessionStorage bridge) | `report/page.tsx`, `agent/page.tsx` | click → agent opens with context msg | 20|
|6.5| PDF export = print CSS on report already (extend Phase-4 print work) + keep window.print | `report/page.tsx` | print = A4 shares table | 10|
- **Risks:** engine change = highest-risk code (R1) → TDD vector-first, oracle cross-check
  (`npm run oracle`), no vendor edits.
- **Rollback:** toggle off = old path; engine changes behind pure functions, revert commit.

## Phase 7 — Content depth (P10, P11, P12) — est. 3 h
**Goal:** guides/laws/sources at "deep guide" bar.

| # | Task | Files | Acceptance | Min |
|---|---|---|---|---|
|7.1| Guides schema + fill: legalBasis (act+section+sourceId), officialSteps (authority-cited), docChecklist, fees {statutory|observed}, pitfalls, FAQ, relatedDrafts, reviewDate — all 9 guides EN+Urdu (Roman already inline) | `src/lib/guides.ts`, `src/components/guide-body.tsx`, knowledge where needed | unit: every guide has reviewDate + legalBasis; no banned terms | 60|
|7.2| **Laws corpus:** add **Succession Act 1925** (Part X ss.370–390 + ss.192–209) + **Enforcement of Women's Property Rights Acts 2020 (federal)/2021 (Punjab)/2019 (KP)** + **Punjab LA&SC Act 2021** to `statutes-index.json` (source = official PDFs from research/05), page `ACTS` list extended | `knowledge/statutes-index.json`, `laws/page.tsx:31-36`, `agent-search.ts` act labels | `/laws` search "succession" returns s.372; act filter shows new acts; legal-gate green | 45|
|7.3| Sources hygiene v2: apply research/05 source-ID plan (official NADRA/KP/Punjab/FOSPAH/PLRA fetches), demote/remove Reddit+MDN from statute contexts (keep as observed FAQ footnotes if needed) | `knowledge/sources.json` + consumers | every Phase-1 amber cleared or justified; Reddit not cited in claims | 25|
|7.4| Fees labeling sweep: statutory vs observed across guides/costs (research/05 fee tables) | `knowledge/costs.json`, guides | unit: fee strings carry `statutory|observed` markers | 20|
- **Rollback:** content-only commits, revert-safe; corpus additions additive.

## Phase 8 — Launch (P13–P18 + evidence) — est. 2 h
**Goal:** submission-ready.

| # | Task | Files | Acceptance | Min |
|---|---|---|---|---|
|8.1| `sitemap.ts` + `robots.ts` + OG/twitter metadata (+OG image reuse `icon-512.png`) | `src/app/sitemap.ts`, `robots.ts`, `layout.tsx` | `/sitemap.xml` 200, contains all routes; validators pass | 20|
|8.2| **P18 "Load demo case"** button on /agent + /flow (uses `DEMO_GRAPH`) | `agent/page.tsx`, `flow/page.tsx` | offline (airplane mode) demo works end-to-end | 15|
|8.3| A11y/mobile pass: 360px sweep of key pages, RTL chat/draft check, focus order, contrast fixes | pages touched in 3–7 | checklist doc green; axe/manual notes in report | 30|
|8.4| Eval evidence pack: run suite → save `docs/eval-report.md` (counts, vectors list, oracle output) | `docs/eval-report.md` (new) | contains289+ counts + 36 vector ids + oracle result | 10|
|8.5| README: architecture diagram (ASCII fine) + **credits-usage section** (link credits-proof, health endpoint) | `README.md` | section exists per brief wording | 15|
|8.6| Final: full gate (tsc+test+build), **human-approved** repo flip to PUBLIC (P14 — needs your click/OK), production deploy + smoke, video = human | — | CI green badge; prod URL smoke 200s; `git log` scan re-run clean | 30|
- **Rollback:** public flip is one GitHub toggle; everything else revert-safe.

---

## Cross-cutting gates (every phase, R9/R10)
- Branch `phase/N-name` → PR → CI (`tsc` + `npm test` + `next build`) **must be green before merge**.
- Tasks >45 min → stop, report, propose smaller slice.
- Never: LLM math (R1) · server-side case data (R2) · runtime scraping (R3) · invented
  facts (R4) · breaking offline floor (R5) · removing disclaimers (R6) · paid services (R7)
  · deleting features without LEAD OK (R8) · secrets in git (R9).
- Estimated total: **~15–17 h** across 8 phases — fits deadline (4 Dec 11:59 PM PKT) only if
  phases run in order with the stated timeboxes; Phase 2 and 7 are the long poles (slice further
  if R10 bites).

## Open decisions for you at GO
1. Backend: Firestore Spark per docs/database.md (ADR-0003 superseded) — OK?
2. Deploy tension: keep main→auto-prod on push (current) — OK, or gate prod behind your approval?
3. Phase 6.2 MFLO s.4: engine extension with new vectors (correct but slow) vs UI-only note
   "grandchildren via predeceased line — engine v2" (fast, less complete)?
