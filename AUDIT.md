# AUDIT — Phase 0 (LEAD + LEGAL-RESEARCH) · 2026-12-03

No code changed in this phase. Evidence = file:line from the working tree at
`fb0cdc6` (+ untracked ops repairs noted in §7).

---

## 1. Repo read (Phase 0.1 outputs)

### Stack
Next.js **15.5** (App Router) · React **19** · TypeScript **5.8** · Tailwind **4** ·
zod **4** · vitest **3** · Playwright (e2e present) · `@google/genai` + `firebase` deps
(**firebase unused — see P1**) · deploy = Vercel (project `mirashaq`, CLI deploys via
GitHub Actions because the repo is **SHA-256** and Vercel's Git integration cannot clone it).

### Folder map (working set)
```
src/app/           13 pages + 6 API routes + not-found + layout
src/components/    shell (site chrome), doc-card, icons, lang, i18n chooser, source-chip…
src/lib/           i18n (en/ur/roman DICT), agent-search, applications, artifacts,
                   llm/{chain, agent-prompt, stream-format, vision}, rate-limit, guides, demo
src/engine/        faraid.ts (computeShares) → vendor/islamic-utils (MIT port); router.ts
                   (UNUSED scaffold — routeAssets() has zero call sites); rights, checklist,
                   fraction, types
knowledge/         13 JSON packs: agent-flows(8), applications(5), sources(32),
                   statutes-index(663), laws-trilingual, nadra-route, plra-intiqal,
                   ombudsperson, rights-rules, costs, doc-anatomy, legal-aid, asset-routing
tests/             unit 20 files (289 tests) + upstream/golden + vectors/classic.json (36)
                   + e2e/smoke.spec.ts
docs/              PRD/TRD/architecture/database(Firestore design)/security/credits-proof/
                   plan-*.md · research/ 4 + new 05-legal-verification
```

### ALL real routes (from router code + live probe)
| Route | Source | Probe |
|---|---|---|
| `/` | `src/app/page.tsx` | 200 |
| `/agent` | `src/app/agent/page.tsx` | 200 |
| `/flow` | `src/app/flow/page.tsx` | 200 |
| `/hisse-agent` | `src/app/hisse-agent/page.tsx` | 200 |
| `/guides` + 9 slugs (`sc-certificate, frc, intiqal-punjab, bank-sc, society-transfer, vehicle-transfer, overseas, fees, asset-routing`) | `src/lib/guides.ts:44-181` | all 200 |
| `/laws` | `src/app/laws/page.tsx` | 200 |
| `/rights` `/sources` `/search` `/report` `/about` `/disclaimer` | app router | 200 |
| `/api/agent` POST · `/api/parse` POST · `/api/transcribe` POST · `/api/report` POST · `/api/laws` GET · `/api/sources` GET | `src/app/api/*/route.ts` | 200 (GETs) |
| `/nonexistent` | `not-found.tsx` | 404 ✓ |
| `/sitemap.xml` `/robots.txt` | — | **404 MISSING** |
| `/favicon.ico` | conflict | **500** (see H1) |

### Where the Gemini/Groq keys live
Server-side only: `process.env.GEMINI_API_KEY` / `GROQ_API_KEY` at
`src/lib/llm/chain.ts:112,135`, `src/lib/llm/vision.ts:9`,
`src/app/api/agent/route.ts:106,133,181,313,340`, `src/app/api/transcribe/route.ts:29`.
Sourced via `.env.local` symlink → `~/.secrets/mirashaq.env`. **No `NEXT_PUBLIC_*` keys
anywhere** (grep = 0); security-gate test enforces no `process.env.(GEMINI|GROQ…)` in
`'use client'` files (`tests/unit/security-gate.test.ts` §"keys unreachable from client").

### Agent loop today (`src/app/api/agent/route.ts`)
1. rate-limit 10/min/IP → parse body (≤12 msgs, last user 1–4000 chars) → files (≤3, ≤2.6M b64
   each, vision extract via `extractFiles`).
2. Deterministic middleware: `detectFlow` → `detectAnatomy` → `searchStatutes` (k by mode) →
   `detectApplication` → `detectLegalAid` → `buildContext` (ALLOWED SOURCE IDS list).
3. Priority: **appKind draft** → `draftCall` (LLM fills official template, `[___]` for gaps);
   else **factsLikely** → `parseWithChain` (zod `heirGraphSchema` gate) → `kind:'graph'`;
   else **QA** → `streamQaCall` (Groq stream → Gemini single-shot → offline template).
4. SSE contract: `status {phase,found,flow,mode}` → `thinking` deltas → `answer` deltas →
   `done {kind, sources, provider,…}`. Non-stream JSON kept for tests/smoke.

### How the faraid engine is invoked
`computeShares(graph)` in `src/engine/faraid.ts:50` (validate → map to vendored
islamic-utils `computeInheritance` → map back to `ReportOutput`). Call sites:
`src/app/api/report/route.ts:16` (server), `src/app/hisse-agent/page.tsx:83` (client, pure),
tests. **LLM never computes shares** (R1 holds: parse only, engine does math; injection test
"hostile graph sums to exactly 1" enforces).

### Where masking happens
`maskPii()` `src/lib/llm/chain.ts:49` (CNIC dashed/13-digit/mobile) — applied **only inside
`parseWithChain`** (`chain.ts:171`). **Not applied** on `/api/agent` QA, draft, or
file-extraction prompt paths (see P2).

### The vector suite (67)
`tests/vectors/classic.json` → `_meta.count = 36` (provenance: hand_verified /
upstream_vector / oracle_only; "all awarded fractions must sum to exactly 1") plus
`tests/vectors/phase5.json` (31: special classical + MFLO s.4 + waterfall) = **67 total**.
Driven by `tests/unit/engine-vectors.test.ts` + `tests/unit/phase5-calc.test.ts` +
`tests/unit/vectors.test.ts` + `tests/unit/upstream/golden.test.ts`.

### How drafts render today
`/api/agent` `composeDraft` (route.ts ~L425) → SSE `kind:'draft'` → client
`DocCard` (`src/components/doc-card.tsx`): serif paper box, `[___]` slots highlighted,
**copy + download .txt** (`mirashaq-application.txt`), slot-count banner, disclaimer line.
Also saved to artifacts sidebar (`addArtifact`). No PDF, no attachment list, no verification
checklist, no per-draft statute refs in body (source chips only, from `kind.sourceIds`).

---

## 2. Run + test results (Phase 0.2) — actual output

- `npx tsc --noEmit` → **exit 0, no errors**.
- `npm test` → after `.env.local` repair (§7): **`Test Files 20 passed · Tests 289 passed (289)`**,
  duration ~7 s. Before repair: 12 failed in `injection.test.ts` (`expected 'offline' to be
  'gemini'`) — cause: missing env symlink, not code.
- Dev server (`next dev`, port 3000): all 13 pages 200; guide slugs 200; 404 page works.
- **Link crawl** (45 unique internal hrefs from 11 pages): all 200 except
  **`/favicon.ico` → 500** (H1).
- Console/dev-log errors: `⨯ A conflicting public file and page file was found for
  path /favicon.ico` (Next error `conflicting-public-file-page`); React dev warning
  "empty buffer / ArrayBuffer.prototype.detached" during the 500 page render (follow-on).
- Git history secret scan (30 commits, patterns: AIza/ghp/sk-/private-key/service-account):
  **no hits**; `.env`/`.env.local` never committed (`.gitignore:7-9` + history check).
- Note: e2e Playwright not run this phase (unit gates are the phase gate per plan).

---

## 3. P1–P18 verification (Phase 0.3)

| # | Verdict | Severity | Evidence |
|---|---|---|---|
| **P1** No backend/DB | **CONFIRMED** | Critical (brief requirement) | Zero `firebase|firestore` imports in `src/` (grep empty); only dep `package.json:21`; API routes are stateless; `docs/database.md` = Firestore design v0.9 (not implemented); ADR-0003 says "no Firestore v1" — **conflicts with brief, brief wins** (see PLAN §backend) |
| **P2** Key client-side / masking bypassable | **PARTIAL** | Critical | Keys server-side ✓ (§1) BUT `maskPii` only in `parseWithChain` (`chain.ts:171`); `/api/agent` `qaCall`/`draftCall`/`streamQaCall` prompts embed raw `convo`/`lastUser` (`route.ts` L117 prompt build, L354 draft prompt, L210 stream prompt) — **CNIC typed in chat reaches providers unmasked on QA/draft paths**; vision extraction output appended unmasked (route.ts ~L505). Injection tests only cover chain path (`tests/unit/injection.test.ts:100-108`) |
| **P3** Credits must be used via billed GCP project + provable | **PARTIAL** | High | `docs/credits-proof.md` exists (redemption image + usage narrative, project `mirashaq-26`); env `GCP_PROJECT_ID/NUMBER` present; **credit expired ~2 Dec 2026** (credits-proof §1) — billing screenshot still a human task (memory); whether live Gemini key bills that project = **UNVERIFIED** |
| **P4** /agent is chat shell in marketing layout; needs full-screen workspace + 5 panels | **PARTIAL** | High | `<Shell>` wrapper `agent/page.tsx:546…979` (site footer `shell.tsx:175-215`); artifacts sidebar exists (`:501-520`) + draft drawer (`:918`) but **no right-side Case/Family/Shares/Route/Drafts/Sources workspace** |
| **P5** No visible tool calls / plan trace | **PARTIAL** | High | SSE carries `status {phase,found,flow}` (`route.ts` emits) and UI renders found-chip + flow chip + thinking (`page.tsx:748-761`) — **but no per-tool call list, no plan trace, no "engine ran" visibility**; `live.phase` is set (`:300`) yet never rendered as a stage indicator |
| **P6** Confirm gate promised, not implemented | **NOT-FOUND (implemented, thin)** | Low | `confirmGraph()` `page.tsx:263-267` → sessionStorage → `/flow`; CTA rendered `:719-722`; i18n `confirmTitle/confirmNotice` (`i18n.ts:98-102`). It's a one-click pass-through, not a fact-review checklist — upgrade optional in Phase 3 |
| **P7** Drafts hollow skeletons | **CONFIRMED** | High | Fill exists (`draftCall` LLM + `buildFallbackDraft`), but: no statute refs in body, no attachment list, no verification checklist, EN-only headings with Roman-Urdu body for `ur` locale (`route.ts:346-350` — **Urdu script body not produced**), download = **.txt only** (`doc-card.tsx:25-31`), no A4 print layout. `knowledge/applications.json` = 5 kinds |
| **P8** Voice broken; replace with MediaRecorder→server | **CONFIRMED** | High | Client = Web Speech only (`agent/page.tsx:107,205-206`; no MediaRecorder/getUserMedia hits in src/app). **Server route ready and unused**: `src/app/api/transcribe/route.ts` (Groq whisper-large-v3-turbo, 4MB, 5/min, server key, `fallback:'web_speech'`) |
| **P9** Calculator gaps | **CONFIRMED** | High | No waterfall (funeral→debts→wasiyyat≤⅓ display): flow only has debts/wasiyyah inputs + summary (`flow/page.tsx:27-280`); **no MFLO s.4 toggle** (grep MFLO/orphan in flow/report/hisse = 0); no hajb explanations (grep = 0); 67 vectors ✓ (classic.json + phase5.json); report has `window.print()` (`report/page.tsx:485-491`) = browser PDF only; **no send-to-agent handoff** (grep push('/agent') in flow/hisse = 0) |
| **P10** Guides thin | **CONFIRMED** | Medium | `src/lib/guides.ts`: each guide = intro + steps + feeNote + caveat + sourceIds (+ some helpline rows). **Missing:** legal-basis section, official-step citations per step, printable doc checklist, statutory-vs-observed fee labels, pitfalls, FAQ, related draft templates, review date (Urdu intro/steps exist ✓) |
| **P11** Laws page filler; Succession Act etc. missing | **CONFIRMED** | High | Page `ACTS` = mflo/tpa/lim/ppc only (`laws/page.tsx:31-36`); corpus `knowledge/statutes-index.json` = PPC 500 + TPA 124 + Limitation 28 + MFLO 11 = 663 — **zero Succession Act 1925, zero women's-property acts, zero Punjab LA&SC Act** |
| **P12** Sources hygiene | **CONFIRMED** | Critical (R4) | `knowledge/sources.json`: 32 sources incl. **2× Reddit, 2× MDN, TextIntoAudio** mixed with statutes; `src-dawn-sc-2026` = Dawn article only, **no case citation**; **"15 Nov 2026" date wrong — judgment announced 13 Nov 2026, C.A. No. 909/2013** (see research/05 §g) [CONTRADICTION]; Punjab vacancy wording missing LHC-suspension + Apr-2026 appointment (research/05 §d) [CONTRADICTION]; KP "active" missing PHC Dec-2025 scope limit |
| **P13** Routing/meta/404/sitemap | **PARTIAL** | Medium | Crawl: **0 dead internal links** (45/45 200) ✓; `not-found.tsx` ✓; **but** `/sitemap.xml` 404, `/robots.txt` 404, `layout.tsx:8-16` metadata has **no openGraph/twitter**, `/favicon.ico` **500** (H1) |
| **P14** Repo private → public after secret-scan | **CONFIRMED** | Medium | GitHub API: `private: true`; **history scan clean** (§2) → flip is a human-approved action (memory: human-only decision) |
| **P15** No demo video; README w/ architecture + credits | **PARTIAL** | Medium | `README.md` exists (product facts, repo map, credits mention in Product facts line, links to agent.md + IMPLEMENTATION_PLAN.md ✓ exist); **demo video = human task**; credits section is one line, brief wants a section |
| **P16** Eval evidence | **PARTIAL→mostly RESOLVED** | Low | Runnable suite = 446+ tests incl. vectors 67 (`classic.json` 36 + `phase5.json` 31) + golden 52 + injection/security/legal gates; **claim wording "67 tested vectors" is true**; missing: exported eval report artifact for judges |
| **P17** A11y/RTL/mobile | **PARTIAL** | Medium | `:focus-visible` block (`globals.css:25-26`), `dir="rtl"` for ur (`layout.tsx:24`), Nastaliq RTL font rule (`globals.css:13`), aria/role hits in agent (21). **Not verified:** 360px layouts, contrast audit, chat/draft RTL rendering, full keyboard pass (needs manual/e2e pass) |
| **P18** No "Load demo case" button | **CONFIRMED** | Medium | `DEMO_GRAPH` exists (`lib/demo.ts`) and is the **default state of /report** (`report/page.tsx:141,151`) but **no button anywhere** to load it from /agent or /flow (grep = 0) — live-demo network-fail risk stands |

---

## 4. Problems the master list missed (Phase 0.3b)

| ID | Problem | Evidence | Severity |
|---|---|---|---|
| **H1** | `/favicon.ico` **500** — `public/favicon.ico` AND `src/app/favicon.ico` both exist → Next `conflicting-public-file-page` | dev log `⨯ A conflicting public file…`; `ls public/` + `src/app/favicon.ico` | High (every browser requests it; console error; judge sees it) |
| **H2** | QA/draft prompt path unmasked PII (same root as P2, called out separately because it is a **live R2 violation**) | §P2 evidence | Critical |
| **H3** | `engine/router.ts` dead scaffold with `TODO` strings; `routeAssets` has **zero call sites** | `src/engine/router.ts:13-26` | Low (not user-visible; delete or wire — needs LEAD approval per R8) |
| **H4** | Metadata references `apple-icon` ✓ but **no OG image/twitter card** → shared links render bare | `layout.tsx:8-16` | Medium |
| **H5** | `firebase` dependency unused (dead weight + audit noise) | `package.json:21`, grep empty | Low |
| **H6** | Credits expired ~2 Dec 2026; any post-expiry "usage through billed project" evidence must be captured from history | `docs/credits-proof.md §1` | High (P3 judging evidence) |
| **H7** | `llm-live` tests depend on `.env.local`; snapshot/restore of workspace **silently drops** the symlink → 12 false failures | §7 incident | Medium (ops) |
| **H8** | Report page defaults to **demo graph** when no sessionStorage — fine for demo, but a judge landing cold sees "Ch. Rafiq (demo)" (label exists ✓, ensure it's prominent) | `report/page.tsx:141` | Low |
| **H9** | React dev warning (ArrayBuffer detached) during error render — dev-only, watch in prod | dev log | Low |
| **H10** | No `tests/e2e` run in CI (unit+build only) — playwright spec exists but unenforced | `.github/workflows/ci.yml` | Low (defer; R10) |

---

## 5. Legal-claim contradictions found (details in `research/05-phase0-legal-verification.md`)

1. **"SC 15 Nov 2026"** → judgment was **13 Nov 2026, C.A. No. 909/2013**; holding is
   limitation/notice/mutation directions, not a generic "anti-delay" ruling; date likely copied
   from Dawn's 15 Nov article publish date. **Fix Phase 1 (R4).**
2. **Punjab ombudsperson** "complaints can still be filed; LHC upheld jurisdiction" →
   **unsupported**; fetched sources say Act X of 2021 was suspended/ultra-vires (LHC, Oct 2025)
   + office inactive + Apr 2026 harassment-mandate appointment controversy. → UNVERIFIED badge
   until official notice fetched.
3. **KP "active"** → add PHC Dec-2025 caveat (80+ rulings annulled; summary jurisdiction only).
4. **Punjab LA&SC Act number** ("IX of 2021" per secondaries) → verify gazette before printing.

---

## 6. Git history secret scan (Phase 0.6)

- 30 commits walked (`git rev-list --all`), patterns: `AIza…35`, `ghp_/gho_`, `sk-…40`,
  `-----BEGIN … PRIVATE KEY`, `"type": "service_account"`, `GEMINI_API_KEY="<20+ chars>"`.
- **Result: NO HITS.** `.env*` never in history. (`.gitignore:6-9` + security-gate tests
  re-enforce at runtime.)
- Nothing to fix; record only.

---

## 7. Ops incidents this phase (not product bugs)

1. **Local `.git` corrupted** after workspace snapshot restore (index `unknown index entry
   format`, `bad sha1 file` flood, `.git/config` dropped → no remote). **Recovered:** fresh
   clone from GitHub (history through `fb0cdc6` intact, sha256), swapped `.git`, restored
   remote/user config; `git fsck` clean; `.git-credentials` (snapshot-excluded path) rebuilt
   at `~/.secrets/.git-credentials` (600) from the PAT.
2. **`.env.local` symlink dropped** by restore → 12 test failures → relinked to
   `~/.secrets/mirashaq.env` (gitignored, not committed) → 289/289.
3. CI/Vercel pipeline (prior phase): green gate + auto-deploy via Actions→Vercel CLI
   (sha256 workaround) — regression-checked this phase: last run `46949985438` success.

---

## 8. Severity roll-up

**Critical (2):** P1 backend missing · H2/P2 unmasked QA+draft prompts (+P12 SC claim as R4).
**High (7):** P3 credits evidence · P4 workspace · P5 tool visibility · P7 drafts · P8 voice ·
P9 calculator · P11 laws corpus · H1 favicon500.
**Medium (6):** P10 guides · P13 sitemap/OG · P14 public flip · P15 README/video · P17 a11y ·
P18 demo button.
**Low (5):** P6 thin confirm · P16 export eval report · H3/H5 dead code · H8/H9/H10.
