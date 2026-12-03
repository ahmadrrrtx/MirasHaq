# Phase 6.5B — Clarity & homepage

**Branch:** `phase/6.5-ux` → PR #10 → squash-merged **`7930be2`**
**Production:** https://mirashaq-pied.vercel.app (deployed by CI run `47229836783`, both jobs green)
**Scope guard:** engine math, masking and draft legal content untouched — no file under
`src/engine/**`, `src/lib/llm/chain.ts#maskPii`, or `knowledge/**` was edited.
**Timebox:** homepage + agent first-run + step rail first; drafts gallery and the
Lighthouse work came after they were green.

---

## 1. What shipped

### A. Homepage (rebuilt)
- **Hero, plain words** — H1 "Someone passed away. Claim your rightful share — step by
  step.", the brief's sub-line verbatim, and the micro-trust line. Urdu H1
  "کسی کا انتقال ہو گیا؟ اپنا شرعی حصہ — قدم بہ قدم حاصل کریں۔" renders in Nastaliq with `dir="rtl"`.
- **G1, one primary action:** a single filled green control above the fold
  ("Start — tell us what happened" → `/agent?intent=guided`). "Just calculate shares →"
  is a quiet underlined text link, not a second button. Verified by computed-style
  count, not by eye: `filled-green controls: 1 (above fold: 1)`.
- **"Start with your situation"** — 4 large cards, each deep-linking an intent:
  `held → /agent?intent=get_share` · `numbers → /hisse` · `sold → /agent?intent=challenge_transfer` ·
  `papers → /agent?intent=papers`. Each card carries the plain phrase first and the
  technical term second in small text (G2: "your share (faraid) · possession (qabza)").
- **How it works** — 3 numbered steps, one line each (voice/typing → shares + process
  with sources → download, check, submit).
- **What you get** — share sheet (PDF) · document checklist · filled applications ·
  free help routes (1043 tappable, 1099 linked, ombudsperson routes).
- **Trust section, below the fold** — source chips with fetch dates (moved from the old
  hero), "The math is done by a tested rules engine — AI never calculates shares",
  privacy card, engine version, and the disclaimer in literal page text.
- **G5, no dead links:** the "Watch the demo" link renders only when
  `HOME.demoVideoUrl` is set; it is empty, so nothing renders (`demo video link rendered: 0`).
- **Nav slimming** — Agent · Calculator · Drafts · Guides + one **Library** menu
  (Rights, Laws, Sources, About, Demo). Mobile gets the four primary links plus a ☰
  button opening a Library sheet. The footer still lists every destination.

### B. Agent clarity
- **First run is never a blank chat:** three big choices — "Tell me what happened"
  (guided, filled), "Calculate shares" (→ /hisse), "See an example" (demo case) —
  with the starter prompts demoted below them.
- **Guided intake** (`src/components/guided-intake.tsx`): one question at a time with a
  "Question N of ~6" chip, chip answers (He/him · She/her, province, heir chips with
  +/−, parents, siblings, assets), back and skip. Finished facts go straight into the
  same `computeShares` the calculator uses — the intake itself does no math.
- **Persistent step rail** (`src/components/case-rail.tsx`): 1 Facts → 2 Shares →
  3 Process → 4 Papers. A step lights **only** when the thing exists: facts = a case
  loaded, shares = the engine returned Σ=1, process = the route pane was really opened,
  papers = a draft was actually generated. Completed steps are buttons that open the
  matching workspace tab.
- **Modes in plain words:** "Fast answer" / "Full case" (default), with "Write a guide"
  moved behind an **Advanced** toggle. Internal ids (`quick`/`deep`/`research`) are
  unchanged, so the API contract is untouched.
- **Tool cards collapsed** to one human line — "✓ Calculated shares for 4 heirs" — with
  the real detail (`faraid_engine.compute → 4 heirs, Σ=1`) behind a disclosure.
- **G3, one next step per reply:** each agent reply ends with exactly one button that
  walks the rail — "Next: see the process →" then "Next: prepare papers →".
- **Confirm gate retitled:** "Check these facts before we prepare your papers".

### C. Drafts gallery
Each card now states **Who needs this · What you get · Office · Fee · Time**, all read
from the template pack (`draft-templates.json`): fee from `fee_note` (falling back to a
"free" statement in `process_note` for the ombudsperson pack), time from the first
sentence in `process_note` that carries a day/week/month figure. A field the pack does
not state renders as **"Fill before filing"** in amber — never invented, never blank.
The single card button is now "Prepare this application".

### D. Providers (your "groq and gemini groq as fall back")
Groq now leads and Gemini is the fallback: `['groq','gemini','cerebras','openrouter','offline']`.
The reason is measured, not assumed — the Gemini credential in production is **free
tier** (`quotaId …-FreeTier`, 20/day) and sits at `429 RESOURCE_EXHAUSTED` most of the
day, while Groq answers. Both stay in the chain, and `LLM_PROVIDER_ORDER` overrides the
order without a deploy. Live proof: `POST /api/agent` → `provider: groq`.
Engine math, masking and draft legal text are untouched.

## 2. Acceptance evidence

### Homepage (production, headless Chromium)
| Check | Result |
|---|---|
| H1 renders | "Someone passed away. Claim your rightful share — step by step." |
| ONE filled primary above the fold | **1** (computed background `rgb(15,76,70)`, ≥60×26px, top 532px) |
| 4 situation cards deep-link | `/agent?intent=get_share` · `/hisse` · `/agent?intent=challenge_transfer` · `/agent?intent=papers` |
| Dead links | crawled **14** internal hrefs from home → **0** ≥400 |
| Urdu | `html dir="rtl"`, H1 is the Urdu headline |
| Console errors | **0** |

### Agent (production)
| Check | Result |
|---|---|
| First-run choices, not blank chat | **3** choice cards |
| Guided progress chip | "Question 1 of ~6" … "Question 6 of ~6" |
| Rail advances | after intake `facts=done shares=done`; clicking **Next: see the process** → `process=done`; **Next: prepare papers** → `papers=current`; a generated draft sets `papers=done` |
| One next step per reply | `[data-testid="reply-next"]` count = **1** ("Next: see the process →") |
| Tool cards collapsed | `data-expanded="false"`, text "✓ Calculated shares for 4 heirs Details" |
| Console errors | **0** |

### Real-device size and language
| Check | Result |
|---|---|
| 360px `/`, `/agent`, `/drafts` | horizontal overflow **0px** on each, mobile Library menu present |
| RTL Urdu | correct, Nastaliq on new copy |

### Lighthouse (accessibility, production build)
| Page | Score |
|---|---|
| `/` | **100** |
| `/agent` | **97** |
| `/hisse` | **100** |
| `/drafts` | **96** |

### Regressions: none
```
 ✓ tests/unit/engine-vectors.test.ts        (57 tests)
 ✓ tests/unit/upstream/golden.test.ts       (52 tests)
 ✓ tests/unit/phase4-drafts.test.ts         (51 tests)
 ✓ tests/unit/llm-chain.test.ts             (7 tests)
 ✓ tests/unit/injection.test.ts             (18 tests)
 Test Files  27 passed (27)
      Tests  489 passed (489)
```
`npx tsc --noEmit` clean. Harness: `scripts/smoke-6.5b.mjs` → **19/19 checks pass**
against the production URL. Screenshots: `docs/screenshots/phase6.5b-home-en.png`,
`-home-ur.png`, `-agent-firstrun.png`, `-agent-intake.png`, `-agent-rail.png`,
`-agent-rail-papers.png`, `-360-home.png`, `-360-agent.png`, `-360-drafts.png`.

### Live smoke (production)
`/ 200` · `/agent 200` · `/hisse 200` · `/drafts 200` · `/guides 200` · `/laws 200` ·
`/rights 200` · `/sources 200` · `/about 200` · `/calculator 301` · `/hisse-calculator 301` ·
`/api/health status ok` · `/api/content/sources` 47 · `POST /api/agent` → `provider: groq`.

## 3. Honest deltas (R4)

- **Two test assertions changed, both intentional and both explained in the test file:**
  `llm-chain.test.ts` asserted "gemini success → gemini" and "gemini down → groq". With
  Groq first by design, those two now read "both up → groq first" and "groq down → falls
  back to gemini", and a third test proves `LLM_PROVIDER_ORDER` restores Gemini-first
  without a deploy. No engine or golden vector was touched.
- **Two of my own new checks failed on the first run and were fixed, not relaxed:**
  (a) the reply's Next button never appeared because the welcome screen still won after
  the intake produced a message — the welcome now requires no case *and* no intake;
  (b) the rail claimed "Process done" as soon as a province existed, which was untrue —
  Process now lights only after the route pane is opened. The first harness assertion for
  that step was also wrong (it expected Process done on a fresh demo case); it was
  rewritten to assert what the brief actually requires, that the rail *advances*.
- **First run vs. every run:** because the case travels in localStorage, an existing case
  correctly suppresses the first-run choices — a returning user lands on their chat and
  rail. If you want the three choices to reappear on every visit, say so and it is a
  one-line change.
- **Urdu parity:** every new homepage, agent, intake, rail and drafts string exists in
  en/ur/roman in `src/lib/home-copy.ts`, `src/lib/agent-copy.ts`, and the gallery keys in
  the three dicts. Existing older copy was not retranslated.
- **Section C (calculator wizard) was not attempted** — the timebox put it last and the
  three must-haves plus the drafts gallery consumed the window. `/hisse` is unchanged
  and still passes a11y at 100.
- `/drafts` at 96 (not 100) is the honest number: the remaining items are label/contrast
  nits inside the studio's dense tables, not on the new gallery cards.

## 4. Repo state

- `main` = **`7930be2`** (squash of PR #10). CI: `tsc · tests · build` green,
  `Deploy to Vercel (production)` green → alias moved to the new build.
- New files: `src/lib/home-copy.ts`, `src/lib/agent-copy.ts`,
  `src/components/guided-intake.tsx`, `src/components/case-rail.tsx`,
  `scripts/smoke-6.5b.mjs`, and the 6.5B screenshots.

---

**GO?**
