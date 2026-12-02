# Plan — "Agent for claiming property" + ready-to-send applications (sprint 3)

_Research-first plan (user: "research plan and then implement with team"). Written 2026-12-02 after live web research. LC bar: act NAMES and helplines ship with fetched sources; section numbers only from D1 corpus or already-sourced knowledge; 498 figures stay banned until official text._

**Status: DONE — shipped as Ledger 019 (drafts live, legal-aid brain, fresh chat, chooser fixed, gates 282/282).**

## 1. Research findings (fetched this sprint, citations → sources.json)

| # | Finding | Source |
|---|---|---|
| R1 | **Punjab Women's Helpline 1043** (Women Development/PCSW, 24/7 — property & inheritance) | Daily Pakistan 12 Jul 2023 + qanoonidastak.com.pk |
| R2 | **MoHR helpline 1099** — women property issues, legal assistance referral | qanoonidastak (cites MoHR page) + graana blog |
| R3 | **AGHS Legal Aid Cell 0800-00123** — free legal help for women | stopharassmentnow.org |
| R4 | **FOSPAH (Islamabad)**: complaints.fospah.gov.pk · 0344-4367367 · 051-9218845 · complaints@fospah.gov.pk — free, 60-day aim, works even while court case pending | pakera.pk (fetched 28 Oct 2026-style page) |
| R5 | **KP Ombudsperson** Secretariat Peshawar **091-9212308** — 5-step complaint, no fee/no lawyer; s.4(1): anyone/NGO may file for her | pakera.pk KP page (Dec 2026) |
| R6 | **Complaint structure (official)**: plain paper + copy of CNIC + affidavit (veracity + not subjudice); format "not strictly laid down"; no court fee; counsel optional | **ombudsmanpunjab.gov.pk/how_we_do** (official) |
| R7 | Complaint content: name, CNIC, property (khasra/address+district), who holds it, since how, how kept out; attach copies never originals; proofs = fard/registry/mutation/succession cert | pakera KP + FOSPAH pages |
| R8 | **SC 1 Jul 2026**: full-court ruling overturning pre-1955 judgments denying women full shares — binding on lower courts; HRCP/Women Lawyers Assoc./Pakistan Bar Council responded with aid offers | lifeinpakistan.net |
| R9 | Applicable-law names (no sections): Muslim Personal Law Shariat Application Act 1962, Partition Act 1893, MFLO 1961 | qanoonidastak + graana |

## 2. Team board

| Role | Task | Acceptance |
|---|---|---|
| Researchers | ✅ R1–R9 fetched (above) | sources.json entries with url+fetchedAt today |
| Legal Counsel | applications.json structure = R6/R7 only; legal-aid rows carry sourceIds; no498 numbers; disclaimers | tests/unit/applications.test.ts green |
| Agent engineer | draft path in /api/agent: intent → template+facts → LLM fill (temp0) → deterministic fallback; legal-aid context injection | live smoke: draft kind event + offline template |
| Chat UX | fresh chat on every /agent open; document card (Copy + Download .txt + missing-slot highlight); streaming caret; pin-to-bottom scroll | demo path works |
| Platform | language chooser appears fast (splash-flag open + 1.4s fallback); warm all routes after server start | chooser < 2s after hydration |
| QA | tests + gates + Ledger 019 | 272+ green |

## 3. Build order
1. sources.json + legal-aid.json + applications.json (3 templates: ombudsperson_complaint · legal_notice · plain_application)
2. detectApplication/detectLegalAid + draft generation lib (deterministic fill + LLM polish)
3. /api/agent wiring (stream done {kind:'draft'} + non-stream JSON) + [LEGAL AID] context block
4. /agent: fresh chat, draft document card, caret, scroll pin; i18n ×2
5. chooser timing fix + route warm-up
6. tests → gates → smokes → Ledger 019 → push
