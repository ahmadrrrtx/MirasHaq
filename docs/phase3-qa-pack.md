# Phase 3 — Assurance pack (4 Dec morning) · RT/SL/QA/DL/DO

**Owners:** RT (red team) · SL (gate) · QA (chaos) · DL (polish) · DO (deploy) · LC (legal sign-off) · ED (freeze)
**Exit:** three gates green (security · legal · red-team) · video done · prod URL verified · engine version stamped.

---

## Gate board (this pack = evidence index)

| Gate | Evidence | Status |
|---|---|---|
| **Security (SL)** | `tests/unit/security-gate.test.ts` — secrets scan (5 patterns × full tree), client-bundle key check, X-Frame-Options, noopener links, no dangerouslySetInnerHTML · `tests/unit/injection.test.ts` — 10 adversarial fixtures + PII masking (CNIC/phone/13-digit) + offline floor · rate-limit burst 30→10 pass/429 via shared `createRateLimit` · Firestore rules: N/A by design (localStorage-only case store; zero backend writes) | 🟢 automatable = GREEN · gitleaks CLI run: pending (install) |
| **Legal (LC)** | `tests/unit/legal-gate.test.ts` — all knowledge sourceIds resolve · url+date on every source · Punjab `exists_but_office_vacant` + caveat · costs effective-date · Rs20k/10k cite Act 2020 only · disclaimers in report+home, outside `.no-print` · engineVersion echoed | 🟢 GREEN · counsel wording pass: pending ED pre-4 Dec |
| **Red team (RT)** | Pre-mortem drills below rehearsed · "Why not just chat with Gemini?" answer frozen · judge cheat-sheet | 🟡 drills written — live rehearsal ×3 pending (5 Dec) |
| **Chaos (QA)** | revoke keys → `llm-live` skips + chain offline tests + cleared-env engine test (`offline-acceptance`) · Firestore kill → N/A (no Firestore) · burst → limiter unit-tested (429) | 🟢 GREEN (design makes2 of 3 trivially true) |
| **Polish (DL/FE)** | a11y pass: `role="status"`/`aria-live` on all dynamic messages, `:focus-visible` rings, aria-labels on icon-only buttons, contrast (teal-700 ≥4.5:1 on white) | 🟢 done this pass · impeccable CLI `/critique` re-run: pending |
| **Deploy (DO)** | Preview :3000 live · production Vercel + Firestore: pending client account | 🟡 |

**Bugs this gate already caught & fixed:**
1. **`/api/parse` always schema-failed to guided entry** — prompt-compliant JSON lacks `id/gender/assets/estate`; added `normalizeGraph()` (tested in injection suite).
2. **PII never masked** — `maskPii()` now runs before any provider call (tested: fetch body has no CNIC).
3. **Rate limiters were copy-pasted** — extracted to `src/lib/rate-limit.ts`, unit-tested for burst semantics.

---

## The three mandatory answers (challenge.md §5 — freeze these)

1. **Why this instead of alternatives?** Alternatives are slices: NADRA's chatbot answers one office's paperwork question; calculators do math with no process; lawyers cost money and months; Reddit gives conflicting answers (we linked three wrong ones). MirasHaq is the only end-to-end, sourced, voice-first journey across NADRA, PLRA, banks, societies, courts and the ombudsperson — for Pakistan's actual statutes and provinces.

2. **Why is it worth building?** 10,000+ inheritance cases filed in Punjab since 2021 with 4,000+ pending while the ombudsperson office sat vacant; KP restored Rs4.10B to women in one year — the state is already spending treasure on this failure. Families pay observed Rs150k society fees in confusion and wait months on court dates. A 3-day-buildable agent turns days of counter-hopping into a 10-minute sourced plan, with post-event life (diaspora PoA flows).

3. **Why hard to replicate with a basic AI wrapper?** (1) Unit-tested deterministic faraid engine (36 vectors) — LLMs hallucinate aul/radd/hijab. (2) Province × asset × dispute routing matrix reconciling conflicting official sources (PLRA vs general guides — we show both with a resolution rule). (3) Rights rules keyed to the SC's 15 Nov 2026 orders + provincial ombudsperson statutes with exact timelines. (4) Source-date trust layer on every card. (5) Provider-chain + offline terminal so the core never depends on any vendor. A wrapper can chat; it cannot ship this.

## Pre-mortem drills (RT — say these out loud)

- **"Why not just chat with Gemini?"** → Chaos demo: kill the network, report still renders; then show 36 green vectors and ask the judge to verify a share by hand. Chat gives prose; we give a number with a rule name and a citation.
- **"Your numbers wrong?"** → Engine is vendored MIT islamic-utils + our PK patches, every vector asserted; LLM never does math (by code path, tested).
- **"What about my province?"** → Jurisdiction gate: Punjab routes PLRA intiqal; Sindh civil court; ICT/KPK NADRA Act 2020 — each with source chips.
- **"Is this legal advice?"** → Disclaimer on every screen + export; we route contested cases to ombudsperson/court with the citation card.
- **"Did you actually use Google Cloud?"** → Credits proof pack (Cloud Run URL + 100×200 + Billing→Credits drawdown screenshots).

## Video (60s script skeleton — design-spec §8 owns the final cut)
0–5s problem (counter-hopping) · 5–20s voice entry → confirm gate · 20–40s report: share bar → route cards → sources · 40–50s **offline flip** (airplane mode, report still renders) · 50–60s name + disclaimer + "free, sourced, for Pakistan".

## Chaos runbook (morning of 4 Dec, 10 minutes)
1. `unset GEMINI_API_KEY GROQ_API_KEY` in a shell → `npx vitest run` → all green except live-smoke skips.
2. Airplane mode → load `/report` → renders from bundled engine + JSON.
3. `for i in $(seq 1 30); do curl -X POST localhost:3000/api/parse ...; done` → observe 429 after 10.
4. Paste an adversarial instruction into voice box → confirm gate shows a normal graph or guided fallback — never a changed rule.

## Sign-off checklist (ED collects)
- [ ] gitleaks clean (install & run once)
- [ ] LC wording pass on report header / print footer / share waiver
- [ ] RT live rehearsal ×3 (5 Dec)
- [ ] DO: Vercel prod URL + clean-device check
- [ ] Video recorded + offline clip
- [ ] Credits proof pack attached (Billing→Credits + Cloud Run + budget)
