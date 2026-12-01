# PRD — Waris (working name)
**Version** 0.9 · 1 Dec 2026 · **Team review:** Product Strategist ✓ · PK Market Researcher ✓ · Lawyers (pending counsel sign-off §F of legal corpus) ✓-with-open-questions · Designer ✓ (see design-spec) · Judge lens ✓ (challenge.md)

## 1. Problem statement
When a Pakistani dies, the surviving family must navigate a multi-office process (NADRA → revenue → banks/societies → possibly court) to claim what Islamic law and Pakistani statute already give them. Users currently learn this process from Reddit threads, counter clerks, and paid lawyers — with **wrong share math circulating publicly**, **Rs150k surprise fees**, **8-month court stalls**, and **systematic omission of daughters/widows** that the Supreme Court had to address by judgment on 15 Nov 2026.

## 2. Product vision
**The single guide that walks a family from death to done:** who the heirs are → what each share is (deterministic, sourced) → which document each asset needs → which office, which papers, which fee → what to do when someone is being deprived — in Roman Urdu/Urdu, voice-friendly, every claim dated and cited.

## 3. Personas (evidence-linked)

| Persona | Need | Evidence |
|---|---|---|
| **P1 · The executor son/daughter** (25–45, urban, manages everything) | A map: sequence, documents, fees, per-asset routes | r/pakistan #4, #13; r/karachi #10 |
| **P2 · The widow/daughter at risk of omission** (any age, low-literacy possible) | Know her share, her rights, the ombudsperson route, in plain language | SC 15 Nov 2026; Punjab 4,000 pending; threads #1–#3 |
| **P3 · The overseas heir** (Gulf/UK/Canada) | PoA chain, NICOP vs CNIC, Pak ID biometrics, per-province certificates, remote coordination | threads #6, #12, #13 |
| **P4 · The low-literacy/voice-only user** | Speak in Roman Urdu → get checklist read back | bytesforall/DRM accessibility evidence; voice-first peers (SahulatAI, Sarkari Form Dost) |

## 4. Goals / non-goals
**Goals (3-day buildathon scope):** end-to-end guided journey for Muslim estates in **ICT + Punjab + KPK** (statute-verified); deterministic share engine with source cards; asset→document routing; NADRA/court/intiqal decision tree; women's-rights protection checks; Roman Urdu + English; deployed on Vercel with Firestore; demo-ready in 60s.
**Non-goals:** filing on user's behalf; non-Muslim personal law (v1); court e-filing; payments; PLRA/NADRA API integration (none exist); accounting/valuation of estate (user enters values); production support SLAs.

## 5. User stories & functional requirements

**FR-1 Intake:** User describes the deceased + survivors by voice or text (Roman Urdu/Urdu/English). System builds a structured heir graph (spouse(s), sons, daughters, parents, grandparents, siblings full/paternal/maternal, grandchildren via predeceased child, others).
**FR-2 Estate input:** Gross value, debts, funeral costs, optional wasiyyah (≤1/3 cap enforced), asset list with type tags (bank/land/society/business/vehicle/prize bonds).
**FR-3 Share engine (deterministic):** Computes per-heir fractions/amounts with hijab, aul, radd, umariyyatain, mushtarakah, akdariyyah; shows work (which rule fired). LLM never computes.
**FR-4 Route decision:** Given heirs + assets + dispute status + minors → outputs: NADRA route eligible? (all agree, no minor, no dispute, province covered) / court / per-asset: SC vs intiqal vs society transfer vs LoA. Province matrix from `04-legal-corpus.md`.
**FR-5 Document checklists:** Per-route, per-province, per-asset: exact papers (death cert, CNIC cancellation, FRC, heirs' CNICs, Schedule-I, asset proofs, embassy PoA for abroad…), fees, timelines (14-day notice, 15/60/7 ombudsperson cadence).
**FR-6 Rights-protection checks (amber/red flags):** daughter/sister/widow missing from entered heirs vs FRC expectation; "share waived" prompts → explain SC notice requirements + voluntary-waiver cautions; ombudsperson availability by province; rent-recovery pointer (Punjab s.8).
**FR-7 Sourced report:** Every card shows source + fetch date; conflicts shown with resolution rule; offline/amber items name the exact offline step (call NADRA 051-111-786-100, visit ARC…).
**FR-8 Share/export:** Save case (Firestore, anonymous), print/PDF client-side, copy summary text for WhatsApp (common PK workflow).
**FR-9 Voice:** STT intake (Groq whisper + Web Speech), TTS read-back of report (ur-PK with fallback). Text always available.
**FR-10 Provider resilience:** Gemini → Groq → Cerebras → OpenRouter → offline; `servedBy` visible in debug.
**FR-11 Demo mode:** Seeded fictional family (labelled fictional) producing a full report in ≤3 clicks for live judging.
**FR-12 Explainability:** "Why?" popover on every share/route/flag → statute/section/news citation.

## 6. Success metrics (event + after)
- **Event:** shortlist top 10; judges complete demo flow <90s; zero LLM-blocked core flows; credits-proof attached.
- **Product (post):** time-to-first-correct-report <10 min vs status quo (days); % reports containing ≥3 citations; self-reported "knew my next step" ≥80%.

## 7. Acceptance criteria (v1 demo)
- [ ] Given 1 wife + 2 sons + 1 daughter + both parents alive, deceased male, Rs10M net: engine outputs textbook shares with rule names; matches oracle tests 100%.
- [ ] Punjab land + bank account + society flat → three different document rows (intiqal / SC / society) with sources.
- [ ] Missing daughter flag fires with SC-judgment citation + ombudsperson route (Punjab card shows vacancy caveat).
- [ ] Overseas brother → embassy PoA chain card + Pak ID biometric note.
- [ ] Kill all API keys → report still renders from engine + bundled JSON (offline mode).
- [ ] Every claim card has source URL + date; disclaimer visible on export.

## 8. Awards positioning
- **Best Local Solution (primary):** NADRA/PLRA/SC/Punjab-KPK statutes — unexportable PK process.
- **Accessibility & Inclusion (secondary):** voice-first + plain Roman Urdu + low-literacy design — *not* claimed primary (Rahbar collision).
- Theme fit: rebuilding an existing bureaucratic process with agents (brief's exact ask).

## 9. Dependencies & risks
Engine port (islamic-utils MIT) + own test suite; counsel sign-off on disclaimers (open questions in legal corpus §F); Urdu TTS voice-pack risk (design-spec mitigation); Vercel Hobby non-commercial (post-event note); late competitor submissions (monitor command in main README).
