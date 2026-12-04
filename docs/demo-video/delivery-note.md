# MirasHaq — demo video delivery note
**File:** `mirashaq-demo-v0.1-beta.mp4` · 1920×1080 · 30 fps · H.264 High 4.1 · AAC 48 kHz stereo · **4:47** · 33 MB
**Captions:** burned in (58 pt, phrase-timed, one persistent `MirasHaq · v0.1.0 BETA · early beta` bug, one scene label per section)
**Sidecar:** `mirashaq-demo-v0.1-beta.srt` (107 cues) for platforms that take their own caption track
**Thumbnail:** `thumbnail.png` (1280×720, taken from 0:47)
**Chapters:** `chapters.txt`
**Evidence:** `contact-sheet.png` — 12 frames across the whole runtime
**Script & plan:** `video-plan.md`, `narration.json` (verbatim VO, 10 scenes)

---

## Chapters

| Time | Section |
|---|---|
| 00:00 | Cold open — the problem, one promise, "early beta, this is the whole thing" |
| 00:23 | Homepage — one question, **one** action, the privacy line |
| 00:43 | Situations — four cards, plain word first, legal term second |
| 01:13 | **Agentic intake** — three choices, one question at a time, progress chip, asks only what's missing |
| 01:54 | **Deterministic shares** — the rail, engine card, Σ = 1 |
| 02:33 | Process + sources — NADRA / court s.372 / revenue office, fee, office, time, source chip with fetch date |
| 03:05 | Papers + human gate — templates, gate, fractions from the engine, verification checklist |
| 03:52 | Evidence — 489 tests, 57+52 vectors, a11y 97–100, 47 sources, Σ=1, 0 console errors |
| 04:17 | Boundaries — the four refusals |
| 04:36 | Beta ask — where the route breaks in your province |

---

## Why it is agentic (the argument the video makes, in order)

The video is built as a proof chain rather than a feature tour, because the audience is advanced beta users who discount marketing language.

1. **The agent has state, not just a prompt.** First run is three choices; the guided path is one question at a time with a progress count, chip answers, back and skip. It composes a **structured case object**, and everything downstream — the engine, the rail, the drafts — runs on that object, not on a sentence in a chat log. *(0:52–1:13 shows the intake; 1:13–1:54 shows the object producing shares.)*
2. **It tracks its own gaps.** The agent receives the known/missing slot list with every turn, so it asks only for what the case is missing. That is the difference between an agent and a form: the form asks every field every time. *(Narration: "Watch what it does not ask.")*
3. **It is grounded and refuses to guess.** Answers carry source ids with fetch dates; an unsourced answer renders an explicit *unverified* badge instead of being smoothed over. The routing pack answers per asset per province — NADRA unit, district court under s.372, revenue office for mutation — each with office, fee and waiting time.
4. **It cannot invent the thing that matters.** The Islamic shares come from a deterministic rules engine pinned by 57 engine vectors and 52 upstream golden tests. The model's role is intake and explanation; it is structurally unable to compute or fudge a fraction. The result self-checks: **Σ = 1**.
5. **It stops for a human.** Before any paper is generated, a confirm gate must be ticked ("Check these facts before we prepare your papers"); before any download, a five-line verification checklist. A wrong name on a court petition costs a hearing, so the product is designed to be slow exactly there.
6. **The rails are visible.** The Facts → Shares → Process → Papers rail lights a step only when the underlying thing exists — facts when a case is loaded, shares when the engine returns, process when the route pane is actually opened, papers when a draft was generated. No optimistic checkmarks anywhere in the UI.

**What the video deliberately does not claim:** no user counts, no "legally valid documents", no revenue, no coverage promise for every province. The end card asks for exactly the feedback the tests cannot produce — where the route breaks in your district.

---

## How it was made (reproducible)

```
node scripts/demo/record.mjs      # Playwright → /home/user/video/frames/<scene>/*.png (live prod URL)
python3 scripts/demo/cards.py     # title / evidence / boundaries / end cards (PIL, product brand tokens)
# narration: docs/demo-video/narration.json → one TTS clip per scene in /home/user/video/audio
python3 scripts/demo/edit.py      # per-scene re-time to narration, concat
python3 scripts/demo/finalize.py  # captions (ASS), fades, loudness, final mux
```

Technical notes worth keeping:
- Playwright screenshots never include the OS pointer, so the recorder injects a brand-teal arrow cursor, a click ripple and a teal spotlight outline. Without them the video looks like a slideshow of screenshots.
- Each scene's picture is forced to be ≥ its narration length; if the recorded footage is shorter the tail is ping-ponged rather than frozen, and if it is longer the frames are resampled evenly. This is what keeps audio and picture from drifting apart over 4:47.
- libass stacks `Dialogue` events on the same layer, which is why an early cut showed the version bug repeated ten times. There is now exactly one bug event spanning the whole runtime.
- Captions: 58 pt DejaVu Sans, ≤ 38 characters per line, 1.25–4.4 s per cue, bottom-centre, 64 px safe margin.
- Audio: narration peaked at −4.3 dBFS, mean −21 dB, loudness-normalised to −16 LUFS; no music bed (nothing to duck against, and it keeps the voice intelligible on phone speakers).

## Known limitations (honest)

- **Urdu is not narrated.** The Urdu homepage appears on screen (0:43 area of the cut is EN; the Urdu pass is in the recording set but the VO is English only). An Urdu VO would need a separate `add_voice` pass and a second edit.
- **The cursor is synthetic** — it is drawn by the recorder, not captured from a human hand. It follows real hover paths and the clicks are real clicks, but the easing is authored.
- **No live model answer is shown as text.** The agent replies visible on screen are the deterministic engine + workspace output. The video explains the LLM's role rather than showing a generated paragraph, because the production Gemini key is free-tier and rate-limited; showing a cached answer as "live" would have been dishonest.
- **Lighthouse numbers** (97–100) and the test counts are from the 6.5B run on this exact build; they are quoted, not re-measured at export time.
