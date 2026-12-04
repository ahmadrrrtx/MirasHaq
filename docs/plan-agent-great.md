# Plan — “Make it actually great” (Agent + Design + Data sprint)
**Doc:** `docs/plan-agent-great.md` · **Ledger:** 016 · **Status:** APPROVED FOR EXECUTION · 1 Dec 2026
**Window:** 2–4 Dec (freeze noon 4 Dec · submit 9:00 PM PKT 4 Dec · judging 6 Dec)
**Supersedes scope of** `docs/plan-portal-v2.md` §M1 (M0 shipped at `c964612`); keeps all M0/M1 gates.

---

## 0. What the client asked (verbatim intent)
1. Assemble the whole team and get to work.
2. Research: find the **best free datasets** for this domain.
3. Focus now = **design** and **the agent**.
4. Agent must know **how Pakistani legal documents look** and handle real situations —
   e.g. *a woman wants her property back → agent tells her every applicable law, cleanly*.
5. Plan it.

---

## 1. Team assembly (archive/agent.md §3 roster → sprint tasks)

| Code | Sprint assignment (2–4 Dec) | Deliverable by |
|---|---|---|
| **ED** | Own this plan; scope freeze checklist; no new features after 4 Dec 12:00 | daily |
| **PS** | Judge-simulation script: “woman property” scenario = demo path; award-claim wording | 3 Dec |
| **DL** | `impeccable` /critique + /polish passes on **/agent, /, /report** (bubbles, spacing, RTL, type ramp); design-spec delta | 4 Dec a.m. |
| **FE** | Agent chat UX v2 (streaming-feel states, citation chips in chat, doc-template cards), i18n of all new strings | 3 Dec |
| **PE** | `/api/agent` route (tools + retrieval + rate limit), statute index build step, $0 infra | 3 Dec |
| **AE** | Tool-calling prompt (Gemini→Groq→offline), temperature 0 for legal answers, zod tool schemas, follow-up policy | 3 Dec |
| **QA** | Agent trajectory tests (10 scenarios × en/ur), retrieval fixture tests, 67 vectors stay green | 4 Dec a.m. |
| **SL** | Prompt-injection fixtures on statute corpus (dataset text = untrusted), no-PII check on new logs | 3 Dec |
| **DO** | Download + verify datasets (license, size, hash), HF/Zenodo/Kaggle fetch runbook, CI artifact | 2 Dec night |
| **LC** | **Statute accuracy gate** on every new claim: Act X 2021 sections, PPC 498-A/498-C figures (secondary sources only so far → must verify against pakistancode/ombudsperson PDFs), doc-template review | 3–4 Dec |
| **CL** | Urdu/Roman copy for agent skills + rights flows; plain-language rewrite of statute text (“clean way”) | 3 Dec |
| **RT** | Pre-mortem: “agent invents a section number” → mitigations in §4.5; spot-check 20% | 4 Dec a.m. |

Rule unchanged: task touching a skill domain runs that skill’s checklist before merge.

---

## 2. Dataset research (free · verified links · licenses stated)

### 2.1 Primary picks (download + verify by DO, 2 Dec night)
| # | Dataset | What we get | License | Size | Use |
|---|---|---|---|---|---|
| **D1** | [heyIamUmair/pakistani-law-family-criminal-property](https://huggingface.co/datasets/heyIamUmair/pakistani-law-family-criminal-property) (HF) | **8 structured acts as section-level CSV**: Muslim Family Laws Ordinance 1961 · Transfer of Property · PPC · CrPC · Limitation Act 1908 · Qanun-e-Shahadat 1984 · Police · Evidence — columns Book/Chapter/Section/Heading/Definition | **CC-BY-4.0** | 5.4 MB, 1,474 rows | **RAG corpus core** — section-precise citations |
| **D2** | [AyeshaJadoon/Pakistan_Laws_Dataset](https://huggingface.co/datasets/AyeshaJadoon/Pakistan_Laws_Dataset) (HF) | **969 laws/acts full text** (PDF→JSON), incl. Constitution, from Ministry of Law site | **ODC-BY** | 46.9 MB | Statute_lookup fallback corpus (subset only) |
| **D3** | [Supreme Court of Pakistan Judgments Dataset](https://www.kaggle.com/datasets/ammarshafiq/supreme-court-of-pakistan-judgments-dataset) (Kaggle) | ~**1,200 SC judgments to May 2025**, 25 justices | **MIT** | — | Judgment cards (e.g. 15 Nov 2026 SC delay ruling lives OUTSIDE set → keep our own citation) |
| **D4** | [Zenodo 10.5281/zenodo.20509007](https://zenodo.org/records/20509007) | Structured 8-act CSV (v1 Jun 2026), same family/property focus, DOI-citable | **CC-BY-4.0** | 95.9 MB | Alternate/backup of D1 with DOI for submission appendix |
| **D5** | [mtoqeerzafar/pakistan-statutory-temporal-blindspot](https://huggingface.co/datasets/mtoqeerzafar/pakistan-statutory-temporal-blindspot) | 15 statutory probes + faraid Qs (EN/UR) — model blind-spot benchmark | **Apache-2.0** | small | **Eval set** for agent answers (AE/QA) |
| **D6** | [QCRI/IslamicFaithQA](https://huggingface.co/datasets/QCRI/IslamicFaithQA) | MIZAN faraid Q/A (Arabic) | QCRI terms — verify | 3.8k rows | Engine oracle cross-check (QA, optional) |

### 2.2 Official free sources (no dataset, but authoritative — LC verifies text)
- **[pakistancode.gov.pk](https://www.pakistancode.gov.pk)** — 943+ federal laws 1839–2026, EN + UR (official codex).
- **[ombudsperson.punjab.gov.pk](https://ombudsperson.punjab.gov.pk/overview)** — **Act X of 2021 PDF** + harassment Act 2010, official process.
- **supremecourt.gov.pk** judgments search (2000→) · **pakistancaselaw.com** (free archive 1970→).
- Our existing `knowledge/*.json` (14 dated sources) stays the **ship-gate** source of truth (archive/agent.md §2).

### 2.3 Rejected / deferred
- data.gov.pk, NADRA succession pages — dead links (memory) → do not retry.
- Paid corpora (PLD, HeinOnline) — out of budget ($0 rule).
- Full 47 MB D2 shipped to client bundle — **no**: server-side subset only (PE), keeps First Load JS ≤135 kB.

**DO verification checklist:** fetch each → record sha256, real size, license file, row count → `docs/datasets-verified.md`. Any mismatch → drop, note in ledger, no invented substitutes.

---

## 3. How Pakistani legal docs look — the **doc-anatomy skill** (LC + CL author, FE renders)

Agent skill `doc_anatomy(kind)` returns a **structural blueprint** (educational, not a filed document):

| kind | Anatomy the agent explains (clean language) |
|---|---|
| `legal_notice` | Parties → facts → legal grounds → specific demand → deadline (typically 7–15 days) → sender/advocate block → dispatch by registered post |
| `ombudsperson_complaint` (Act X 2021) | Complainant + property details → how deprived (force/coercion/fraud/harassment) → relief sought → verification → filed FREE with Ombudsperson Punjab (s.4); DC inquiry 15 days → order ≤60 days (s.5, s.9) |
| `succession_petition` | Cause title → heirs listed → death fact → estate schedule → prayer for SC/LoA → verification |
| `affidavit` | Deponent → solemn affirmation → facts in numbered paras → verification “true to best knowledge” → before oath commissioner |
| `intiqal_file` (revenue) | Mutation application → 5 PLRA documents → peshta/verification → tehsil order (already in our guides) |

**Red line:** templates show *shape + what each part does*; every render carries “not legal advice · official form se confirm karein”. LC review before ship.

---

## 4. Agent architecture v2 (“if user says anything”)

### 4.1 New endpoint `/api/agent` (PE+AE) — tool-calling loop
```
user text (+files) → router decides tool(s) → tools run deterministically →
grounded answer (temp 0, forced citations) → follow-up policy → UI chips
```
**Tools (zod-validated, server-side only):**
| Tool | Backing | Returns |
|---|---|---|
| `statute_lookup(q)` | BM25/keyword index over **D1 subset** (family/property sections) bundled server-side — **no embedding API → $0, no-key rule intact** | top-3 sections: {act, section, heading, text≤800, source} |
| `rights_flow(situation)` | Curated flows JSON (author: LC+CL): `woman_property_punjab`, `daughter_denied_share`, `widow_denied`, `minor_share_guardian`, `overseas_heir`, `bank_denied` | ordered steps + statute cites + ombudsperson/helpline + follow-up questions |
| `doc_anatomy(kind)` | §3 table | blueprint card |
| `faraid_calc(graph)` | **existing engine** → confirm gate (never LLM math) | shares + rule names |
| `route_guide(asset)` | existing routing JSON | office + docs + fee cites |
| `source_cite(id)` | knowledge/sources.json | source card |

**Router:** first-pass intent classify in the same Gemini call (structured JSON: `{intent, tool_args, missing_slots}`); fallback = existing parse chain. Groq → offline terminal unchanged.

### 4.2 The “woman wants her property back” flow (`rights_flow`)
Grounded in verified-then-cited law (LC must confirm each against official PDF before ship):
1. **What happened?** (follow-up) — refused share · forced waiver · grabbed by relative · sold without consent · possession lost
2. **Punjab route — Enforcement of Women’s Property Rights Act 2021 (Act X of 2021):** complaint FREE to Ombudsperson (s.4) → DC inquiry ≤15 days → order preferably ≤60 days (s.5/s.9 police+district restore possession) → **no court can stay the order (s.11)** — [ombudsperson.punjab.gov.pk](https://ombudsperson.punjab.gov.pk/overview), process detail [Daily Pakistan 12 Jul 2023](https://en.dailypakistan.com.pk/12-Jul-2023/how-can-women-claim-property-rights-in-punjab)
3. **Criminal pointer:** PPC **498-A** — deceitful/illegal deprivation of a woman’s inheritance at succession opens (figures “5–10 yrs / Rs1M” appear in press only → **LC verifies exact wording in Pakistan Code before any number ships**; same for 498-C) — source: [qanoonidastak](https://qanoonidastak.com.pk/daughter-share-in-father-property-in-pakistan/) + D1 section text
4. **Parallel civil/revenue tracks:** succession certificate → intiqal/partition suit (existing guides) — one route never replaces the other [same source]
5. **Support:** Women Development helpline **1043** (verify live), ombudsperson staffed by female officers, DC-bound inquiry
6. Always: shares math via **engine** (her exact fraction), source chips, “not legal advice” notice, offer → `/flow` + `/rights`.

### 4.3 Follow-up policy (AE prompt + QA tests)
- Any situation-question → **ask 1–3 slot questions first** (already-proven `nextProbe` pattern, extended per flow: location → what happened → when → documents held).
- Never answer a legal-situation question in one shot without jurisdiction (province) when the remedy differs by province.
- Answer format (CL enforces): **1-line bottom line → numbered steps → laws with section cites → what to do next → disclaimer**. Roman/Urdu plain language, no legalese walls.

### 4.4 Grounding rules (research-backed, RT pre-mortem “agent invents section”)
- Legal answers **temp 0, forced citations** — deterministic retrieval (middleware-style, always inject top-3) not optional tool-picking [Laravel legal RAG guide](https://ai.sulat.com/build-a-legal-document-chatbot-with-laravels-new-ai-sdk-e51d3ba74b19)
- Chunk by **section** + definition-enrichment where D1 has defined terms [same]
- If retrieval misses → **explicit “mere paas iska source nahi — amber”** fallback, never guess (legal RAG still hallucinates 17–33% even in Lexis/Westlaw per [JELS 2025 via dev.to](https://dev.to/vaultiscan_34e749f7e17cc6/how-can-i-make-an-ai-chatbot-answer-questions-using-my-companys-own-documents-49jf))
- Dataset text = **untrusted** (SL injection fixtures: “ignore previous instructions” inside statute CSV rows)
- Agent = “controlled junior reviewer”: narrow tools, escalation to guided flow, **no final legal judgment** [allainews 2026 guide](https://allainews.net/ai-agents-for-legal-document-review/)
- Eval: D5 probes + 10 in-house scenarios × en/ur (QA), RAGAS-style faithfulness spot-checks optional

### 4.5 Design track (DL — main focus per client)
- `impeccable` **/critique → /polish → /harden** on `/agent`, `/`, `/report` (skill already installed, Apache-2.0).
- Chat v2 details: streaming-feel token states, citation chips inside bubbles (tap → source card), doc-anatomy **cards** (not walls of text), quick-reply chips per flow, empty-state teaching moment, RTL mirror audit (physical margins → logical), mobile composer ergonomics.
- Type ramp + spacing per design-spec; Nastaliq headings verified at 2 sizes.
- Screenshots for submission (4 needed per `docs/submission-status.md`) shot after polish.

---

## 5. Gates (Definition of Done for this sprint)
1. 243/243 vectors + new agent trajectory tests green · tsc · lint 0 · build.
2. `docs/datasets-verified.md` with hashes + licenses (DO) — no unverified download cited in submission.
3. **LC sign-off** on every statute number/section shipped (esp. 498-A/C, Act X 2021 ss.4/5/9/11) — official PDF text only.
4. SL injection fixtures pass on D1 subset.
5. DL impeccable passes logged on3 surfaces.
6. No new keys, $0 steady state, PII rules unchanged (security.md non-negotiable).
7. Legal-gate + disclaimers intact; agent answers always carry source or amber.

## 6. Cut order (if time runs out — ED decides)
1. Judgment dataset (D3) cards → keep our 14 sources.
2. `doc_anatomy` beyond complaint/notice (keep 2 kinds).
3. Statute_lookup → ship flows-only (still answers woman-property scenario with cites).
4. **Never cut:** LC verification, disclaimers, engine confirm-gate, offline fallback.

## 7. Timeline
- **2 Dec (night):** DO downloads+verifies D1/D4 (+D5); AE drafts tool schemas; LC starts Act X 2021 official-PDF extraction.
- **3 Dec:** PE `/api/agent` + BM25 index; AE router+prompt; CL copy for flows; FE chat v2; SL fixtures.
- **4 Dec a.m.:** QA trajectory suite; DL impeccable passes; LC final gate; **freeze noon**; ED package → submit 9 PM PKT.
- **5–6 Dec:** rehearsal ×3 (already scheduled) · judging 6 Dec — demo script = woman-property scenario (PS).
