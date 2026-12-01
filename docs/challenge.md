# Challenge Alignment & Submission Playbook — Waris
**Version** 0.9 · 1 Dec 2026 · **Review:** Hackathon Judge lens ✓ · Product Strategist ✓ · PK Market Researcher ✓ · Innovation Researcher ✓

## 1. Judging criteria mapping (from official brief)

| Criterion (weight in brief) | How Waris scores | Evidence for judges |
|---|---|---|
| **Idea & Uniqueness** (originality earns extra points) | No in-event direct competitor (1 Dec sweep of ~24 repos); partials own only a slice (NADRA chatbot = checklists; faraid apps = math; QanoonDost = general law). SC judgment 15 Nov 2026 = fresh news hook nobody has shipped against | PRD §8; research/04; monitor command for late entries |
| **End-to-End Functionality** | Full journey: intake → shares → route → per-asset checklists → rights flags → export. Not a widget | PRD FR-1..12 |
| **UI/UX** | Roman-Urdu-first, one-decision-per-screen, evidence chips, bereavement-appropriate tone | design-spec |
| **Shippability** (deployed + working DB/backend) | Vercel production URL + Firestore (rules-tested) + saved cases; engine version stamped | architecture §5, database |
| **Use of Agents** (agents must do core work; more types ≠ more points) | Agents do: messy voice/text intake → structured graph; per-section sourced explanations; dialog. **Rules do math** — and we *say why* on stage (correctness > theatre) | TRD TR-1/2/8 |
| **Google Cloud credits (mandatory)** | Tonight's $5 burn: Vertex smoke + Cloud Run sidecar + screenshots; daily GDP credit links redeemed + proof attached | research/03 §D |

## 2. Awards strategy
- **Best Local Solution — primary claim:** NADRA/PLRA/Punjab-KPK statutes, ombudsperson machinery, Urdu copy — unexportable.
- **Best Accessibility & Inclusion — secondary (do not headline):** voice-first + low-literacy + RTL; Rahbar headlines accessibility for tax — we coexist without collision (different domain).
- Demo video: include the 60s script (design-spec §8) + 15s offline-mode proof + sources scroll.

## 3. Differentiation table (for judges & for us)

| Alternative a judge may name | What they do | What we do differently |
|---|---|---|
| NADRA "ID" chatbot (11 Nov 2026) | Which papers for a NADRA certificate | Full journey: share engine, intiqal vs society vs bank routing, rights flags, per-province matrix, sourced reports, voice |
| faraid.net / Play Store calculators (**late sweep 1 Dec: Vrasat — maslak-aware, updated 30 Nov 2026; Mirath+ — Hanafi math, updated 6 Oct 2026**) | Share math only — often non-PK, no statutory journey | PK process + documents + courts + ombudsperson + citations + per-province matrix |
| QanoonDost | General legal rights explorer | Estate-specific deterministic journey |
| Overseas-offer checkers (VISA-SCH, ScamShield…) | Different problem (jobs) | — (adjacent event space, not our lane) |
| A lawyer (status quo) | Paid, opaque, months | Free, transparent sources, minutes — and we *route to* lawyer/ombudsperson when contested |

## 4. Risk register

| Risk | L | I | Mitigation |
|---|---|---|---|
| Late submission copies this space (2–4 Dec) | M | M | Monitor daily; our moat = engine tests + sources + polish, not the idea alone |
| Faraid engine bug on stage | L | H | 30+ vectors green; oracle cross-check; demo uses seeded textbook case |
| Venue wifi kills LLM keys | M | H | Offline terminal mode (core unaffected); demonstrate deliberately |
| Urdu TTS missing on demo laptop | H | M | Preload/check voices morning-of; text-first report; Edge ur-PK-UzmaNeural fallback |
| Counsel flags disclaimer wording | M | M | Legal corpus §F checklist pre-4 Dec; conservative copy already |
| Vercel Hobby non-commercial challenged | L | L | Event = non-commercial; post-event plan Pro/Cloudflare (noted) |
| Firestore quota spike during live Q&A | L | M | Rate limits + client draft fallback |
| "Why not just chat with Gemini?" judge question | M | H | Answer: deterministic engine + cited sources + offline + journey routing — run the chaos demo |

## 5. The three mandatory answers (writeup-ready)

**Why use this instead of alternatives?**
Alternatives are slices: NADRA's chatbot answers one office's paperwork question; calculators do math with no process; lawyers cost money and months; Reddit gives conflicting answers (we linked three wrong ones). Waris is the only end-to-end, sourced, voice-first journey across NADRA, PLRA, banks, societies, courts and the ombudsperson — for Pakistan's actual statutes and provinces.

**Why is it worth building?**
10,000+ inheritance cases filed in Punjab since 2021 with 4,000+ pending while the ombudsperson office sat vacant; KP restored Rs4.10B to women in one year — the state is already spending treasure on this failure. Families currently pay Rs150k society fees in confusion and wait 8 months on court dates. A 3-day-buildable agent turns days of counter-hopping into a 10-minute sourced plan, and it has post-event life (diaspora PoA flows, notary partnerships).

**Why hard to replicate with a basic AI wrapper?**
(1) A **unit-tested deterministic faraid engine** (30+ edge vectors, oracle cross-check) — LLMs hallucinate aul/radd/hijab. (2) A **province × asset × dispute routing matrix** reconciling *conflicting official sources* (PLRA says no succession certificate for land mutation; general guides say yes — we show both with a resolution rule). (3) **Rights rules keyed to the SC's 15 Nov 2026 orders** + provincial ombudsperson statutes with exact timelines. (4) A **source-date trust layer** on every card. (5) **Provider-chain + offline terminal** so the core never depends on any vendor. A wrapper can chat; it cannot ship this.

## 6. Submission checklist (due Fri 4 Dec 11:59 PM PKT)
- [ ] Registered (today!) + team of 1–4 confirmed
- [ ] GitHub repo public: README (story, screenshots, architecture), LICENSE, NOTICE (islamic-utils MIT), tests green
- [ ] Deployed URL (Vercel) + Firestore live (save/load case works)
- [ ] **Credits proof:** daily GDP credit redemption screenshots + tonight's Vertex/Cloud Run $5 usage screenshots
- [ ] Demo video ≤ brief's limit (60s flow + offline proof)
- [ ] Name + description text (Local award wording ready)
- [ ] Discord presence ([discord.gg/8W7rdYmkh](https://discord.gg/8W7rdYmkh)) — watch for schedule changes
- [ ] Disclaimers visible; gitleaks clean; keys rotated
- [ ] Late-competitor sweep run morning of submission (command in README)

## 7. 72-hour arc (milestone level)
- **Tonight (1 Dec):** register; engine port + vectors; provider chain; **$5 GCP burn before 5 AM**; M0 demo (report renders).
- **2–3 Dec:** intake voice, journey polish, flags, exports, a11y pass, video, chaos test.
- **4 Dec:** freeze noon; final sweeps; submit by 11:59 PM PKT (submit by 9 PM — not 11:58).
- **5 Dec:** rest + Q&A prep; **6 Dec:** live judging with design-spec §8 script.
