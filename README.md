# MirasHaq — میراث حق
**The inheritance & succession journey, sourced end to end — for Pakistani families.**

> ⚠️ **Educational guidance only — not legal advice.** Every fee, route and rule is shown with its source and date. Official confirmation is required.

---

## 🤔 The simple answer: what is this, and who is it for?

When someone dies, their family faces two problems at once: **how much does each person get** (فرايض / faraid shares), and **what do we actually do next** — bank, land, vehicle, society plot — which office, which papers, how long, and how much does it cost?

**MirasHaq** is a guided, voice-first web app that walks a family through both, from start to finish:

1. **Tell it about the marhum and the heirs** — speak or type in Roman Urdu/English ("ek biwi, do bete, ek beti…").
2. **See the shares** — computed by a deterministic faraid engine (Hanafi rules: hijab, aul, radd, umariyyatain, akdariyyah, wasiyyah 1/3), with the rule cited.
3. **See the road for every asset** — bank → Succession Certificate, land → intiqal, society plot → transfer letter + fee, pension → EXCISE & TAXATION — each with authority, steps, and source.
4. **See the papers** — checklists per procedure (NADRA FRC, succession docs, attested death certificate…), and what women/minors are owed under law (guardianship holding, dowry claims, ombudsperson).
5. **Save and share** — anonymous save + client-side PDF export.

**Who it's for:** ordinary Pakistani families — including women and overseas children — who today learn this the hard way, through Facebook comments and lawyers' waiting rooms. It answers their two questions with sources instead of rumors. *Not for lawyers to replace judgment; not for real financial/legal decisions without official confirmation.*

---

## Product facts
- **Name:** **MirasHaq** (میراث حق) — registry-clean, decided in `docs/adr/0001-product-name.md` (supersedes "Waris"/WarisNama-AI collision).
- **Tech:** Next.js 15 + React 19 · Vercel Hobby · deterministic TypeScript engine · LLM chain Gemini → Groq → offline terminal (Cerebras/OpenRouter queued) · **case storage = device-local only** ([ADR-0003](docs/adr/0003-device-local-storage.md): org policy forbids API keys/service accounts — no Firestore in v1) · voice: Web Speech + whisper proxy · i18n (en / ur / Roman-Urdu) · PII-masked prompts.
- **Free tier:** $0/week steady state (validated in `research/03`). $5 GCP credit = deploy-proof only, expires ~5 AM 2 Dec 2026.
- **Deadline:** register today (1 Dec) · submit Fri 4 Dec 11:59 PM PKT · judging Sun 6 Dec.

## Team & plan
- **Agency charter:** [`agent.md`](agent.md) — 12-role roster, skills matrix, Definition of Done, red lines, escalation.
- **Phased plan:** [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) — 6 phases with exit gates (G0–G5).
- **Skills:** 9 installed upstream (`frontend-design`, `webapp-testing`, `pdf`, `impeccable` v4.12.1, `writing-plans`, `executing-plans`, `test-driven-development`, `verification-before-completion`, `systematic-debugging`) + 6 project skills (`faraid-engine-verification`, `source-card-author`, `urdu-voice-copy`, `security-gate`, `legal-claim-gate`, `gcp-credits-ops`) — all in `.claude/skills/`.

## Repository map
```
mirasnama/ ← historical dir name (rename pending; product = MirasHaq)
├── agent.md                     # team charter (read first)
├── IMPLEMENTATION_PLAN.md       # phases G0–G5 with exit criteria
├── docs/                        # PRD · TRD · architecture · database · security · design-spec · challenge · adr/
├── research/                    # 01 problem · 02 datasets · 03 stack · 04 legal corpus
├── knowledge/                   # sources.json + claim matrices (source + fetchedAt)
├── src/engine/                  # deterministic faraid engine (port Phase 1)
├── src/app/                     # Next.js app + /api/{parse,report,sources}
├── tests/                       # unit (vectors) + e2e (Playwright)
└── .claude/skills/              # 15 skills (9 upstream + 6 project)
```

## Key documents
| Doc | What it answers |
|---|---|
| `research/01-problem-validation.md` | Real pain, competitors, validation |
| `research/02-datasets.md` | Where the seed content comes from |
| `research/03-stack-ai-deploy.md` | Providers, free tiers, **$5 credit plan** |
| `research/04-legal-corpus.md` | Laws, routes, fees, citations |
| `docs/PRD.md` | Product requirements + acceptance (FR-1…12) |
| `docs/TRD.md` · `architecture.md` · `database.md` · `security.md` | Technical design |
| `docs/design-spec.md` | UX, copy, a11y, demo script |
| `docs/challenge.md` | Judging criteria mapping + submission checklist |

## Quick start
```bash
npm install && npm run dev     # local
npm test                       # engine vector gate
npm run test:e2e               # playwright (local)
```

*Why this isn't "just a chatbot wrapper":* shares come from a deterministic, vector-tested engine; every claim carries a source; the LLM layer only parses and explains — see `docs/challenge.md` §5.*

---

## Screenshots (submission pack — add files under `docs/assets/`)
| Shot | Status |
|---|---|
| Home + voice entry | pending (4 Dec) |
| Confirm gate → report share bar | pending (4 Dec) |
| Raasta route cards with source chips | pending (4 Dec) |
| Offline mode (airplane mode, report renders) | pending (4 Dec) |
| **Credits proof:** redemption ✅ (`docs/credits-proof.md`) · Cloud Run 100×200 ✅ · drawdown + budget shots → morning 2 Dec | partial |

## Google Cloud credits proof (mandatory — challenge §1)
- Deploy proof: Cloud Run `mirashaq-proof` (asia-south1) — 100/100 HTTP 200, `min-instances=0` after run (2026-12-01).
- Usage burn: Vision API burst + temporary e2-standard-2 (see `docs/phase0-burn-verify.sh`) → Billing → Credits / Reports screenshots.
- Budget alert $5 on the linked billing account.

## Late-competitor sweep (run morning of submission)
```bash
# CLI (if gh installed):
gh search repos "faraid calculator pakistan" --limit 10
gh search repos "inheritance succession pakistan app" --limit 10
gh search repos mirasnama OR warisnama OR faraiz --limit 10
# Web fallback: github.com/search?q=faraid+pakistan&type=repositories
# Name is locked by ADR-0001 regardless of results — sweep is for awareness only.
```

## Status
**243/243 tests green** (36 faraid vectors + 117 upstream + injection/security/legal gates + live Gemini/Groq smoke) · `tsc` clean · production build ✓. Phase gates: G0–G2 signed, G3 automatable gates green (see `docs/phase3-qa-pack.md`).
