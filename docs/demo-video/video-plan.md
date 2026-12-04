# MirasHaq — product demo video
## Production plan, script, and edit sheet

**Deliverable:** one MP4, 1920×1080, 30 fps, H.264 + burned-in captions, English narration (American-neutral, calm, confident), ~3:00 (target 2:55–3:10).
**Audience:** early beta, "advanced users" — people who will poke at it. They want: what it does, what is real vs. generated, and *why it is agentic* rather than a form with a chatbot bolted on.
**Version label:** `v0.1.0 · BETA · Phase 6.5` — visible in the lower third for the whole video.
**Rule:** never show a claim on screen that the running product does not actually make. Everything in the script is a real click on the real build; the two places where we *explain* rather than *demonstrate* are marked **[EXPLAIN]** and are backed by the tests in the evidence slide.

---

## 1. Story spine (why this video works)

Advanced users don't buy "AI for inheritance". They buy **systems that can be checked**. So the video is built as a proof chain, not a feature tour:

1. **Hook** — a problem everyone knows (death → money locked → nobody knows the route) and one promise (step by step, every claim sourced).
2. **The wedge** — the share math is **deterministic**, not generated. AI never touches the fractions.
3. **The agentic loop** — the part they came for: *intake → facts → engine → process → papers → verify*, with the agent asking only for what is missing, and a human confirm gate before anything is drafted.
4. **Proof** — live citations on screen, the Σ=1 checksum, the draft table with real fractions, 489 tests including upstream golden vectors, a11y scores.
5. **Boundaries** — what it refuses to do (no legal advice, no CNIC stored, no Reddit as law, official fees only with source + fetch date).
6. **Ask** — beta access, and what feedback is most useful.

**Tone:** engineering demo, not sales reel. Slow enough to read the screen. No music bed under narration except a very low pad (−28 LUFS-ish) so it never fights the voice.

---

## 2. Shot list (timed)

| # | Time | Shot | Screen content | Why it is here |
|---|------|------|----------------|----------------|
| 1 | 0:00–0:12 | Title card | Logo, "MirasHaq · میراث حق", "Sourced inheritance, step by step", `v0.1.0 BETA` | Brand, version, expectation setting |
| 2 | 0:12–0:35 | Homepage hero | Real page, cursor rests on the single primary CTA | Problem + promise + the plain-language positioning |
| 3 | 0:35–0:52 | Situation cards | Hover each of the 4 cards; click "A relative holds everything" | Shows the product meets people at their actual situation, deep-links an intent |
| 4 | 0:52–1:32 | Agent first run + guided intake | Three choices → guided → Q1…Q6 with progress chip | The agentic intake: one question at a time, chips, skips what it knows |
| 5 | 1:32–1:55 | Step rail + shares | Rail lights Facts → Shares; engine card; Σ=1 | Deterministic engine, visible state, checksum |
| 6 | 1:55–2:20 | Process + citation chips | Route pane, source chips with fetch dates | Every claim has a source and a date |
| 7 | 2:20–2:48 | Drafts | 4 templates → demo case → gate → generate → fractions table → checklist | The human-in-the-loop gate and the "AI never invents a share" proof |
| 8 | 2:48–3:05 | Trust / a11y / tests slide | Lighthouse numbers, test counts, source count | Why an advanced user can trust it |
| 9 | 3:05–3:20 | Boundaries slide | 4 "what it will not do" lines | Credibility, legal safety |
| 10 | 3:20–3:30 | End card | URL, beta ask, logo | Clear next action |

*(If narration runs long, cut shot 8's a11y detail before cutting any product shot.)*

---

## 3. Narration script (record this verbatim)

> Pauses are written as `·` — hold about 300 ms. Section headers are for the edit, not spoken.

**1 — TITLE (0:00)**
"Every year, thousands of Pakistani families lose access to money and land that is legally theirs. Not because the law is unclear — because the route is. · This is MirasHaq. It works out each heir's share, shows the exact government process for every asset, and prepares the papers. It is in early beta, and this is the whole thing, end to end."

**2 — HOMEPAGE (0:12)**
"One question, in plain words: someone passed away — claim your rightful share, step by step. · One action on the screen. Everything else on this page is a quiet link or an explanation. Notice the second line: free, no account, and your case never leaves this device."

**3 — SITUATIONS (0:35)**
"Most people don't arrive with a question. They arrive with a situation. 'A relative holds everything and won't divide it.' 'The property was sold without all the heirs.' Each card carries a plain phrase first and the technical term second — share, faraid, possession, qabza — because the person reading this is grieving, not studying law. · Clicking a card doesn't open a help article. It hands the agent an intent, and the agent starts from there."

**4 — AGENT + INTAKE (0:52) [the agentic core]**
"This is the part that makes it an agent and not a form. · There is no blank chat box. First run gives you three choices, and the guided one is a conversation with state: one question at a time, a progress count, buttons instead of typing, and a back button. · Watch what it does *not* ask. It already knows the province from question two, so it never asks again. It asks only for what is still missing from the case — that is the agent tracking its own gaps, not a script. · Every answer builds a structured case object, and that object — not a sentence — is what the rest of the app runs on."

**5 — RAIL + SHARES (1:32) [deterministic math]**
"The rail across the top is the whole product in four words: facts, shares, process, papers. · A step lights up only when the thing behind it actually exists — facts when a case is loaded, shares when the engine returns a result. Nothing here is optimistic. · And the math is not the model. The Islamic shares come from a deterministic rules engine: fifty-seven test vectors and a golden suite pinning the upstream calculator. The agent's job is to collect facts and explain — it is structurally unable to invent a fraction. · The result checks itself: the shares sum to exactly one."

**6 — PROCESS + SOURCES (1:55)**
"Then the real world. For each asset, the actual government route — NADRA's succession facilitation unit, the district court under section three-seven-two, the revenue office for mutation — each with the fee, the office, the waiting time, and the source. · Every chip you see is a fetched page with a date on it. If a source is older than ninety days it is flagged, and if a claim has no source the answer is marked unverified rather than smoothed over."

**7 — DRAFTS + GATE (2:20)**
"Now the papers. Four templates, and each card tells you who needs it, what you get, which office, the fee and the time — read from the template pack, and where the pack is silent it says 'fill before filing' instead of guessing. · Load the demo case, pick the court petition. The facts table pre-fills from the case, and then everything stops: the gate. You confirm the facts are correct, and only then does the generate button unlock. · The shares in the draft are the engine's: one-eighth, seven-tenths, seven-fortieths. They are not written by a language model. · Download is locked behind a five-line verification checklist, because a wrong name on a court petition costs a family a hearing."

**8 — EVIDENCE (2:48) [EXPLAIN]**
"Why this is safe to hand to an advanced user. The engine is deterministic and tested; four hundred and eighty-nine tests pass, including upstream golden vectors for the inheritance math. The site scores ninety-seven to a hundred on accessibility. Forty-seven sources, each with a fetch date. No account, no CNIC, and nothing about your case is stored on a server."

**9 — BOUNDARIES (3:05)**
"What it will not do. It will not give legal advice — every screen says so. It will not use a forum post as law. It will not calculate a share with a language model. And it will not let you download an unchecked document. Those four refusals are the product."

**10 — END (3:20)**
"MirasHaq. Versions and sources on the site. If you are in the beta, the most useful feedback is where the route breaks for your province — that is the part no test can tell us. · میراث حق — ہر دعوے کے ساتھ اس کا ماخذ۔"

---

## 4. Captions (burned in, lower third)

Word-level accuracy matters less than *reading speed*: max 2 lines, max 42 characters per line, ≥1.2 s on screen, no caption over a moving cursor. Style: white text, 92% opacity black plate, 4 px radius, 32 px DejaVu Sans Bold, bottom-centre, 96 px from the bottom edge. The `v0.1.0 BETA` bug sits top-right and never moves.

Caption text = the narration, split by phrase (see `captions.json` generated by the build script). Urdu appears only in the title and end card, in Nastaliq.

---

## 5. Edit sheet

- **Cuts:** hard cuts between product shots; 12-frame cross-dissolve only into the three slide cards (evidence, boundaries, end).
- **Motion:** cursor moves are eased and slowed to ~55% of recorded speed; every click gets a 120 ms 1.06× punch-in keyframe so the eye follows it.
- **Highlight:** a 2 px brand-teal rounded outline animates onto the element being discussed, then fades over 400 ms.
- **Lower third:** scene label bottom-left (`02 · HOMEPAGE`, `04 · AGENTIC INTAKE` …) in 20 px, 70% white, so a skimming reviewer always knows where they are.
- **Audio:** narration −16 LUFS, music pad at −30 LUFS under the whole thing, ducks another 4 dB whenever narration is present. Two 150 ms room-tone gaps at 1:32 and 2:20 to reset the ear.
- **Colour:** nothing. The product UI is the brand; no LUT, no vignette.
- **Text safety:** captions never overlap the rail or the focused control; the highlight is always above the plate, never below.

---

## 6. Build pipeline (all in this workspace)

1. `scripts/demo/frames.mjs` — Playwright 1920×1080, `deviceScaleFactor: 1`, records each shot as a numbered PNG sequence (`/home/user/video/frames/<scene>/<0000>.png`), driving the **production URL**, not localhost.
2. `scripts/demo/cards.mjs` — renders the four title/slide cards as 1920×1080 PNGs with the official icon and brand tokens.
3. `scripts/demo/tts.sh` — one `generate_speech` call per scene (`audio/scene-N.mp3`).
4. `scripts/demo/edit.sh` — per scene: image sequence → H.264 at the scene's audio duration (Ken-Burns only on the cards), concat, burn captions with `ffmpeg drawtext`/ASS, mix narration + pad, write `mirashaq-demo-v0.1-beta.mp4`.
5. `scripts/demo/verify.sh` — `ffprobe` the result: duration, 1920×1080, 30 fps, audio LUFS, caption track present; and a contact sheet of 12 frames for a human eyeball.

**Failure modes handled:** fonts for Urdu may fall back to DejaVu (no Nastaliq on this box) → the Urdu end card uses the product's own rendered screenshot rather than live text, so the Nastaliq shown is the real one from the running app.

---

## 7. What the video will *not* claim

- No user numbers, no "thousands of families helped" — there are no users yet.
- No "legally valid documents" — it produces drafts for review, and the video says so.
- No promise that every province's route is complete; the end card asks for exactly that feedback.
