# Phase 6 — Content & legal research · delivery report

**Branch** `phase/6-content` · **PR #6** https://github.com/ahmadrrrtx/MirasHaq/pull/6 · **commit** `aa9551f`
**CI** run `47202024943` — tsc · unit gates · production build: **success**
**Date** 1 Dec 2026 · **Deadline** Fri 4 Dec, 11:59 PM PKT

---

## 1. What shipped

### 1.1 Guide schema (brief §1)

`src/lib/guides.ts` + `knowledge/guide-flagships.json`, rendered by a rewritten
`src/components/guide-body.tsx`. Every section in the brief exists, and every claim inside a section
carries its provenance:

| Brief item | Where | Provenance behaviour |
|---|---|---|
| Overview | `overview.en / .ur` | page-level sources block |
| Who it's for | `whoFor.list` **and an explicit “Not for”** | clarifies the wrong-route reader |
| Legal basis (act + sections + source IDs) | `legalBasis` + source chips | chip = `sourceId · fetchedAt` |
| Steps (office, token, fees, timeline) | `stepsDetail[]` | **per-step** `sourceIds` |
| Printable document checklist | `checklist[]` + print button | **per-item** `sourceIds` |
| Costs — STATUTORY vs OBSERVED | `costs[]` with `kind` | each row: sourceId + fetched date, amber `unverified` flag |
| Pitfalls | `pitfalls[]` | per-pitfall `sourceIds` |
| FAQ | `faq[]` | per-answer `sourceIds` |
| Related draft templates | `relatedDrafts[]` → `/drafts?template=<id>` | ids validated against `draft-templates.json` |
| Sources with fetch dates | `sources[]` | chips + dated rows |
| Urdu version | every field mirrored (`*Ur`, `.ur`) | gate: Urdu script present for each section |
| Last-reviewed date | `lastReviewed: 2026-12-01` | shown under the title |

### 1.2 Three flagship guides, full depth (brief §2)

| guide | route | legal basis wired in |
|---|---|---|
| `sc-certificate` | NADRA Succession Facilitation Unit, uncontested | Succession Act 1925 **Part X ss.370, 371, 372, 373, 375, 380, 381, 383, 384** + LA&SC Act 2020 **s.3, s.6 (≈14-day notice, biometrics, same effect), s.9 (fees), s.10 (court fallback)** |
| `intiqal-punjab` | tehsil mutation (PLRA practice) | PLRA mutation practice + **MFLO 1961 s.4** (pre-deceased child's children take the share) + **SC 13 Nov 2026 directions**: FRC before attestation, notice to all heirs incl. daughters, woman revenue officer; Art.120 six-year clock runs from the denial being brought home |
| `women-remedies` **(new)** | four doors | **Punjab Act X/2021** (ss.2, 4, 5, 6, 7, 8, 9, 11) · **KP Act XLIV/2019** (ss.1, 2, 4, 5, 6, 7, 8, 9, 13) · **IDA 2005** (ss.3, 4, 5, 6, 7, 8, 8A) · **Succession Act 1925 Part VII** (ss.192, 193, 194, 195, **205 six-month limit**, 208, 209) · civil suit · **TPA s.41 / s.53A / ss.122–129** for the “he says it was gifted/sold” answer |

**Punjab vacancy answered honestly** (this is the paragraph the brief asked for, on the page): the post
was vacant from **May 2025**; **Dr Najma Afzal Khan** was appointed **8 April 2026 for four years —
under the Protection against Harassment Act 2010**, after Lahore High Court intervention; **4,000+
inheritance claims** were still pending in spring 2026; and the Lahore High Court held the Act's
parallel-regime provisions (s.11 no-injunction bar) **ultra vires** in late 2025, with an amended Act
awaited. The guide says plainly: the property law is still in force and a complaint can still be filed,
but do not plan a year around the sixty-day preference.

The other seven guides (`frc`, `bank-sc`, `society-transfer`, `vehicle-transfer`, `overseas`, `fees`,
`asset-routing`) keep their routing content, gain checklists + related-draft links + last-reviewed
stamps, and carry the honest banner **“Depth upgrade in progress”** rather than padded text.

### 1.3 Laws page (brief §3)

Corpus **663 → 697 rows**, all with `sourceId`, `fetchedAt`, `verbatim`:

```
Succession Act, 1925 ................................. 16 rows (Part X ss.370–384 + Part VII ss.192–209)
Khyber Pakhtunkhwa Enforcement … Act, 2019 ........... 9  (Act XLIV of 2019)
Punjab Enforcement of Women's Property Rights 2021 ... 8  (Act X of 2021)
Illegal Dispossession Act, 2005 ...................... 7  (ss.3–8A)
Guardian and Wards Act, 1890 ......................... 7  (ss.7, 12, 17, 19, 24, 25, 39)
Letters of Administration & SC Act, 2020 ............. 5  (Act VI of 2020, ICT)
Transfer of Property Act ............................. + s.53A   (ss.1–19 filler trimmed)
```

* New act chips on `/laws`: Succession, LoA & SC 2020, Punjab Women Property 2021, KP Women Property
  2019, Illegal Dispossession 2005, Guardians & Wards 1890 (plus the original four).
* **Official PDF links** in a collapsible “Official full texts” block: SJA Succession Act, Pakistan Code
  TPA, Pakistan Code LA&SC 2020, Punjab Code list, KP Code Act XLIV/2019, SJA IDA 2005, G&W 1890,
  NADRA SFU.
* **Labelling, EN + Urdu**: dataset rows show `official text`; the newly added rows show
  `summary of official text` plus the page note *“MirasHaq plain-English summaries of the official text
  — not an official translation. The linked PDF is the law.”*
* Provenance block in `statutes-index.json` `_meta.provenance` + `_meta.selection` (what was included,
  what was trimmed and why, and that no Part is complete).

### 1.4 Sources hygiene (brief §4)

* `kind` on all **47** sources: **legal 13 · commentary 27 · OBSERVED 2 · dataset 1 · engineering 3**
  (MDN + browser-support = engineering, Reddit = OBSERVED and its `relevance` string says
  “never used as a legal basis”).
* `/sources` groups by kind, shows the source id, and ambers anything **older than 90 days**.
* **SC date corrected** — the brief's “SC 15 Nov 2026” was the *Dawn publication* date. The judgment is
  ***Mst. Meraj Bibi v. Mst. Zar Gula*, C.A. No. 909/2013** + 18 connected matters, 5-judge Larger
  Bench, **announced 13 Nov 2026 at Lahore**. Because the case name and number were found, **no
  UNVERIFIED badge is needed**; the source note records the correction explicitly.
* **Punjab vacancy re-dated to 1 Dec 2026** from the official site (`ombudsperson.punjab.gov.pk`, two
  Acts, phone 042-99233348-50) plus the April 2026 appointment reporting; the canonical
  `exists_but_office_vacant` status and the “still file” caveat are preserved for the existing gate.

### 1.5 Research mode = guide drafting, never auto-publish (brief §2)

`src/lib/guides/draft-pipeline.ts` → `POST /api/agent {guideDraft:{slug,locale}}` →
`GuideDraftPanel` in `/agent` research mode.

```
outline (deterministic, 6 sections)
  → retrieve (statute corpus + the guide's own pack; same input ⇒ same passages)
  → draft (temperature 0, prompt contains ONLY the numbered passages — no client text, no history)
  → citation-check (sentence level)
  → human review (checkbox)  →  local .md export
```

The gate, stated precisely: a sentence is **CITED** only if (a) it carries a `[Pn]` tag, (b) that tag is
in the retrieved set, (c) every `src-…` tag exists in `sources.json`, and (d) **no number appears in the
sentence that is absent from the text of the passage it cites**. Everything else is **UNSOURCED**, shown
in amber with the reason. The endpoint has its own rate limiter (4/min), returns
`publish: false, needsHumanReview: true`, and **writes nothing** to the guide bundle — publishing is a
reviewed commit, not a button.

---

## 2. Acceptance criteria — evidence

| Criterion | Status | Where |
|---|---|---|
| 3 flagship guides render with checklists + related drafts | **PASS** | `tests/e2e/phase6.spec.ts` (3 cases) + `docs/screenshots/phase6-01…05` |
| Laws search finds “s.372” | **PASS** | `tests/unit/phase6-content.test.ts` LC-6.6 + e2e + `phase6-06-laws-s372.png` |
| No legal claim without a source ID or amber badge | **PASS** | LC-6.3 (every step/cost/FAQ/pitfall has `sourceIds`; every cost has sourceId+date or `unverified`) + `LC-6.9` UI emoji gate |
| Show 3 example claim → source traces | **PASS** | §3 below |
| Report ends with GO? | **PASS** | §6 |

---

## 3. Three claim → source traces (verbatim from the shipped content)

**Trace 1 — the certificate fee**
> claim: *“Succession certificate fee — estate Rs 100,000 or more: **Rs 20,000**”* (`kind: STATUTORY`)
→ `sourceId: src-act2020-nadra` (Pakistan Observer, Q&A on Act VI of 2020) `fetchedAt 2026-11-27`
→ rendered as a chip `pakobserver.net · 2026-11-27` + `fetched 2026-12-01`
→ the row's own note keeps the honesty: *“Set by the rules to the 2020 Act; the Act itself fixes no
figure.”* (the Act-level claim comes from `src-act2020-nadra` s.9, the figure from the rules summary)

**Trace 2 — the market-rent remedy**
> claim: *“On conclusion the Ombudsperson may direct the person who deprived her to pay the market rent
> for the whole period she was kept out.”* (Punjab guide, Costs + step 2)
→ `src-punjab-act-x-2021-official` (official Act text) `fetchedAt 2026-12-01`
→ section row `Punjab Enforcement … 2021, s.8` in `statutes-index.json` (`verbatim: false`,
`sourceId: src-punjab-act-x-2021-official`)
→ `/laws` renders it as `summary of official text · fetched 2026-12-01` with the official PDF linked.

**Trace 3 — the limitation clock**
> claim: *“Article 120's six-year clock runs from the date the denial is brought home to her, not from
> the mutation date.”* (intiqal guide, Pitfalls #1)
→ `src-tribune-sc-case` **and** `src-dawn-sc-2026` (both `fetchedAt 2026-12-01`)
→ both name the case: ***Mst. Meraj Bibi v. Mst. Zar Gula*, C.A. 909/2013**, Larger Bench, announced
**13 Nov 2026** — and the source note records that the brief's “15 Nov 2026” was the publication date.

---

## 4. Gates

| gate | result |
|---|---|
| `tsc --noEmit` | **0 errors** |
| `vitest run` | **488 / 488** (27 files; +28 phase6-content, +14 phase6-draft-pipeline) |
| Playwright (full, no screenshots spec) | **35 / 35** |
| Playwright phase6 acceptance | **9 / 9** |
| `next build` | **0** — 23 routes, 10 SSG guides |
| UI emoji (source scan) | **0** (also stripped the pre-existing 💰 ⚠ 🖨 💾 📄 📞 🌳 📋 🔊 🤖 🚩) |
| corpus provenance / no-498 red line | green |
| CI on `aa9551f` | **success** (tsc · unit gates · production build) |

Screenshots: `docs/screenshots/phase6-01-sc-guide-top.png` … `phase6-09-research-draft.png`
(flagged guide sections, checklist, intiqal steps, women costs split, related drafts, `s.372` search with
provenance stamp, sources split, research panel, drafted claims with the review gate).

---

## 5. Incident disclosure — git object store

The workspace snapshot restored `.git` **without `.git/config`** and with a corrupted object store
(`wrong index v2 file size`, `bad sha1 file`), so `git status`/`log` failed after the content work was
done. Recovery: the repo is a **SHA-256 repository**, so `.git` was re-initialised with
`git init --object-format=sha256`, the remote re-added, and `main` re-fetched from origin
(`b719995`, Phase 5) before branching. **No work was lost** — the working tree was intact and is fully
committed in `aa9551f`. The broken store is preserved at `/tmp/git-broken-backup` for the record (not
part of the snapshot).

---

## 6. GO?

Phase 6 is complete and every acceptance criterion has a test or a screenshot behind it. PR #6 is open
with CI green; nothing is merged until you say so.

**GO to merge `phase/6-content` into `main`?**
