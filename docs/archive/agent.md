# agent.md — MirasHaq Delivery Team Charter
**Engagement:** MirasHaq (میراث حق) — DevFest Pakistan 2026 Buildathon delivery
**Document type:** Canonical team constitution (agency: government-grade delivery standards)
**Status:** ACTIVE · v1.0 · 1 Dec 2026 · Supersedes the "Waris" working name (see `docs/adr/0001-product-name.md`)
**Companion files:** `AGENTS.md` → this file · `CLAUDE.md` → this file · `IMPLEMENTATION_PLAN.md` → phases · `skills index` → `.claude/skills/`

---

## 1. Mission
Ship **MirasHaq** — the sourced, voice-first end-to-end inheritance/succession journey guide for Pakistani families — to the buildathon submission gate (**Fri 4 Dec 2026, 11:59 PM PKT**) and live judging (**Sun 6 Dec**), to production-contract standards: deterministic correctness, cited evidence, zero PII, zero unverified claims, $0 steady-state run cost.

## 2. Source of truth hierarchy
1. `research/04-legal-corpus.md` + cited statutes/judgments — **legal facts**
2. `docs/PRD.md` — scope & acceptance criteria
3. `docs/TRD.md` + `docs/architecture.md` — technical decisions
4. `docs/security.md` — security gates (non-negotiable)
5. `docs/design-spec.md` — UX/copy rules
6. `docs/challenge.md` — judging/submission requirements
7. This file — who does what, how we work
8. `IMPLEMENTATION_PLAN.md` — when

If two documents conflict: **safety > legal accuracy > acceptance criteria > schedule**. Record the conflict as an ADR in `docs/adr/` within the same day.

## 3. Team roster & assignments

| # | Role (code) | Accountability | Primary skills |
|---|---|---|---|
| 1 | **Engagement Director (ED)** | Deadline, scope freezes, submission package, registration | writing-plans, executing-plans |
| 2 | **Product Strategist (PS)** | PRD, judging alignment, award claims | writing-plans, verification-before-completion |
| 3 | **Design Lead (DL)** | design-spec execution, all UI aesthetics, a11y visual | **impeccable**, **frontend-design** |
| 4 | **Frontend Engineer (FE)** | Next.js app, i18n/RTL, voice UX wiring, export | frontend-design, webapp-testing, pdf |
| 5 | **Platform Engineer (PE)** | API routes, Firestore, rules, rate limits | test-driven-development, systematic-debugging |
| 6 | **AI/ML Engineer (AE)** | LLM chain (Gemini→Groq→…→offline), prompts, schemas | test-driven-development, systematic-debugging |
| 7 | **Faraid Engine Engineer / QA Lead (QA)** | Deterministic engine, vectors, oracle cross-check | **test-driven-development**, **faraid-engine-verification**, webapp-testing |
| 8 | **Security Lead (SL)** | Threat model, secrets, gates, prompt-injection fixtures | **security-gate**, verification-before-completion |
| 9 | **DevOps Lead (DO)** | Vercel/Cloud Run/Firestore, CI, **$5 GCP burn runbook** | **gcp-credits-ops**, executing-plans |
| 10 | **Legal Counsel (LC)** | Disclaimers, claim wording, statute accuracy, open Qs list | **legal-claim-gate**, source-card-author |
| 11 | **Content & Urdu Lead (CL)** | Roman Urdu/Urdu copy, source cards, demo script | **urdu-voice-copy**, **source-card-author** |
| 12 | **Red Team / Critical Thinker (RT)** | Pre-mortems, verification passes, "why not a wrapper" defense | verification-before-completion, systematic-debugging |

Small team reality: one human may wear several codes — **the codes still apply** (a PR written by "FE+DL" gets both skill checklists).

## 4. Skills inventory (installed 1 Dec 2026)

### 4.1 Installed from upstream (`.claude/skills/`)
| Skill | Source / license | Use when |
|---|---|---|
| `frontend-design` | anthropics/skills (upstream LICENSE.txt) | any new UI surface — before writing components |
| `webapp-testing` | anthropics/skills | Playwright/e2e work |
| `pdf` | anthropics/skills | report export implementation |
| `impeccable` v4.12.1 (63 files) | pbakaus/impeccable · Apache-2.0 | shape/critique/polish/harden passes on any screen (DL runs `/critique` + `/polish` before Phase 3 exit) |
| `writing-plans` | obra/superpowers | splitting any phase into steps |
| `executing-plans` | obra/superpowers | phase execution discipline |
| `test-driven-development` | obra/superpowers | **mandatory** before engine/API implementation code |
| `verification-before-completion` | obra/superpowers | mandatory before marking any task done |
| `systematic-debugging` | obra/superpowers | any bug — reproduce first, never guess |

### 4.2 Project skills written for this engagement
| Skill | Owner | Use when |
|---|---|---|
| `faraid-engine-verification` | QA | engine changes, vector updates, oracle runs |
| `source-card-author` | CL + LC | writing/updating any claim card or citation |
| `urdu-voice-copy` | CL | any user-facing string (en/ur/roman) |
| `security-gate` | SL | PRs touching auth/keys/rules + pre-submission |
| `legal-claim-gate` | LC | any disclaimer, fee table, rights claim, statute citation |
| `gcp-credits-ops` | DO | tonight's $5 burn + credits-proof screenshots |

**Rule:** a task touching a skill's domain must run that skill's checklist before the PR is marked ready. RT spot-checks 20% of completions against the invoked skill.

## 5. Operating principles
1. **Evidence over intuition.** Every legal/fee/process claim carries `source + fetchedAt`. No source → not shipped (amber card instead).
2. **Determinism over magic.** Share math, routing, checklists, flags = pure functions. LLMs parse and explain only. Never the reverse.
3. **Verification before completion.** Green tests ≠ done: run the relevant skill checklist + `verification-before-completion` before claiming a task complete.
4. **Minimum data.** No CNICs, no documents, no audio, no real names in storage (see `docs/security.md`). If a feature needs PII → stop, escalate to SL+LC.
5. **Disclaimers ship with claims.** Nothing user-facing goes live without `legal-claim-gate` pass.
6. **Budget = $0/week** steady state; any spend > $1 → ED approval (exception: pre-approved $5 GCP burn, Phase 0).
7. **Free-tier volatility is a design input** (Groq dropped Llama Aug 2026) — provider chain + offline terminal are not optional polish.
8. **Honest gaps.** Unknown → amber + exact offline step. Never invent fees, sections, or timelines.

## 6. Working agreements
- **Repo:** single trunk, short-lived branches `feat/*`, `fix/*`, `chore/*`. Conventional commits (`feat(engine): …`).
- **Reviews:** every PR reviewed by the paired role (FE↔DL, PE↔SL, QA↔RT, copy↔LC). ED merges on green CI.
- **Definition of Done:** tests green + lint/typecheck green + relevant skill checklist run + sources cited + no PII introduced + `verification-before-completion` satisfied + screenshots attached for UI.
- **CI (`.github/workflows/ci.yml`):** typecheck → lint → unit (engine vectors) → build. E2E runs locally pre-Phase-3 exit (venue-wifi independent).
- **Decision records:** anything architectural or legal → `docs/adr/NNNN-title.md` (context, decision, consequences).
- **Cadence (3-day sprint):** Phase gates at each plan milestone; RT pre-mortem at Phase 1 and Phase 3 exits; LC sign-off checkpoint before Phase 4 freeze.
- **Handoffs:** Design → FE via design-spec + impeccable `document` output (DESIGN.md when it exists); Research/CL → PE via `knowledge/*.json` `_meta.sources`; LC → CL via `legal-claim-gate` verdicts.

## 7. Escalation
| Trigger | Escalate to | SLA |
|---|---|---|
| Legal wording doubt, fee mismatch, statute change | LC (open-questions list in legal corpus §F) | same day |
| PII/keys/auth changes | SL — can block merge | immediate |
| Scope pressure vs acceptance criteria | PS + ED (cut non-goals first, never gates) | immediate |
| Engine correctness doubt | QA — freeze feature, add vector, rerun oracle | immediate |
| Deadline risk | ED — re-scope per plan phase exits, never skip security/legal gates | immediate |

## 8. Red lines (no exceptions)
- ❌ LLM-computed shares or fees · ❌ invented/unsourced citations · ❌ storing CNIC/document/audio · ❌ live government-site scraping during demo · ❌ disabling disclaimers · ❌ committing secrets · ❌ shipping without `security-gate` + `legal-claim-gate` at Phase 3 exit · ❌ claiming "verified safe/legally guaranteed" language anywhere.

## 9. Command quick reference
```bash
npm run dev          # local dev
npm test             # vitest — engine vectors (must stay green)
npm run lint && npm run typecheck
npm run test:e2e     # playwright (local)
# skills: .claude/skills/<name>/SKILL.md — invoke checklist when domain touched
# daily competitor sweep + submission checklist: docs/challenge.md §6–7
```

## 10. Definition of success (this engagement)
1. Submitted by 4 Dec 9 PM PKT with repo + deploy + credits proof + video.
2. Judges complete the 60s demo flow unaided; engine passes 100% vectors; zero red-line violations found by RT/LC/SL gates.
3. A post-event team could take this pack (docs + skills + plan) and continue without a single oral briefing.
