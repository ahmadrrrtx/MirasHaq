# Plan — Agent Product Deepening (sprint 4): workspace redesign + property-action engine

_Research-first plan (user: "get team to work, start research and create plan first"). Written 2026-12-02 after live web research (succession certificates, property-recovery litigation flow, Web Speech API). LC bar: act NAMES + fetched section numbers allowed only with sourceIds; 498 figures stay banned; limitation periods only from D1 corpus; every new string ships en + ur (Nastaliq)._

**Status: PLAN — awaiting build (Ledger 020 target).**

## 0. What the user asked (acceptance drivers)

1. **Succession question died as fallback** — "Succession certificate kaise banta hai?" → *"Mujhe is sawal ka sourced jawab nahi hai"* = demo-grade. Needs real, sourced content (root cause: no succession flow in corpus).
2. **Deep research**: how do I get my property rights back **from my brother** → plan the full **action + application flow** accordingly.
3. **Agent = its own workspace**: clicking Agent opens a dedicated page with a **sidebar** — chats, **Artifacts** (documents the agent creates — user opens them from there), resources; **programmatic scroll** (auto-pin to latest, like other AIs).
4. **Think selector: replace emojis with designed icons** (⚡ 🔍 📚 → SVG, careful design).
5. **Mic broken** — *"Mic se sunai nahi diya — file ya typing try karein"* on the live site.
6. **Hisse Calculator → separate agent page**: user picks an option → agent asks questions step by step → checks laws → produces a **document** (not a plan-chat): hissa calculated, next steps, ready drafts — "ready to fight assets" for people who don't know property. Separate from the main agent because most users don't know property/their rights.
7. **Language, most important**: all new content **translated into Urdu** (real Nastaliq — not Roman Urdu); language options; **no English-only strings**; EN mode must answer in English, UR mode in اردو.
8. **Content quality**: many lines repeat (disclaimers/fallbacks stacked) → rewrite copy, dedupe.
9. Team assembles → research → plan (this doc) → then build main agent + app as separate pages.

## 1. Research findings (fetched 2026-12-02 → sources.json)

| # | Finding | Source (→ knowledge/sources.json) |
|---|---|---|
| R1 | **NADRA route (Punjab)**: Letters of Administration & Succession Certificates Act IX of 2021 + Amendment 2025 ("or a civil court" added, s.10 bar removed). Uncontested cases: apply at a Succession Facilitation Unit; docs = death certificate, deceased CNIC cancellation, FRC, heir list + CNICs, asset details, **Schedule-I letter of authorisation attested by Oath Commissioner** (typed, not handwritten); public notice (portal + 1 English + 1 Urdu daily); **14 days to object**; all heirs biometric (Pak ID app for abroad); issued ~14 days after publication. Fees: **Rs 10,000** (< Rs 100k assets) / **Rs 20,000** (≥ Rs 100k, + Rs 2,000 where applicable); duplicate Rs 5,000. One heir must appear in person (Punjab/ICT/KP; lawyer allowed only Sindh/Balochistan). | src-nadra-succession (nadra.gov.pk), src-pakera-succession (pakera.pk) |
| R2 | **Contested / minor heir / factual controversy** → NADRA declines (Decline Certificate) → **court under Succession Act, 1925**; since 2025 amendment heirs may also file in civil court directly. Court route: **s.371** District Judge jurisdiction (deceased's ordinary residence, or where property found) · **s.372** petition contents (time of death, residence, family/near relatives, right claimed, absence of impediment, debts & securities; verified like a plaint) · **s.373** hearing + notice + publication · **s.375** bond/surety · **s.379** court fee deposit (Court Fees Act) · **s.384** appeal to High Court. Bank balances/securities need Succession Certificate; land/registry needs Letter of Administration + **separate mutation (intiqal)**. | src-legallawfirm-succession (legallawfirm.pk), src-lexform-succession (lex-form.com) |
| R3 | **Recovery staged flow (brother refuses)**: ① gather record — FRC + fard/intiqal from Patwari/Arazi Record Centre + death cert + title docs ② confirm heirs/shares (succession cert or written family settlement) ③ **written demand → legal notice by advocate** (typical 15–30 days to respond; creates record of refusal) ④ if refused → **civil suit where the property sits**: declaration + partition + possession (+ cancellation of fraudulent gift/sale deed) with **temporary injunction Order 39 R.1–2 CPC** filed alongside to freeze the property ⑤ evidence → preliminary decree → commissioner/survey → final decree ⑥ **execution petition → mutation** in revenue/society record; mesne profits (occupation rent) claimable. | src-qanoon-property-recovery (qanoongroup.com), src-azamch-remedies (azamchadv.com), src-frasat-disputes (frasatpartners.com), src-hassan-women-property (advocatehassan.com) |
| R4 | **Doctrines to teach (sourced)**: ownership devolves at death automatically — mutation only *reflects* it · one co-heir in possession = **constructive possession for ALL heirs** (defeats "adverse possession" claims vs. absent/sisters) · a sale by one heir binds **only his share** · Partition Act 1893 + **Punjab Partition of Immovable Property Act 2012** · Specific Relief Act 1877 (s.42 declaration, s.54 permanent injunction) · CPC 1908 s.9 jurisdiction · West Pakistan Land Revenue Act 1967 (mutation) · suit filed at District Court where property is located · realistic timeline: injunction 1–4 weeks, district suit 3–7 years (source-attributed, not a promise). | same as R3 (+ src-mahlegal-disputes) |
| R5 | **Mic (Web Speech API)**: error codes `not-allowed` (permission/policy), **`language-not-supported`** ← we send `en-PK`/`ur-PK`, tags **not in Chrome's supported list** (no official list exists; PK tags are the prime suspect for the user's error), `service-not-allowed`, `no-speech`, `network`, `audio-capture`. Firefox has **no** SpeechRecognition; Safari/iOS ≥14.5 via `webkit` + HTTPS ✓ + user gesture ✓ (we have both). Best practice: explicit BCP-47 with **fallback chain**, per-error friendly messages, feature-detect before start, `interimResults`, Chrome auto-stops on silence (restart on `end`). | src-mdn-speech (MDN Using Web Speech API), src-mdn-speech-errors (MDN error codes), src-speech-support-matrix (textintoaudio support table) |
| R6 | **Content/i18n rules**: locale wins — `en` → English replies (even if user types Roman Urdu), `ur` → **proper اردو (Nastaliq)**, Roman Urdu only ever as user-echo. Disclaimer policy: **once per surface** (page footer OR composer, never both + banner + every bubble). Fallback replies get ≥3 rotating variants (no identical lines). All new UI strings ship `en` + `ur` key pairs. | (product decision from user feedback + prior chatbot UX research v2.6) |
| R7 | **Artifacts/workspace pattern** (synthesis of prior UX research orbix/parallelhq/Clutch + ChatGPT/Claude canvas conventions): left nav = conversations + artifact list + resources; document opens in a right drawer/panel with copy/download; artifacts persist independently of chat threads (fresh chat ≠ lose documents). | prior research (v2.6), design synthesis |

## 2. Product design

### 2.1 Main Agent workspace (`/agent` v4 — same URL, new shell)
```
┌────────────┬──────────────────────────────┬─────────────────────┐
│ SIDEBAR    │ CHAT                         │ ARTIFACT DRAWER     │
│ · New chat │ · header (title, mode, ⌕)    │ (opens on click)    │
│ · Chats    │ · messages (auto-pin scroll) │ · paper doc view    │
│ · 📄 Artifacts (n)                       │ · Copy / Download   │
│ · 📚 Resources: Laws, Guides, Haqooq,    │ · meta + sources    │
│   Sources, Hisse Agent                   │ · Close             │
│ · disclaimer line (once)                 │                     │
└────────────┴──────────────────────────────┴─────────────────────┘
```
- **Sidebar** (collapsible; sheet on mobile): New chat, conversation list (localStorage `mirashaq:threads`, last 20 — restored on click, **but every fresh open still starts a new chat** per standing rule), **Artifacts list** (count badge), Resources links, single disclaimer line.
- **Artifacts**: every document the agent produces (`kind:'draft'`, hisse action docs, future kinds) is saved to localStorage `mirashaq:artifacts` (id, title, kind, body, missing, processNote, sources[], createdAt). Click → drawer viewer (paper styling, `[___]` highlight, Copy, Download .txt, delete). Survives fresh chats; cap 50 docs × 200 KB.
- **Programmatic scroll**: pin-to-bottom while `distanceFromBottom < 80px`; smooth-scroll on new messages, instant during streaming deltas; **↓ "latest" pill** when the user scrolls up mid-stream; welcome screen unchanged.
- **Think icons**: emoji replaced by inline SVG (no new deps): ⚡→ `IconBolt`, 🔍→ `IconLensDeep` (layered lens), 📚→ `IconResearch` (telescope/book+search). 16px, stroke 1.75, `currentColor`, brand teal when active; same tooltips/labels; also replace 📎 attach, ↻ new-chat, ✦ thinking marker with SVG twins. Unit test: mode labels contain no `Extended_Pictographic` codepoints.
- **Mic fix (R5)**: lang fallback chain `ur → ['ur-PK','ur-IN','ur']`, `en → ['en-PK','en-GB','en-US']`; on `language-not-supported` retry next tag automatically; error→message map in **i18n (Nastaliq for ur)**: `not-allowed` = mic permission steps (browser lock icon), `no-speech` = "kuch sunai nahi diya — dobara bol kar try karein", `network` = "internet check karein", Firefox/no-API = "is browser mein mic support nahi — file ya typing use karein"; `onend` auto-restart while user is speaking (Chrome silence-stop); keep file/typing fallback.

### 2.2 Hisse Agent — separate property-action page (`/hisse-agent`, nav item "Hisse Calculator" points here; classic engine stays at `/flow`)
A guided interview that ends in a **document**, not chat:
1. **Goal select** (big cards): "Mera hissa chahiye" · "Bhai/rishtedar ne rok rakha hai" · "Property bech di gayi" · "Qabza/possession chahiye" · "Sirf hissa nikalna hai (calculator)".
2. **Interview** (one question per step, chips + free text): province · property type (house/land/shop/plot) · who holds it now · death of owner (yes/no + when) · family roster (feeds the **existing deterministic faraid engine** for the share) · female/minor heir? · docs available (FRC/fard/mutation/registry/succession cert) · any notice sent? · violence/coercion? (routes to ombudsperson/1043 when relevant).
3. **Engine + laws pass**: faraid engine computes the share (never LLM math); statute search + new flows (R3) attach sourced steps; legal-aid block when woman/forced.
4. **Action Document generated** (LLM fill temp 0, structure from templates; missing → `[___]`): ① Aapka hissa (engine number) ② Step plan (R3 stages with sourced timeframes + which office/court) ③ Document checklist (FRC, death cert, CNICs, fard, originals…) ④ Ready drafts attached (legal notice / ombudsperson / plain application — existing kinds) ⑤ Helplines + sources + disclaimer. Saved as **Artifact** + doc-card in chat + Download.
5. Shares `/flow`'s graph-confirm path when user wants full calculator detail.

### 2.3 Content engine upgrades (fixes the "demo fallback")
- **+2 flows** in `knowledge/agent-flows.json` (trilingual steps, sourceIds):
  - `succession_certificate_punjab` — NADRA SFU route (R1) ↔ court route (R2); follow-ups: "FRC theek hai?", "Koi heir minor hai?" (minor → court automatically).
  - `property_recovery_cohair` — R3 stages; follow-ups: "Notice bheja hai?", "Property kab ki hai?" (limitation caution → "jaldi karein" + source).
- **+2 application kinds** in `knowledge/applications.json` (→ 5 total): `nadra_schedule1_authorization` (typed Schedule-I letter of authorisation/affidavit structure, oath-commissioner block, [___] slots) and `partition_demand_notice` (legal-notice variant: demand partition +15–30 day call + injunctive-relief warning; structure from R3/R4 sources).
- **detectApplication** gains triggers: `succession certificate / ناجا وراثت / schedule-i / letter of authorization` → new kinds; `partition notice / hissa demand / legal notice for share` → partition_demand_notice.
- **Succession Q must hit the flow**: `detectFlow` keyword set += succession/واراثتی سرٹیفکیٹ/naqal-i-hissa… (verify no clash with existing `succession_docs` anatomy).
- **sources.json +12** (R1/R2/R3/R5 sources — every id cited in §1 must resolve) → **32 total**; footer citation count stays truthful (count computed, not hardcoded — fix "20 sourced citations" copy to derive from sources.json length or say "sourced citations" without a number).

### 2.4 Language & copy pass (R6)
- Agent system prompt: **locale-driven output language** — `ur` → اردو Nastaliq (explicit "never Roman Urdu"), `en` → English (even if user types Roman); law names stay original.
- **Dedupe matrix**: disclaimers — page footer (global) OR composer (chat pages), exactly one per page; drafts carry their disclaimer in the doc card only; replies get ≤1 disclaimer sentence. Welcome/examples/fallback rewritten (no line reused across >1 surface); ≥3 rotating fallback variants keyed by conversation hash.
- Every new i18n key added **pairs** (en + ur) — parity test extended.

## 3. Team board

| Role | Owner (archive/agent.md) | Tasks this sprint |
|---|---|---|
| Research Lead | @research | ✅ done — R1–R7 (this doc) |
| Legal Content | @legal-editor | flows +2, applications +2, sources +8, detect triggers, LC self-check (numbers only with sourceIds, 498 ban) |
| Urdu Editor | @urdu | Nastaliq review of all new keys/steps/disclaimers; locale-rule wording in prompt |
| Design Lead | @design | agent workspace layout, artifact drawer, SVG icon set (bolt/lens/telescope/paperclip/refresh), scroll pill, hisse-agent step UI |
| Frontend | @frontend | /agent v4 shell (sidebar+artifacts+scroll+icons+mic fix), /hisse-agent interview→doc, i18n wiring |
| Backend | @backend | detectApplication/detectFlow additions, draft kinds, done-event artifact payload (draft already carries body — client persists), prompt locale rules |
| QA / Gates | @qa | new unit tests (flows, applications×5, icon-no-emoji, i18n parity, mic error map), full gate run, smokes |
| Release | @release | Ledger 020, commit+push, **CLI redeploy** (proven path; Git-integration still blocked by author rule) |

## 4. Build order (each step ends gates-green)

1. **Knowledge**: sources +8 → flows +2 → applications +2 (+detect triggers) → `tests/unit` extend (applications ×5 kinds; new `flows-actions.test.ts`: trilingual steps, sourceIds resolve, no unsourced digits/sections, no '498') → legal-gate.
2. **i18n + prompt**: new key pairs (sidebar, artifacts, mic errors ×2 lang, hisse-agent steps ×2 lang, scroll pill, doc actions); locale-language rule in agent prompt; disclaimer dedupe matrix + fallback rotation → agent-stream tests still green.
3. **Icons + mic (standalone, low risk)**: SVG components + lang-chain mic rewrite + i18n error map → unit test (no emoji in mode labels; mic error keys present en/ur).
4. **/agent v4**: sidebar shell, threads+artifacts stores, drawer viewer, scroll pinning/pill, wire artifact persistence on `done{kind:'draft'}` → smokes (fresh chat kept, artifact survives new chat, download works).
5. **/hisse-agent**: step machine, engine wiring, action-doc generator (template + temp-0 fill + deterministic fallback), artifact save, nav update ("Hisse Calculator" → `/hisse-agent`, classic `/flow` linked inside) → smoke: full interview produces doc with engine share + sourced steps + drafts.
6. **Succession/recovery smokes**: "Succession certificate kaise banta hai?" → flow found, NADRA steps + sources (no fallback); "Bhai hissa nahi de raha" → R3 stages + follow-ups.
7. **Full gates** (vitest/tsc/lint/build/legal) → **Ledger 020** → push → **CLI redeploy** (upload copy path) → live smokes on mirashaq-pied.vercel.app → present.

## 5. Acceptance criteria

- [ ] Succession question → sourced flow answer (NADRA + court routes, fees, 14-day notice) — never "no sourced answer".
- [ ] "Brother refuses" → staged recovery plan + legal-notice draft + injunction warning, all sourced.
- [ ] /agent opens a workspace: sidebar (chats/artifacts/resources), auto-scroll with pill, artifact drawer with copy/download; fresh chat per open preserved.
- [ ] Think selector uses designed SVG icons — no emoji on composer controls (test-enforced).
- [ ] Mic: works on Chrome/Safari-en with fallback chain; every failure mode shows a clear **Nastaliq/English** message (no more bare Roman line); Firefox → file/typing guidance.
- [ ] /hisse-agent: goal → interview → engine share → **Action Document** artifact (share, steps, checklist, drafts, sources, disclaimer).
- [ ] EN mode answers English; UR mode answers اردو (Nastaliq); all new strings have en+ur pairs; disclaimers appear once per surface; no repeated lines across copy.
- [ ] Gates green; Ledger 020; live redeploy + smokes.

## 6. Never-cut (standing)

LC/source tests · disclaimers (once per surface) · 498 ban · no invented section numbers/dates/fees (fees/sections only as sourced above) · offline fallback chain · security-gate (no dangerouslySetInnerHTML) · no API keys client-side · fresh chat per agent open · Vertex stays abandoned · GitHub repo stays private.
