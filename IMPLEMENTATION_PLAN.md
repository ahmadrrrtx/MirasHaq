# IMPLEMENTATION_PLAN.md — MirasHaq Phased Delivery
**Owner:** Engagement Director · **Aligned to:** `agent.md` (team charter) · **Deadlines:** register TODAY · submit Fri 4 Dec 11:59 PM PKT · judge Sun 6 Dec
**Method:** 6 phases, each with owners, deliverables, and **exit criteria** (all boxes required — verification-before-completion skill applies at every exit).

---

## Phase 0 — Ignition ⏰ TONIGHT (1 Dec, before 5:00 AM PKT — GCP credit expiry)
**Owners:** ED (registration), DO (credit burn), QA+AE (engine kickoff), SL (keys)
- [ ] **ED:** team registered (1–4) at forms.gle/u2Zp8P4VZU6KxK7S8; Discord joined; daily credit-link reminder set.
- [ ] **ED:** product name locked → **MirasHaq** (ADR-0001); repo initialized (this tree) + remote created when credentials exist.
- [ ] **DO:** `$5 GCP burn runbook` (`.claude/skills/gcp-credits-ops`): Vertex Gemini smoke (chat+vision) → Cloud Run deploy → hit ×100 → Cloud Build log → **screenshots** (billing, logs, URL) → budget alert $0.01 → min-instances killed before sleep.
- [ ] **SL:** `.env.example` populated; confirm no real keys in tree; plan rotation post-event.
- [ ] **QA:** engine port started from MIT `islamic-utils` into `src/engine/` (NOTICE attribution) with vectors V1–V3 (already seeded in `tests/vectors/classic.json`).
**Exit:** registration confirmed · credit screenshots stored · repo tree pushed/committed · V1 vector test running (even if port incomplete).

## Phase 1 — Foundation (2 Dec)
**Owners:** QA (engine), AE (chain), PE (APIs), DO (CI/Firestore)
- [ ] Engine: `faraid.ts` port complete — hijab, aul, radd, umariyyatain, mushtarakah, akdariyyah, wasiyyah 1/3 cap; **≥30 vectors green** (expand from seed V1–V3); oracle cross-check script vs Python `inheritance-calc` for ≥10 vectors (`scripts/oracle-crosscheck.md` how-to).
- [ ] LLM chain: adapters gemini/groq/cerebras/openrouter + offline terminal; timeouts 8s/5s; circuit breaker; `servedBy` envelope (AE) — skill: TDD.
- [ ] API: `/api/parse` (zod-validated HeirGraph out), `/api/report` (engine-first, per-section explanations), `/api/sources` (bundled) — skill: TDD; rate-limit middleware 10/min/IP (PE+SL).
- [ ] Firestore: project + rules emulator tests (uid scoping, field-size caps) (PE+SL) — skill: security-gate on PR.
- [ ] CI: typecheck → lint → unit → build green on every push (DO).
**Exit:** 30 vectors green · report endpoint returns engine-correct output with all keys revoked (offline path) · CI green · security-gate checklist passed on rules PR.

## Phase 2 — Product (3 Dec)
**Owners:** DL (UI), FE (flow), CL (copy), LC (claims), PS (acceptance sweep)
- [ ] 5-step flow (design-spec §2): Home → Marhum → Waris → Maal → Report; confirmation gate on parsed graph (FE+DL — run `frontend-design` before components, `impeccable shape` first).
- [ ] Report sections: Hisse (share bar + rule popovers) · Raasta (per-asset journey) · Papers (checklists) · Haqooq (flags) · Sources — every card carries SourceChip (CL: `source-card-author`).
- [ ] Knowledge pack finalized: `nadra-route.json`, `asset-routing.json`, `plra-intiqal.json`, `rights-rules.json`, `ombudsperson.json`, `costs.json` + `sources.json` (CL+LC — each passes `legal-claim-gate`).
- [ ] Voice: whisper STT proxy + Web Speech fallback; TTS read-back with ur-PK probe (FE+AE).
- [ ] Save/load case (Firestore anon) + client-side PDF export (FE+PE — `pdf` skill).
- [ ] Copy deck: all strings en/ur/roman (CL — `urdu-voice-copy`); demo seed "Ch. Rafiq family, Lahore" labelled fictional (PS).
- [ ] Acceptance sweep: PRD §7 checkboxes 1–6 demonstrable (PS+RT).
**Exit:** full journey clickable on a mid-range phone · every card has source+date · LC gate passed on all fee/rights copy · PRD acceptance 1–6 green.

## Phase 3 — Assurance (4 Dec, morning)
**Owners:** RT (red team), SL (gate), QA (chaos), DL (polish), DO (deploy prod)
- [ ] `impeccable` passes on all screens: `/critique` → `/audit` → `/polish` (DL) + a11y: contrast, focus, TalkBack labels, live regions (FE).
- [ ] Chaos suite: revoke all LLM keys → offline report renders; kill Firestore → localStorage draft + export still works; burst 30 req → 429 (QA+PE).
- [ ] Prompt-injection fixtures (10 adversarial pastes) → no rule change, no invented fees (SL — `security-gate` full run: gitleaks, rules tests, key-unreachable-from-client grep).
- [ ] LC: final `legal-claim-gate` on report header, PDF footer, share-waiver wording, ombudsperson vacancy caveat (Punjab).
- [ ] RT pre-mortem #2: "judge asks X" drills — incl. **"why not just chat with Gemini?"** answer rehearsed (challenge.md §5).
- [ ] Demo video recorded (60s script, design-spec §8) + offline-mode proof clip; DO deploys production Vercel + Cloud Run sidecar live (DO — `gcp-credits-ops` verification section).
**Exit:** all three gates green (security, legal, red-team) · video done · prod URL + DB verified from a clean device · engine version stamped on reports.

## Phase 4 — Ship (4 Dec, afternoon)
**Owners:** ED (freeze), all (submission)
- [ ] **Code freeze noon.** Only P0 fixes (ED approval).
- [ ] Submission checklist (`docs/challenge.md` §6) fully ticked: repo README+LICENSE+NOTICE, deploy link, **credits proof** (Phase 0 screenshots + today's GDP credit redemption), video, name+description, Local-award wording.
- [ ] `npm publish`-style hygiene: lockfile committed, secrets scrubbed (gitleaks), keys rotated if ever committed (SL).
- [ ] **Submit by 9:00 PM PKT** (not 11:58). ED confirms receipt in Discord.
**Exit:** submission confirmed · post-submission hotfix channel defined (P0 only until 6 Dec).

## Phase 5 — Stage (5–6 Dec)
**Owners:** ED (logistics), DL+FE (demo), PS (Q&A)
- [ ] Full dry-run of 60s script ×3 on venue-like network (offline mode rehearsed as deliberate flourish).
- [ ] Q&A pack: three mandatory answers (challenge.md §5) + judge-role cheat sheet (criteria mapping table).
- [ ] Live judging Sun 6 Dec — ED logs questions for post-event backlog.
**Exit:** judging completed · question log captured.

## Phase 6 — After (post-event backlog, not committed to judges)
Hardening: real name/domain purchase · counsel review of full disclaimer set · non-Muslim personal-law research spike · Supabase/Postgres migration if SQL reporting needed · Vercel Pro/Cloudflare for commercial use · PDPA counsel note · 90-day retention automation · oracle suite published as open source (community contribution angle).

---

## Risk-adjusted schedule (if slip occurs — cut order)
1. Cut live-voice polish → keep text (Phase 2 voice is enhancement-only by design).
2. Cut PDF → keep print stylesheet + WhatsApp text (still meets "export").
3. Cut Cerebras/OpenRouter adapters → Gemini+Groq+offline floor still satisfies resilience story.
4. **Never cut:** engine vectors, source chips, disclaimers, security gate, legal gate, credits proof, deployed+DB proof.

## Phase-gate board (single view)
| Gate | When | Signed by |
|---|---|---|
| G0 Ignition | 1 Dec pre-5AM | ED + DO |
| G1 Foundation | 2 Dec EOD | QA + SL |
| G2 Product | 3 Dec EOD | PS + LC |
| G3 Assurance | 4 Dec noon | RT + SL + LC |
| G4 Ship | 4 Dec 9 PM | ED |
| G5 Stage | 6 Dec post-judge | ED |
