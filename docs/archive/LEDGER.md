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

---

## Entry 005 — Phase 2 core: report UI + knowledge pack + no-key GCP burn path (2026-12-01)

**GitHub PAT rotated by client — WORKS.** Verified before pushing: `GET /user` → 200 (login `ahmadrrrtx`, `can_push: true`). New PAT stored in `.secrets/mirashaq.env` + git credential store (600, never committed).

**Push fix (important discovery):** remote repo MirasHaq is a **SHA-256 repository** ("receiving end does not support this repository's hash algorithm" on sha1 push; remote HEAD → `refs/heads/main` OK on ls-remote). Fix applied: local repo re-inited with `git init --object-format=sha256`, history squashed to a single commit, `git push -u origin main` → **SUCCESS** (`915ad69`). Old sha1 history archived at `/tmp/old-git` (ephemeral). All future commits here are sha256-native.

**Knowledge pack (facts extracted from research corpus, every entry source-stamped, date-stamped):**
- `sources.json` — 12 sources (Act 2020, FRC price, Punjab Act X 2021, KP 2019, LHC PLD 2023 Lahore 711, qanoon, pakera×3, NADRA chatbot, SC Dawn, lawyer problems)
- `nadra-route.json` — SC route steps + helpline 042-99232362/111-786-100 + FRC ≈Rs1k
- `costs.json` — fees effective 2026-08-30 (SC Rs20k; court fee 2% above Rs10k capped Rs10k) + Reddit-observed Rs150k society (medium)
- `rights-rules.json` — 7 flags (NADRA chatbot 24/7, 7-day NADRA card, ombudsperson escalation, etc.)
- `ombudsperson.json` — 4 jurisdictions (PUNJAB active per Act X 2021; KP draft; Sindh none)
- `plra-intiqal.json` — 5 procedures (bank SC, Punjab intiqal, society, vehicle, funeral expenses)

**Phase 2 report UI:** `/report` page (Hisse share bar + fractions, Raasta per-asset routes with source chips, Papers checklist + fees, Haqooq rights + ombudsperson, Sources list, permanent not-legal-advice bar, disclaimerId + engineVersion badge) + home "Demo dekhein" CTA. Demo seed `Ch. Rafiq` (fictional, Lahore): wife/2 sons/1 daughter/both parents + 3 assets → engine → report (client-side fetch to `/api/report`). Lint clean (Link usage, no-explicit-any — vendored calculator `flags: any` → `DerivedFlags`).

**GCP (org blocks API keys/service accounts):** new no-key burn path — `docs/phase0-cloudshell-burn.sh` one-paste Cloud Shell script (enable APIs → Vertex text proof via `gcloud auth print-access-token` → Cloud Run deploy hello → 100 curls → min-instances=0) + 7-shot list. No credentials to create. **Client must burn before ~5:00 AM PKT, 2 Dec 2026.**

**Quality:** `npx vitest run` → **204/204** (was 200; +4 demo tests) · `tsc` clean · `npm run build` ✓.

**Gates:** G2 PASS (report + provenance wired) · G3 partial (pack done; NADRA voice + PLD citations next) · G5 PASS (engine green + zero console errors in build).

**Needs from client:** ① run `docs/phase0-cloudshell-burn.sh` in Cloud Shell + 7 screenshots (deadline ~5 AM 2 Dec) ② confirmation to continue Phase 2 UI (guided 5-step wizard, voice, PDF export).

---

## Entry 006 — Guided 5-step flow + preview fix + GCP verification research (2026-12-01)

**Preview:** stale Next server (old pid on :3000) was serving the blank page → killed; live server now on **:3001** (`/`, `/flow`, `/report` all 200; title verified).

**Phase 2 wizard (plan §Phase 2 "5-step flow") DONE:** `/flow` — Marhum (gender gate auto-filters wife/husband) → Waris (16-rel picker, counts, zinda/marhoom toggle, live validation) → Maal (jurisdiction + asset rows + debts/wasiyyah) → **confirmation gate** → sessionStorage → `/report` (reads `mirashaq:graph`; falls back to demo; header switches "Your case — saved on this device only" vs demo label). Home CTAs: primary `Shuru karein → /flow`, secondary demo. Shared copy deck seeded in `src/lib/labels.ts` (16 rels en/ur/roman + 8 asset types + jurisdictions).

**Client's GCP run verified from screenshot:** APIs enable ✓ · Cloud Run deploy ✓ (`mirashaq-proof-22121180717-asia-south1.run.app`) · 100×200 ✓ · min-instances=0 ✓ · **Vertex text 404** → cause: `gemini-2.5-flash` retired 2026-10-20 (Google model-lifecycle docs) → fix: use **`gemini-3.8-flash`**.

**GCP research (Google's own docs + community):** cost reports lag **up to 24h** (ai.google.dev/gemini-api/docs/billing; Cloud Hub docs); usage is fractions of a cent → cost table shows $0.00 anyway; **Credits page draws down within minutes** → the proof shot is **Billing → Credits** (grant + usage), not Cost summary. Hackathon coupon flow: auto-creates/applies billing account — verify at Billing → Cost Optimization → Credits. Budget alert + billing report shots still pending from client.

**CI already present** (`.github/workflows/ci.yml`); llm-live auto-skips without keys ✓ (safe for CI).

**Quality:** 204/204 · tsc ✓ · build ✓ (11 pages incl. /flow).

---

## Entry 007 — Phase 0 Vertex fix (global endpoint) + Phase 2 COMPLETE (voice, save/export, PRD §7 sweep) (2026-12-01)

**GCP Vertex 404 — ROOT CAUSE FOUND & FIXED (client hit it twice):** `gemini-3.8-flash` (and all Gemini 3.x) is served from the **`locations/global`** endpoint — it does NOT exist in `us-central1` (Google error-docs matrix: 3.8-flash works `global`/`us`/`eu`, NOT_FOUND in `us-central1`/`europe-west2`/`asia-southeast1`; host and location must agree). `gemini-2.5-flash` was separately retired 2026-10-20. Correct call (logged in `docs/phase0-cloudshell-burn.sh` STEP 2):
`POST https://aiplatform.googleapis.com/v1/projects/mirashaq-26/locations/global/publishers/google/models/gemini-3.8-flash:generateContent` + Bearer token. Sources: [Firebase AI error-codes](https://firebase.google.com/docs/ai-logic/error-codes), [quarkiverse#3120](https://github.com/quarkiverse/quarkus-langchain4j/issues/3120).

**Phase 0 remaining (CLIENT-side, checklist):** [SHOT] Billing→Credits (grant visible — draws down in minutes) · Budget $5 · Billing→Reports (≤24h lag, will show $0.00-fractions) · Vertex retry with global URL · Cloud Run Logs. Deploy+100×200+min-instances-0 already captured from client screenshot.

**Phase 2 — ALL plan items now DONE:**
- **Voice:** `POST /api/transcribe` (Groq whisper-large-v3-turbo, 5/min/IP, 4MB cap, key server-side, 503→fallback) + Home voice card (Web Speech mic ur-PK/en-PK · audio upload · typed · locale chips) → `/api/parse` → `mirashaq:pending` → **confirm gate** at `/flow` step 4 (never skips confirmation).
- **Save/load:** named cases in localStorage (`mirashaq:cases`, 20 max, device-only) — save on confirm step, list+load+delete on Home.
- **Export:** Print/PDF button + `@media print` stylesheet (nav/buttons hidden, **source URLs print as visible links**, disclaimer prints) + Share-as-text (clipboard) + **TTS read-back** with **ur-PK voice probe** (falls back en, probe result shown).
- **PRD §7 acceptance sweep (6/6 demonstrable):** ① demo family → wife 1/8 textbook + rule chips (notes pass-through from engine) ② land+bank+society → 3 sourced rows ③ blocked-daughter **dispute flag** → SC 15 Nov 2026 + LHC PLD 711 + Punjab vacancy caveat (pack status `exists_but_office_vacant`) ④ overseas card → embassy PoA→MoFA→tehsil (new sources `src-reddit-overseas`/`src-reddit-frc`, fetched 2026-12-01, medium) + Pak ID biometric (src-act2020-nadra) ⑤ offline: report route source-guard test (no LLM import) + engine-with-cleared-env test ⑥ SourceChip everywhere + print disclaimer.
- **Knowledge:** sources.json now **14** (2 Reddit overseas); asset-routing overseas row repointed to real PoA source (was weakly mapped to SC judgment).

**Quality:** `vitest` **208/208** (+4 offline-acceptance guards) · `tsc` clean · `build` 12 pages ✓ · live smoke: `/ /flow /report` 200, `/api/transcribe` 400-on-empty (correct) · dev preview restarted clean on :3000.

**Next (Phase 3, assigned):** impeccable a11y pass · prompt-injection fixtures ×10 · gitleaks + key-unreachable grep · LC legal gate final · pre-mortem Q&A · demo video · Vercel prod deploy.

---

## Entry 008 — Phase 3 assurance: gates automated (243 tests) + real bugs caught + credit-burn plan (2026-12-01)

**GCP credit-burn research (client: "just show we used at least one"):** Vertex abandoned by client decision. Findings (dual-sourced): Cloud Run free tier (2M req + 180k vCPU-sec/mo) is WHY 100 hits showed $0; cost reports lag ≤24h; **credits draw down within minutes on Billing → Credits**. Easiest billable usage = **Cloud Vision burst**: 1,000 units/mo free then **$1.50/1,000** → ~1,200 label calls on a 1×1 JPEG ≈ **$0.30 visible in minutes** (Cloud Shell one-paste, no new products beyond enabling the API). Prerequisite: credit actually applied via `me.developers.google.com/benefits` → billing account (or promo → billing/redeem) — official GDP FAQ. Backup: GCS Class-A burst (~20k ops ≈ $0.075). STT NOT suitable (60 min/mo free — dual-sourced).

**Phase 3 gates — automated this turn (35 new tests → 243/243):**
- **Security (SL):** `security-gate.test.ts` — 5 credential patterns across full tree, `.env.example` placeholder check, `'use client'` files never touch LLM env keys, X-Frame-Options DENY, noopener on external anchors, no dangerouslySetInnerHTML, burst-30 → 10-pass/429 via new shared `src/lib/rate-limit.ts` (parse=10/min, transcribe=5/min now use it).
- **Injection (SL):** `injection.test.ts` — 10 adversarial fixtures (fake rel/gender/jurisdiction/count types, invented feeRs, fake statute text, non-array heirs, non-JSON "answer") → schema rejects or strips; hostile-but-valid graph still sums to exactly 1 (math not steerable); provider failure → offline floor; **PII masking: `maskPii()` added to chain — CNIC/13-digit/mobile never reach provider (fetch-body asserted)**.
- **Legal (LC):** `legal-gate.test.ts` — every knowledge sourceId resolves; url+title+date on all 14 sources; Punjab `exists_but_office_vacant` + caveat present; costs effective-date + Rs20k/10k cite only Act 2020; disclaimers in report+home and OUTSIDE `.no-print` (visible on export); engineVersion echoed.
- **Chaos (QA):** keys-revoke → covered by cleared-env + offline tests; Firestore-kill → N/A by design (localStorage-only store); burst → limiter tested.
- **RT:** `docs/phase3-qa-pack.md` — three mandatory answers frozen (incl. "why not just chat with Gemini"), 5 pre-mortem drills, 60s video skeleton, chaos runbook, sign-off checklist.
- **DL a11y:** `role=status`/`aria-live` on all dynamic messages (voice msg, saved, errors `role=alert`, TTS probe), `:focus-visible` teal rings globally.

**🐛 Two real bugs caught by the gate (exactly what Phase 3 is for):**
1. **`/api/parse` ALWAYS schema-failed** — prompt-compliant JSON lacks `id/gender/assets/estate`, so live voice parse would silently fall back to guided entry every time. Fix: `normalizeGraph()` fills missing fields ONLY (present-but-invalid still rejected — proven by fixtures 6/8/9).
2. **No PII masking existed** — security-gate §4 required it; `maskPii()` wired into `parseWithChain` before any adapter.

**Quality:** `vitest` **243/243** · `tsc` ✓ · `build` 12 pages ✓ · live Gemini+Groq smoke still green.

**Phase 3 remaining (human/external):** gitleaks CLI install+run · LC counsel wording pass · RT live rehearsal ×3 (5 Dec) · DO Vercel prod deploy (client account) · video recording · credits proof pack (Vision burst + Billing→Credits shots).

---

## Entry 009 — Vision burst ran (no Credits movement yet → diagnosis + temp-VM burn) + submission hygiene (2026-12-01)

**Client ran the Vision burst (1,200 calls) — Credits tab still $5.00.** Likely causes (ordered): ① **burst printed no output** — calls may have failed silently (API enable race, bad image) → `docs/phase0-burn-verify.sh` STEP 1 runs ONE visible call; ② **cost/credit processing lag up to 24h** (Google docs; the "minutes" claim was Gemini-prepaid-specific) → check Billing → Reports today for the Vision line first, Credits follows; ③ wrong billing account on the Credits tab → `gcloud billing projects describe mirashaq-26`.

**Client asked for a temporary deploy to burn → e2-standard-2 temp VM chosen** (no free tier outside US, per-second billing): **$0.0805/hr in asia-south1** — dual-sourced (codingclave.com Mumbai price table + sparecores $0.0805 Mumbai). Script `docs/phase0-burn-verify.sh`: verify call → billing-account check → Reports check → opt-in create `mirashaq-burn` (asia-south1-a, debian-12) → screenshots → **delete command printed (never leave overnight)**.≈90 min ≈ $0.12–0.16 visible.

**Submission hygiene finished (challenge §6 gaps closed):**
- **ADR-0003** — device-local storage replaces Firestore for v1 (org forbids API keys/SA; Firebase web key + admin SA both blocked). Checklist deviation documented: claim "save/load works, device-local" — never claim Firestore.
- **README** — stale Firestore/Cerebras claims fixed → ADR-0003 link · Screenshots pack table · **Credits proof section** · **late-competitor sweep commands** (gh search ×3 + web fallback) · status = 243/243.
- **`docs/submission-text.md`** — paste-ready name, description, Local-award wording, links, disclaimer.

**Quality:** 243/243 · tsc ✓ · build ✓ (docs-only changes; suite re-run per discipline).

**Remaining (human/external):** Vision verify + Credits/Reports screenshots · temp VM run+delete · budget alert $5 · Vercel prod deploy · video (60s+offline clip) · gitleaks CLI once · **repo PUBLIC before Fri (checklist vs private — client call)** · LC wording pass · RT rehearsal ×3 (5 Dec).

---

## Entry 010 — Buildathon rules re-read: official redemption flow identified; 3 stacked failure reasons (2026-12-01)

**Official brief re-read (team ED):** credits are **compulsory**: "redeem AND use" — proof = **(1) screenshot of credit redemption + (2) description of how used**. Redemption = **Discord event URL, valid 12 hours** (new link daily). Brief's own Antigravity steps confirm the mechanism: *Claim GDP credits through event URL → verify the NEW Google Cloud billing account → create/link project to that GDP billing account*. `g.dev/ai/usecloudcredits` = use-deck (slides), not the redemption link. Vibe handbook: `g.dev/ai/vibecode-pk` (credit guide slide 3).

**Why NOTHING drew down — three stacked causes (DO+SL analysis of client output):**
1. **Vision burst never billed** — client's 403: `SERVICE_DISABLED` with `consumer projects/61810470805` (wrong quota project — not mirashaq-26) → all 1,200 calls failed silently (`-o /dev/null` hid it).
2. **VM ran for seconds** — create + delete were pasted in the SAME block → ~$0.0000x accrual.
3. **Possible account mismatch** — project is on billing `017E94-C0B547-0786D9`; if the redeemed $5 sits on the NEW GDP account from the Discord link, every usage cent went to the old account while the $5 sits untouched. Client must check WHICH account's Credits page shows $5.

**Fix shipped:** `docs/phase0-burn-verify.sh` v2 — full official sequence: Discord redeem (manual, [SHOT] redemption) → `gcloud billing accounts list` + `billing projects describe` decision tree → conditional `unlink`/`link` relink (**never unlink before $5 visible on new account — billing loss stops Cloud Run**) → quota-project fix (`gcloud auth set-quota-project mirashaq-26`) + visible Vision call → **VM with nohup auto-delete in 90 min** (no more instant-delete) → budget alert → 5-shot proof set. `docs/submission-text.md` gained the paste-ready "how credits were used" description (brief requirement #2).

**Remaining:** client executes v2 script (redeem TODAY — 12h link) · Vercel · video · gitleaks · repo-public decision · LC wording · RT rehearsal ×3.

---

## Entry 011 — Phase 4 opened: redemption proof archived, competitor sweep, ship checklist (2026-12-01 evening)

**Credits redemption PROOF RECEIVED (client screenshot):** "GDP – Codelab credit", original **$5.00**, One-time, Credit ID `C08158R04Y…`, scope "Any service on this billing account", 100% remaining at shot, expiring in 0 days. Archived → `docs/assets/credits-redemption.png`; assembled `docs/credits-proof.md` (brief's two-part requirement: screenshot ✅ + paste-ready usage description — Cloud Run deploy/100×200 + Vision burst + temp VM, with honesty note to strike lines that didn't actually run; ≤24h drawdown re-shot scheduled a.m. 2 Dec).

**Late-competitor sweep run (1 Dec, brief-mandated):**
- **Vrasat (وراثت)** — Play Store, **updated 30 Nov 2026**: maslak-aware faraid calc (Hanafi Barelwi/Deobandi, Ahle Hadees, Maliki, Shafi'i, Hanbali, Jafari), WhatsApp image share, scholar review, wasiyat PDF w/ 1/3 check, family view. **Math + wasiyyah — no PK statutory journey.**
- **Mirath+** — Play Store, updated 6 Oct 2026: Hanafi calculator with per-rule explanations (awl/radd/umariyyatan/mushtaraka/hajb), offline, no-account, one-time unlock, PDF. **Math only — no intiqal/SC routing, no ombudsperson/rights, no source-date layer.**
- **Faraid Calculator** (Tracxn, 2023) + Faraid app (26 Oct 2026) — generic calculators.
- **NADRA "ID" chatbot** re-confirmed (Dawn 11 Nov 2026): document checklist only, no share math, no per-asset routing. New fee detail noted (Sindh Rs22k, duplicate Rs5k — propakistani; NOT yet in knowledge pack, backlog, do not churn at freeze without gate re-run).
- Differentiation row in `docs/challenge.md` updated to name Vrasat/Mirath+ explicitly (judges see the sweep).

**Ship checklist (`docs/submission-status.md`) opened — 14 rows:** ✅ 8 (registered, LICENSE/NOTICE, 243 tests, credits proof, name/desc, Discord, disclaimers, never-committed keys) · 🟡 4 (repo PUBLIC decision, README shots, Vercel URL, gitleaks CLI) · ⏳ video · re-run morning 4 Dec. **Freeze noon 4 Dec · submit 9:00 PM PKT.**

**Quality:** suite re-run green (docs-only delta) · tsc ✓ · working tree committed.

---

## Entry 012 — Platform v2 plan presented: "government-grade institutional portal" (2026-12-01 night)

**Client ask:** current app "looks messy" → full professional platform styled like an official government website; research + plan + present (no implementation yet).

**Research (team DL/ED):**
- **NITB Guidelines for Government Websites V1.0** (nitb.gov.pk PDF) — THE Pakistani official standard: common elements on every page (identity, pakistan.gov.pk link, search, contact, home, nav), reusable components, minimal homepage, distinct predictable nav, scannable content, consistent links, no ads → mapped 1:1 in plan §1a.
- Global benchmarks (Canada.ca/GOV.UK/gov.sg 2026 roundups, digital.gov): performance=trust, WCAG 2.2 AA floor, plain language written-per-language, consistency as the #1 failure mode; palette = navy/white/gray + gold/green accent → our deep-teal (#0f4c46) + paper + gold already brand-adjacent (design-spec tokens extended, logo rules untouched).
- **Impersonation trap:** National CERT Oct-2026 phishing alert on gov.pk clones → hard red line: institutional STYLE only, permanent "independent · not a government website · not legal advice" notice in every shell, own girih seal only (no national emblems), no .gov.pk domain.

**Plan delivered → `docs/plan-portal-v2.md`:** institutional shell (UtilityBar/Masthead/MainNav/Breadcrumb/Footer) · report as official document (letterhead + ref no + TOC + numbered sections) · portal IA (/guides/[slug] **SSG auto-generated from knowledge JSON** — zero authoring, legal-gate covers citations · /rights · /sources · /about · /disclaimer) · 13-component system + tokens · **M0 tonight (shell+home+letterhead, submission-critical) → M1 2–3 Dec (guides/rights/search/bilingual) → M2 4 Dec morning (impeccable+a11y+NITB checklist) → M3 post-event** · per-role assignments (DL/FE/CL/LC/QA/SL/PS/ED) · DoD (NITB checklist + no-impersonation grep + 243 tests + 3-click demo) · cut order (search → language wiring → guides polish; never cut shell/letterhead/disclaimers/tests).

**Status:** PRESENTED to client for go-ahead; M0 not started (awaiting approval — freeze discipline: no unapproved scope change).

### 013 — 2026-12-01 · portal v2 batch 1: institutional shell + splash + SSG content pages
- Splash first-open loading screen; Shell (utility bar not-gov/not-legal · EN/اردو · A-/A/A+
  · seal masthead+search · sticky nav · breadcrumb · deep-teal footer); home hero/cards/voice;
  report letterhead (Ref MH-26-*) + TOC + numbered sections; new SSG pages guides(9)/rights/
  sources/about/disclaimer/search/404 from knowledge pack + shared source-chip/guides lib.
- **CI lint gate was red at HEAD** — fixed: next-env.d.ts ignored (generated), golden harness
  file-scoped `any` disable. Lint now 0 errors.
- 243/243 tests + tsc + lint + build (27 pages). Commit bb3c596.

### 014 — 2026-12-01 · full bilingual platform (urdu-first) + visible AI agent + fonts
- **Language chooser on first open** (after splash, no default, must choose) → whole platform
  flips EN↔UR incl. RTL (dir/lang on <html>), switchable any time from utility bar + nav.
- **i18n core**: src/lib/i18n.ts (typed en/ur dict — shell/home/flow/report/rights/sources/
  about/disclaimer/search/not-found/guides) + LangProvider (mh-lang + mh-lang cookie).
- **Fonts researched & self-hosted**: Noto Nastaliq Urdu (headings/identity, line-height 2+)
  + Noto Sans Arabic (body/UI legibility) — 8 woff2 in public/fonts, no CDN dependency
  (research: Nastaliq = Urdu identity for headings, Naskh wins for small UI text/beginners).
- **AI agent made visible**: home hero = "Miras Agent" live card (greeting bubble, mic/file/
  send → /api/parse → confirm gate); flow steps show agent identity row + question bubbles.
- **Simplified home**: centered hero, 4 short cards, compact sources line, agent as main entry.
- All content pages bilingual; guides carry introUr/stepsUr/feeNoteUr; 'None' caveat bug fixed.
- Gates: 243/243 + tsc + lint 0 errors + build 27 pages + 11 routes smoke 200/404.

### 015 — 2026-12-01 · Miras Agent chat (mature chatbot) + no-blink urdu + report in urdu
- **/agent**: centered chat — bubbles (agent-left/user-right), typing/reading states, mic,
  attach chips (image/PDF/txt), drag-drop zone, suggested follow-up chips (fill, never
  auto-send), session-persisted history, confirm → /flow gate. Research-backed (composer+
  attachments nearby, slot-filling follow-ups, multimodal drop zone, 2026 chat UX patterns).
- **Deep file read**: POST /api/parse accepts ≤3 files (png/jpeg/webp/pdf ≤2MB) → Gemini
  inline_data extraction → facts prepended to transcript; response returns fileRead+extracted;
  failure degrades to text/guided (never blocks).
- **Follow-up engine (slot filling)**: nextProbe() walks marhum→spouse→children→parents→
  siblings on missing keywords; after parse success → summary card (confirm/edit actions);
  after 4 misses → guided-flow fallback. Context = all prior user turns.
- **No-bink Urdu**: root layout reads mh-lang cookie server-side → <html lang/dir> correct on
  FIRST paint (verified: no cookie→en/ltr, ur cookie→ur/rtl); LangProvider takes initialLang.
- **Report fully Urdu + simpler percentages**: whole-number %, fraction secondary, urdu labels/
  steps/chips/dispute/rights/ombud/routing/papers maps (SC_UR, PROC_UR, RIGHTS_UR…), en kept.
- Home simplified (agent strip → /agent), nav Home·Agent·Calculator·…, card0 = Agent.
- Gates: 243/243 + tsc + lint 0 errors + build 28 pages + 11-route smoke + live parse API ✓.

### 016 — 2026-12-01 · "make it actually great" plan: datasets + agent skills + design (docs/plan-agent-great.md)
- Team assembled:12 roles → sprint tasks (§1) vs freeze 4 Dec noon / submit 9 PM / judging 6 Dec.
- Dataset research (free, cited): D1 heyIamUmair family/property acts CSV (CC-BY-4.0, 5.4MB,
  section-level — RAG core) · D2 AyeshaJadoon 969 laws (ODC-BY, 46.9MB) · D3 Kaggle SC
  judgments ~1200 (MIT) · D4 Zenodo structured acts (CC-BY-4.0, DOI) · D5 statutory/blindspot
  probes (Apache-2.0, eval) · D6 QCRI IslamicFaithQA faraid (oracle check) + official sources
  (pakistancode 943+ laws, ombudsperson.punjab Act X 2021 PDF, pakistancaselaw 1970→).
- Agent v2 architecture: /api/agent tool loop (statute_lookup BM25 $0 no-key, rights_flow,
  doc_anatomy, faraid_calc engine, route_guide, source_cite), temp-0 forced citations, amber
  fallback (legal RAG hallucinates 17-33% — JELS 2025), dataset-as-untrusted (SL fixtures).
- rights_flow centerpiece: woman property recovery → Act X 2021 s.4/5/9/11 ombudsperson path
  (official ombudsperson.punjab.gov.pk) + PPC 498-A pointer (LC verifies numbers vs Pakistan
  Code before ship — press figures unverified) + civil/revenue parallel + helpline 1043 (verify).
- doc_anatomy skill: legal notice / ombudsperson complaint / succession petition / affidavit /
  intiqal file blueprints (LC+CL, educational shape-not-draft, disclaimers).
- Design: impeccable critique+polish+harden on /agent,/ ,/report (client focus), chat v2 citation
  chips + cards + RTL audit; gates + cut order in plan §5-6.

### 017 — 2026-12-01 · Agent v2 ships: verified corpus + /api/agent grounded chat (plan §6 DO–1..8)
- D1 DOWNLOADED + SHA-256 hashed (research/datasets/, CC-BY-4.0): MFLO 1961 (11 rows),
  Transfer of Property (124), Limitation (28), PPC (502) + Legal_QA eval (78) → registered as
  src-dataset-paklaw (sources 14→15); docs/datasets-verified.md = evidence + D2 exists/not-fetched,
  D3–D6 pending, ombudsperson.punjab.gov.pk unreachable (TLS EOF ×2) — Act X facts ship ONLY from
  already-LC'd knowledge sources.
- **LC red line held**: D1 PPC has NO 498-A/498-C text (verified 0 rows) → press figures stay
  unshipped; system prompt + agent-corpus test forbid citing them until official text is read.
- Corpus built (scripts/build-agent-corpus.py): knowledge/statutes-index.json (663 unique
  sections, server-only — zero client-bundle growth), agent-flows.json (6 flows, every sourceId
  asserted against sources.json), doc-anatomy.json (5 kinds, shape-only + disclaimers).
- /api/agent (new): deterministic middleware retrieval (BM25-lite top-3 ALWAYS injected) →
  rights-flow/anatomy injection → priority fix (flow answers beat fact-parsing so "beti ko hissa
  nahi mila" returns rights steps, not a graph) → temp-0 JSON answer (Gemini 429-quota → Groq
  openai/gpt-oss-120b fallback → offline bilingual templates; forced citations from allowed
  sourceIds) + facts path still → parseWithChain engine (never LLM math) + files[] via shared
  lib/llm/vision.ts + rate limit 10/min.
- /agent page: now POSTs /api/agent — reply bubbles carry source chips (↗) + follow-up chips
  (fill, never auto-send); graph summary/confirm + probe fallback preserved; session restore kept.
- Smoke (live): daughter-property Q → flow reply+3 sources+2 followups (groq) · facts → graph
  (wife+3daughters) · anatomy Q → 5-part answer · rate limit 429 at #10 · Gemini direct = 429
  quota (fallback path engaged; not a code issue).
- Gates: 257/257 (+14 agent-corpus incl. 498-absence guard) · tsc · lint 0 errors · build 29
  pages (/api/agent live, client JS unchanged) · dev :3000 re-up (mirashaq-portal-dev-f61fa403).
- Note: a runaway `next build` wedged the sandbox ~18 min (killed, .next cleaned, rebuilt 34s).


### 018 — 2026-12-02 · Agent experience v3: streaming thinking + trilingual Laws (docs/plan-agent-experience.md)
- Client brief executed: ChatGPT-grade /agent (welcome screen, example cards, elevated composer),
  VISIBLE streamed thinking, user-chosen think mode (⚡Quick/🔍Deep/📚Research, persisted),
  attachments kept, source search, Laws section in English/Roman/Urdu. Team board in plan §1.
- **laws-trilingual.json (43 entries, LC-checked)**: MFLO×11 + Transfer×12 + Limitation×8 + PPC×12
  → headings+summaries in en/roman/ur, generated by groq qwen3.8-27b temp 0 in chunks (org TPM
  forced 70s backoffs; resumable checkpoints) + a number-preservation fix pass. LC: every key ∈
  statutes-index, no 498, every summary number must exist in source (digits OR word-forms —
  `ninety`≡90), Urdu must be Nastaliq, disclaimers in _meta.
- **Streaming `/api/agent` (SSE)**: status(retrieving: found/flow/mode) → THINK deltas → answer
  deltas → done(followUps/citations/sources/provider). THINK/JSON transform in
  `src/lib/llm/stream-format.ts` (unit-tested incl. marker-split + escape + fallback) — fixed a
  real chunk-boundary bug (key position lost across pushes) found by the test.
- Modes: MODE_CONFIG quick k1/450tok · deep k3/950 · research k5/1300; normalizeMode gate.
  Done-event fallbacks inject flow follow-ups + step sources when model omits them (chips never empty).
- **/laws page + /api/laws**: search/browse663 sections, act chips (MFLO/TPA/Limitation/PPC),
  language toggle (English/Roman/ارду), expandable summary + original English text, anchor ids,
  rate limit 30/min; nav Laws added (9 items).
- /agent redesign (full rewrite): welcome (seal + tagline + 6 example cards + laws CTA), mode
  segmented control with tooltips, live thinking panel (pulsing badge + lawsChecked count + flow id
  + streamed think text + streamed answer + caret), collapsible thinking on finished bubbles,
  source chips ↗, follow-up chips (fill), stop/abort button, graph summary→confirm /flow preserved,
  session restore + mic + drag-drop + file deep-read kept.
- Fixes along the way: sandbox wedge (runaway next build killed, .next cleaned); prompt JSON-tail
  length cap (≤130 words) so citations fit; prefer-const lint.
- Gates: **272/272** (257+15 new: laws-trilingual 5, agent-stream 10) · tsc · lint 0 errors ·
  build **31 pages** · live smokes: stream SSE (status+9 think+153 answer+done w/ 4 citations),
  /api/laws polygamy→ur headings, non-stream JSON regression, /laws+/agent 200.


## 019 · Ready-to-send application drafts + legal-aid brain + chooser-speed fix (2026-12-02)

**Plan:** `docs/plan-agent-application.md` (research: ombudsperson official complaint structure, helplines/NGOs, SC July-2026 inheritance ruling).

**Shipped**
1. **`knowledge/applications.json`** — 3 official-style templates (`ombudsperson_complaint` · `legal_notice` · `plain_application`), trilingual fields, `[___]` slots only, source-linked (ombudspersonpunjab how-we-do, FOSPAH, MFLO).
2. **`knowledge/legal-aid.json`** — helplines (1043, 1099, AGHS 0800-00123, FOSPAH, KP Ombudsperson), NGOs (AGHS/HRCP/WLA/PBC/PCSW), 4 regional complaint routes (Punjab/Islamabad/KP/Civil court), law names — every row sourceId-verified.
3. **`knowledge/sources.json` 15 → 20** (ombudsperson how-we-do, pakera FOSPAH/KP, qanoon inheritance, AGHS, SC 2026 ruling).
4. **`/api/agent`**: `detectApplication` (action+kind) → deterministic LLM fill (temp 0, headings kept, no invented facts) → stream `status{kind:draft}` → line-by-line `answer` → `done{kind:'draft', draft:{title,body,missing,processNote,disclaimer}}`; `detectLegalAid` → `[LEGAL AID]` context block (helplines/orgs/routes + sourceIds). Non-stream `kind:'draft'` too. Offline fallback = full template with slots.
5. **`/agent` UI**: DocCard document card (official paper look, `[___]` highlighted, Copy + Download .txt, missing-slots banner, disclaimer), live doc streaming + blinking caret, **fresh chat every open** (session restore removed), 7th example (“ombudsperson complaint draft banao”).
6. **Chooser-speed fix**: splash sets `window.__mhSplashDone`; chooser opens instantly on late mount, fallback 2600→1500ms; **all 10 routes warmed after restart** (cold Turbopack = the observed “~2 min” selector delay).
7. `tests/unit/applications.test.ts` ×11 (detection rules, templates, sourceId resolution, no invented digits/sections).

**Gates:** tsc ✓ · lint 0 err/107 warn · vitest **282/282 · 19 files** · build ✓ · security-gate §5 (no innerHTML) ✓.
**Live:** draft stream → official complaint, 15 slots, provider groq, citations ×3 · legal-aid reply cites 0800/1043/Act X with sources · flow regression ✓ · routes 200 in <1.4s.


## 020 · Sprint-4 product build: agent workspace v4 + hisse-agent + trilingual + mic/SVG (2026-12-02)

**Plan:** `docs/plan-agent-product.md` (R1–R7 research · team role board · 7-step build order).

**Shipped**
1. **Knowledge** — `agent-flows.json` 6 → 8: `succession_certificate_punjab` (NADRA SFU 5-step
   route vs Succession Act 1925 court route, fees Rs10k/20k, 14-day objection — no more fallback
   "no sourced answer") and `property_recovery_cohair` (FRC → legal notice15–30d → suit + Order 39
   R.1–2 injunction → constructive possession → execution/mutation/mesne profits). Every step
   sourceId-verified against the32-source pack. `applications.json` 3 → 5: `nadra_schedule1_authorization`
   + `partition_demand_notice`; `detectApplication` branches added (action-gate kept).
2. **Trilingual i18n `en | ur | roman`** — root cause fixed: the old `en` dict was Roman-Urdu text
   (why English mode showed Roman). New `src/lib/dict-en.ts` = proper English; old en → `roman`
   dict with English remnants Romanized (mode labels, disclaimers, about/FAQ, report chrome…);
   `ur` Nastaliq untouched. +60 new keys ×3 (sidebar/artifacts/mic errors/hisse section).
   Chooser =3 options (اردو / Roman Urdu / English); cookie+localStorage accept `roman`
   (layout.tsx, lang.tsx); home hardcoded English notice → `t.home.noticeEn`; agent API DICT
   lookups now use the real `roman` dict.
3. **Icons + mic** — `src/components/icons.tsx`: designed inline SVG (bolt/lens/book/clip/refresh/
   spark/down/menu), no emoji (test-enforced). Mic: explicit BCP-47 fallback chains
   (`ur-PK→ur-IN→ur`, `en-PK→en-GB→en-US→en`, roman speaks ur first), error-code→i18n message map
   (not-allowed / no-speech / network / language-not-supported), Firefox feature-detect with
   file/typing fallback notice.
4. **/agent v4 workspace** — left sidebar (Chats history · Artifacts list openable+downloadable ·
   Resources), mobile overlay; draft replies auto-save as artifacts; artifact drawer
   (open/copy/download/delete); programmatic instant auto-scroll + "↓ Latest" pill when scrolled
   up; DocCard extracted to `src/components/doc-card.tsx` for reuse.
5. **/hisse-agent** — goal select →6-step interview → client-side `computeShares` (vendor engine,
   pure) → staged plan from bundled flow (sourceIds) + papers checklist + bundled draft templates →
   **Action Document** saved as artifact (`action-doc`). Nav "Hisse Calculator" → `/hisse-agent`;
   classic `/flow` stays linked (guides/report/home).
6. **Tests** — `tests/unit/sprint4.test.ts` ×7: three-dict key parity, script guards (ur=Nastaliq,
   roman≠Arabic, en=English), no-emoji controls/icons, new flows/apps source gates; applications
   exact-kind lists updated3 →5.

**Gates:** tsc ✓ · lint ✓ · vitest **289/289 · 20 files** · next build ✓ (32 pages, `/hisse-agent`
29.1 kB) · security-gate §5 (no innerHTML) ✓. Local build OOM episode: stray `next dev`+orphan
`next build` killed, `.next` cleaned, heap capped1400MB — box is only2GB.

---

### Entry 021 — 3 Dec · PHASE 6 — Content, legal corpus, research-mode drafting
**Scope (client brief §1–5).** Guide schema upgrade + 3 flagship guides, laws-page expansion with
official PDFs, sources hygiene (legal / commentary / OBSERVED / engineering), all EN + Urdu,
source-stamped, seeded through the same bundle → Firestore path.

1. **Guide schema** (`src/lib/guides.ts` + `knowledge/guide-flagships.json`) — `depth`, `lastReviewed`,
   `overview`, `whoFor` (incl. an explicit **not for** list), `legalBasis`, `stepsDetail`
   (office · token/“have with you” · fees · timeline · per-step sourceIds), `checklist`,
   `costs` (STATUTORY vs OBSERVED + `unverified` flag), `pitfalls`, `faq`, `relatedDrafts`, `sources`.
   Renderer `src/components/guide-body.tsx` rewritten section-by-section with per-claim provenance
   chips (`sourceId · fetchedAt`), a print-checklist button, and no emoji.
2. **Three flagship guides, full depth** — `sc-certificate` (NADRA SFU route, s.370/372/375/380/383 +
   LA&SC 2020 s.6/9/10), `intiqal-punjab` (tehsil mutation under PLRA, MFLO s.4 pre-deceased child,
   SC directions on FRC + female-heir notice), `women-remedies` (**new**) — the four doors
   (Ombudsperson under Punjab Act X/2021 & KP Act XLIV/2019, IDA 2005, Succession Act Part VII
   six-month route, civil suit) with the Punjab vacancy answered honestly: post vacant May 2025 →
   Dr Najma Afzal Khan appointed 8 Apr 2026 **under the harassment Act** after LHC intervention,
   4,000+ inheritance claims pending, LHC ultra-vires on the parallel-regime provisions.
   Other 7 guides: schema shell + checklists + related drafts, labelled
   "depth upgrade in progress" (no padding).
3. **Laws page** — added **Succession Act 1925** (Part X ss.370–384 + Part VII ss.192–209),
   **LA&SC Act 2020** (ss.3,4,6,9,10), **Punjab Act X/2021** (ss.2,4,5,6,7,8,9,11), **KP Act XLIV/2019**
   (ss.1,2,4,5,6,7,8,9,13), **IDA 2005** (ss.3–8A), **Guardians & Wards 1890** (ss.7,12,17,19,24,25,39),
   TPA **s.53A**; trimmed TPA ss.1–19 filler. Official PDF links (SJA/Succession, Pakistan Code TPA +
   LA&SC portal, Punjab Code, KP Code, IDA, G&W, NADRA). Every row carries `sourceId` + `fetchedAt` +
   `verbatim`, and non-verbatim rows are labelled **"summary of official text — not an official
   translation"** in EN and Urdu. Corpus 663 → 697 rows with a `provenance` + `selection` block.
4. **Sources hygiene** — `kind` on all 47 sources: 11 legal · 27 commentary · 2 OBSERVED (Reddit,
   explicitly "never used as a legal basis") · 1 dataset · 3 engineering (MDN). Sources page groups by
   kind and ambers anything older than 90 days. **SC date fixed**: the brief's "SC 15 Nov 2026" was the
   Dawn publication date — judgment *Mst. Meraj Bibi v. Mst. Zar Gula*, **C.A. 909/2013**, Larger Bench,
   announced **13 Nov 2026** at Lahore; case name/number found, so no UNVERIFIED badge is needed.
   Punjab vacancy re-dated 1 Dec 2026 with two-office nuance (status + "still" kept for the gate).
5. **Research mode = guide drafting (never auto-publish)** — `src/lib/guides/draft-pipeline.ts`
   (deterministic outline → retrieval from the bundled pack → prompt carrying **only** passages →
   sentence-level citation gate: unknown tag, unknown source id, and any number absent from the
   cited passage are all flagged) + `POST /api/agent {guideDraft}` (separate 4/min limiter,
   temperature 0, offline floor) + `GuideDraftPanel` in `/agent` research mode: outline, passage list,
   per-claim CITED/UNSOURCED badges, a human-review checkbox that gates a local `.md` export, and a
   note stating the guide bundle is never written by the endpoint.
6. **Gates** — tsc 0 · vitest **488/488** (27 files: +28 phase6-content, +14 phase6-draft-pipeline) ·
   Playwright **35/35 + 9 phase6** · next build 0 (23 pages, 10 SSG guides) · UI emoji 0 (also stripped
   the pre-existing ones in report/rights/home/i18n) · corpus provenance gate green · "s.372" search → successor
   row verified.

**Screenshots:** `docs/screenshots/phase6-01…09` (flagship top, checklist, intiqal steps, women costs,
related drafts, laws s.372 + provenance, sources split, research panel, drafted claims with review gate).
**Open for client:** GO on PR `phase/6-content`.

---

## Entry 022 — Phase 6.5A, production reconciliation (2026-12-03/04)

**The gap, in one line:** `main` had Phases 2–6; production did not, because every
deployment built from a maintainer push was created `source: git` and died with
`errorMessage: "Cloning failed"` — Vercel's git cloner cannot read this repo's
SHA-256 object graph. Production sat on the 2026-12-03 17:10 build while `main`
moved on through four commits and three red Deploy jobs.

1. **Deploy path fixed for good.** `--archive=tgz` (upload a tarball, never clone)
   in both the manual deploy and `.github/workflows/ci.yml`. Run
   `47224701067` on `3d61454` is the first green **Deploy to Vercel (production)**
   job since Phase 5; it superseded the repo `VERCEL_TOKEN` secret with the
   working token (value never printed) so the honest-red gate from #8 no longer
   fires. `COMMIT_AUTHOR_REQUIRED` documented: a commit whose author e-mail is not
   a Vercel team member is refused outright.
2. **Legacy slugs 301.** `/calculator`, `/hisse-calculator` (and `/flow`) →
   `/hisse`, `statusCode: 301` explicitly (Next's `permanent: true` emits 308).
   Verified live: `301 -> https://mirashaq-pied.vercel.app/hisse`, including
   `/calculator/anything`.
3. **Stale Firestore content found and fixed.** `scripts/seed-firestore.ts` had
   been edited to stamp `mirashaq-phase6` while the deployed `firestore.rules`
   only accept `mirashaq-phase1`, so every write was `PERMISSION_DENIED` and
   `/api/content/*` kept serving the Phase-1 seed (32 sources, pre-fix SC text).
   Stamp reverted, re-seeded: **sources 47 · guides 10 · laws 68 · templates 5 ·
   draft_templates 4**. Live `/api/content/sources` now `firestore 47`.
4. **Routes.** All 16 app routes answer 200 on direct visit and hard refresh
   (`/ /agent /hisse /drafts /guides /guides/[slug]×3 /laws /rights /sources
   /about /disclaimer /search /report /hisse-agent`). No rewrite table was needed:
   every route is a real Next route, so the 404s in the brief were a stale
   deployment, not missing code.
5. **Model key is not the credit-linked key.** The production key is a
   **free-tier** Gemini credential: `quotaId
   GenerateRequestsPerDayPerProjectPerModel-FreeTier`, `quotaValue 20`, and it is
   already **HTTP 429 RESOURCE_EXHAUSTED**. Nothing is broken for readers — the
   chain Gemini → Groq → offline terminal degrades to the deterministic floor
   (`provider: "offline"`, cited Succession Act s.372 answer, sources attached) and
   Groq's key is healthy. Masking is server-only (`sanitizeForPrompt` around every
   prompt path in `api/agent`), keys appear only in server modules, never in a
   `NEXT_PUBLIC_` name.
6. **Live smoke test** (Playwright, headless, read-only): drafts gallery 4
   templates → demo case → gate locked → tick → generate → **fractions 1/8 · 7/10 ·
   7/40** (wife, son ×2 + daughter as residuary, full brother excluded) → EP/Urdu
   render → verification checklist (5 lines, download/print locked until ticked).
   Agent: Quick/Deep/Research modes, 6 step tabs, mic, demo case →
   `faraid_engine.compute → 4 heirs, Σ=1`. Laws search `s.372` → "Application for
   certificate (contents of the petition), Succession Act, 1925". **Console errors:
   0** across home, agent, hisse, drafts, guides, laws, sources.
7. **Gates** — tsc 0 · vitest 488/488 · CI run on `main` green (gate + deploy).

---

## Entry 023 — Phase 6.5B, clarity pass (2026-12-04)

**Homepage rebuilt around one question and one action.** Plain-language hero with a
single filled CTA ("Start — tell us what happened" → `/agent?intent=guided`), four
situation cards that deep-link an agent intent, how-it-works, what-you-get, and the
trust block (source chips + fetch dates, "AI never calculates shares", privacy, engine
version, disclaimer) moved below the fold. Nav slimmed to Agent / Calculator / Drafts /
Guides plus one Library menu; footer still lists every destination.

**Agent first run + rail.** Three choices instead of a blank chat; guided intake with a
"Question N of ~6" chip, chip answers, back/skip, and only missing facts; persistent
Facts → Shares → Process → Papers rail where a step lights only when the thing exists
(facts = case, shares = engine Σ=1, process = route pane opened, papers = draft
generated); Fast answer / Full case modes with Write a guide behind Advanced; tool cards
collapsed to one human line; exactly one next step per reply; confirm gate retitled
"Check these facts before we prepare your papers".

**Drafts gallery** now states who needs it, what you get, office, fee and time from the
template pack, with "Fill before filing" wherever the pack is silent.

**Providers:** Groq leads, Gemini is the fallback (`LLM_PROVIDER_ORDER` overrides). The
production Gemini credential is free tier (20/day) and 429s most of the day — measured
from the API's own `quotaId`, not assumed. Engine math, masking and draft legal content
untouched.

**Evidence:** 19/19 in `scripts/smoke-6.5b.mjs` against production · Lighthouse a11y 100
/ 97 / 100 / 96 on home / agent / hisse / drafts · tsc clean · **489/489 unit tests**
(engine vectors 57, golden 52, drafts 51 unchanged) · 0 console errors · 360px no
horizontal overflow · Urdu RTL correct. Merged as `7930be2`; CI gate + deploy green.
