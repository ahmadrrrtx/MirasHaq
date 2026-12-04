# MirasHaq — میراث حق

**Pakistan's sourced inheritance and succession guide: shares from a deterministic faraid engine, then the exact government route, papers and fees for every asset — with a source and a fetch date on every claim.**

[![CI](https://github.com/ahmadrrrtx/MirasHaq/actions/workflows/ci.yml/badge.svg)](https://github.com/ahmadrrrtx/MirasHaq/actions/workflows/ci.yml)
[![Live](https://img.shields.io/badge/live-mirashaq--pied.vercel.app-0C6B58)](https://mirashaq-pied.vercel.app)
[![Tests](https://img.shields.io/badge/vitest-503%20passed%20%C2%B7%202%20skipped-2F7A5B)](https://github.com/ahmadrrrtx/MirasHaq/actions/workflows/ci.yml)
[![Engine vectors](https://img.shields.io/badge/engine%20vectors-57%20%C2%B7%20%CE%A3%3D1-2F7A5B)](tests/unit/engine-vectors.test.ts)
[![License](https://img.shields.io/badge/license-MIT-2F7A5B)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs)](https://nextjs.org)
[![Built for](https://img.shields.io/badge/DevFest%20Pakistan-Buildathon%202026-4285F4)](https://gdg.community.dev/gdg-live-pakistan/)

> ⚠️ **Educational guidance only — not legal advice.** Every fee, route and rule is shown with its source and fetch date. Confirm with the office or a lawyer before acting.

---

## The problem, in one case

A daughter pastes one sentence on her phone:

> *"i'm from punjab faisalabad i have my father had property of like 5 kanal but my uncle took it all when my parents died now idh anything i jus have prove that i'm daughter of my parents and i have proof that property was my parents what i do to claim it back"*

She needs two answers, fast: **how much is hers**, and **what does she actually do next** — which office, which papers, how long, how much. Today that lives in lawyers' waiting rooms and Facebook comment threads, so she is told the land belongs to her uncle because he is holding it.

MirasHaq answers in one turn, with the law and the government route attached:

```
Understood — Faisalabad · both parents deceased · the uncle is holding it · 5 kanal of land.
…a daughter's share is protected by law (beti ka hissa mehfooz hai); possession does not change it.
Free route: Punjab Enforcement of Women's Property Rights Act, 2021 (Act X of 2021) — no court fee, no lawyer.
  Office status: that ombudsperson post has been vacant since May 2025 — file the complaint, but do not wait on it alone.
  If someone has taken physical possession, do not try to re-take it yourself.        [src-qanoon-property-recovery]
```

Then **one** question with tap chips, and **one** next step. Not a menu of eight things.

| Home | The agent's answer |
|---|---|
| ![Home](docs/screenshots/readme-01-home.png) | ![Agent answer](docs/screenshots/readme-03-agent-answer.png) |
| **The caveat is written into the answer, not a footnote** | **Shares come from the engine, never from the model** |
| ![Caveat](docs/screenshots/readme-04-agent-caveat.png) | ![Engine shares](docs/screenshots/readme-05-shares.png) |

<details>
<summary>More screenshots — drafts gate, sources, mobile</summary>

| Every paper behind a fact gate | 47 sources, each with a fetch date |
|---|---|
| ![Drafts](docs/screenshots/readme-06-drafts-gate.png) | ![Sources](docs/screenshots/readme-07-sources.png) |

<img src="docs/screenshots/readme-08-mobile.png" alt="Mobile" width="300" />

</details>

**Live:** https://mirashaq-pied.vercel.app · **Demo video (56 s):** [Drive](https://drive.google.com/file/d/1t0V6vbLymhFvy_4nbCVdeNsJ9fHSIVa1/view) · **Full walkthrough (2:50):** [Drive](https://drive.google.com/file/d/13qFyqV8xKTbh9cAJ1iLGrvVJKKYdFPAG/view)

---

## Who it is for

Ordinary Pakistani families with no lawyer and no budget — including women and overseas heirs, who lose the most because nobody tells them that **ownership passed at death and possession does not change the share**. Entry is voice or Roman Urdu, because that is how people actually write.

---

## How it works

```mermaid
flowchart LR
  U(["Family writes:<br/>Roman Urdu · English ·<br/>photo of papers · voice"]) --> A

  subgraph AGENT["Agent layer — reads, asks, routes, never calculates"]
    A["Intake agent<br/>facts → zod schema"] --> L["Law-check tool<br/>statute + route index"]
    A --> V["Vision agent<br/>FRC · death certificate · fard"]
    A --> S["Voice agent<br/>Urdu · Roman Urdu"]
    L --> D["Draft renderer<br/>templates, fact-gated"]
  end

  A --> E[["Deterministic faraid engine<br/>hijab · aul · radd · umariyyatain<br/>exact fractions · Σ = 1 · 57 vectors"]]
  E --> C["Answer composer<br/>(deliberately not an LLM)<br/>confirmation · sourced answer · ONE next step"]
  L --> C
  V --> C
  D --> C
  C --> R(["Answer + numbered sources<br/>+ one next step<br/>+ PROVISIONAL label when facts are missing"])
```

The split is the point: **the language model never writes a number.** The engine owns arithmetic; the agent owns intake, routing and honesty. Model routing is Gemini → Groq → an offline terminal, so a dead key cannot blank the demo.

```mermaid
sequenceDiagram
  autonumber
  participant U as User (phone)
  participant UI as Next.js app (client-only case)
  participant API as /api/agent (server)
  participant ENG as Faraid engine
  participant LLM as Gemini → Groq → offline

  U->>UI: pastes one paragraph (or uploads a photo)
  UI->>API: POST /api/agent
  API->>API: maskPii() — CNIC · mobile blanked before anything leaves
  API->>LLM: parse into structured facts (schema-validated)
  LLM-->>API: district · both parents deceased · respondent · asset kinds
  API->>ENG: computeShares(heirs, madhhab = Hanafi)
  ENG-->>API: exact fractions (wife 1/8 · son 7/12 · daughter 7/24 · uncle 0/1 · Σ = 1)
  API->>LLM: law_check over curated statutes and routes
  LLM-->>API: source ids that must be cited
  API-->>UI: answer + sources + exactly ONE queued question
  UI->>U: answer, chips, next step, PROVISIONAL banner if heir set is incomplete
```

### The agent surface

| Agent / tool | Does | Does **not** do |
|---|---|---|
| **Intake agent** (LLM + zod) | free text → district, deaths, respondent, asset kinds, documents held. Word-bounded relations, so *"my uncle took it"* never becomes *"my uncle inherits"* | invent a fact it cannot read |
| **Law-check tool** | retrieval over curated statutes and routes; every hit returns a source id | answer without a citation |
| **Vision agent** | photo/PDF → fields from an FRC, death certificate or fard | send raw CNICs to a model |
| **Voice agent** | speech in/out in Urdu and Roman Urdu | store audio |
| **Draft renderer** | fills a template from confirmed facts only | draft legal text in Fast mode; unlock download before the verification checklist is ticked |
| **Answer composer** | writes the confirmation, the sourced answer, the single next step | compute a share, or claim something was filed |

---

## What makes it different

- **Deterministic where it matters.** 57 engine vectors cover umariyyatain, akdariyyah, aul, radd and hijab; every distribution is asserted to equal exactly `1`.
- **Traceable to the page.** 47 curated sources, each with a `fetchedAt` date and a 90-day staleness flag; the UI expands "Checked the law" into the actual hits.
- **Honest about gaps.** With an incomplete heir set the answer is labelled **PROVISIONAL** and the agent asks the next question instead of asserting a number. One question per turn, chips to tap, and it never repeats one already answered (the case panel counts up 1/9 → 3/9 as it reads).
- **The bad news ships too.** The free Punjab ombudsperson route is given *with* the fact that the office has been vacant since May 2025; qabza is answered with "do not re-take possession yourself".
- **Private by architecture.** No account, no CNIC, no case data on a server — the case lives in the browser ([ADR-0003](docs/adr/0003-device-local-storage.md)).

### What this beta does **not** do (printed in the app, not just here)

1. Preparing papers straight from the chat still needs the case panel.
2. Two deaths in a row are detected and asked about, but not yet computed as linked estates.
3. An engine label calls a lone daughter a residuary heir — found while recording the demo, on the fix list, shown at 00:41 of the video.

---

## Tech

| Layer | Choice | Why |
|---|---|---|
| App | Next.js 15 · React 19 · TypeScript · Tailwind 4 | one deploy, server routes for keys |
| Shares | deterministic TS port of a faraid engine ([NOTICE](NOTICE)) | auditable arithmetic, 57 vectors |
| Language | Gemini → Groq → offline terminal, with a circuit breaker | the demo cannot go blank |
| Vision | Gemini image input, PII masked first | read a fard, not a database |
| Voice | Web Speech + a Whisper-compatible transcribe route | Urdu entry on a phone |
| Content | `knowledge/*.json`, 47 sourced routes and statutes | every claim has a `fetchedAt` |
| Case data | browser only — no account, no server copy | the family's private business |
| Tests | vitest (503 passed · 2 skipped) + Playwright | gates run in CI on every push |
| Hosting | Vercel (free tier) | zero-cost steady state |

---

## Quick start

```bash
git clone https://github.com/ahmadrrrtx/MirasHaq.git && cd MirasHaq
npm ci
cp .env.example .env.local     # optional: add GEMINI_API_KEY / GROQ_API_KEY; without keys the app uses the offline terminal
npm run dev                    # http://localhost:3000
```

```bash
npm run typecheck              # tsc --noEmit
npm test                       # vitest — 503 passed, 2 skipped
npm run build                  # production build
npm run test:e2e               # Playwright (needs the app running)
```

---

## Repository map

```
src/
  app/            Next.js routes — /agent · /hisse · /drafts · /guides · /laws · /sources · /rights
    api/          agent · parse · report · transcribe · content · health
  engine/         deterministic faraid engine (+ vendor port, vector provenance)
  lib/            agent-answer (composer) · llm chain · case store · drafts · guides
  components/     design system + workspace panes
knowledge/        sources.json (47) · laws · routes · templates · fees — the cited corpus
tests/            unit vectors, agent golden cases, security and legal gates, e2e
docs/             PRD · TRD · architecture · security · ADRs · phase reports · screenshots
  archive/        build-time working notes (session ledgers, plans, charters)
```

## Documentation

| Doc | What it answers |
|---|---|
| [docs/PRD.md](docs/PRD.md) | product requirements and acceptance criteria |
| [docs/TRD.md](docs/TRD.md) | technical design, APIs, failure modes |
| [docs/architecture.md](docs/architecture.md) | components, data flow, hosting decisions |
| [docs/security.md](docs/security.md) | PII masking, key handling, threat model |
| [docs/adr/](docs/adr) | three decisions: product name · radd/spouse policy · device-local storage |
| [docs/phase-6.5c-report.md](docs/phase-6.5c-report.md) | the last correctness phase, with what is still open |
| [docs/credits-proof.md](docs/credits-proof.md) | Google Cloud credit redemption and use |
| [docs/datasets-verified.md](docs/datasets-verified.md) | where the corpus came from, verified |

## Google Cloud credits

The buildathon credit ($5 GDP Codelab credit) paid for the Google Cloud work behind the app: a Cloud Run
service in `asia-south1` used as the deployment and billing proof, plus Gemini API calls from the same project
while the agent chain was being built and tested. The shipped app runs on free tiers on purpose — Vercel Hobby
for hosting, Groq as the last-resort model — so no credit is needed to keep the demo online.
Proof: [docs/assets/credits-redemption.png](docs/assets/credits-redemption.png) · [docs/credits-proof.md](docs/credits-proof.md)

## License

MIT — see [LICENSE](LICENSE). Third-party attribution, including the faraid engine port: [NOTICE](NOTICE).
