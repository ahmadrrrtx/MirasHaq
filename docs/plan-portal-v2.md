# PLATFORM v2 PLAN — "Government-grade institutional portal" (MirasHaq)

**Owner:** ED + DL · **Method:** frontend-design → impeccable → writing-plans · **Supersedes:** design-spec §2 IA (extends it to §11) · **Hard deadline:** code freeze **noon 4 Dec**; submit **9:00 PM PKT Fri 4**.
**Red line:** we adopt the *institutional style* of official portals — we NEVER impersonate one. A permanent notice — **"Independent educational platform · not a government website · not legal advice"** — ships in the shell of every page (phishing clones of gov.pk are an active National-CERT alert topic; masquerading would be both unethical and a submission risk).

---

## 1. Research digest (what "government website" actually means)

### 1a. Pakistan's official standard — NITB *Guidelines for Government Websites V1.0*
Source: [nitb.gov.pk — Guidelines for Government Websites V1.0 (PDF)](https://nitb.gov.pk/SiteImage/Misc/files/Guidelines%20for%20Government%20Websites%20V1.0%20Final.pdf)

| NITB rule | Our application |
|---|---|
| Common elements on **every** page: official identity (name+logo), link to pakistan.gov.pk, site search, contact, single-click home, nav/sitemap | `SiteHeader` (seal ≥64px + wordmark + Urdu name), footer link to pakistan.gov.pk as "reference portal" (clearly labelled), client-side search (guides+sources), Discord contact, nav on every page |
| Reusable design elements for uniformity | One component library (§4) + design tokens — no per-page one-offs |
| Homepage: user-focused, **minimum content**, major elements highlighted, avoid needless scrolling | Portal home: hero + 4 service cards (Hisse/Raasta/Papers/Haqooq) + trust row + demo CTA — nothing else above the fold |
| Navigation on every page, intuitive hierarchy, **short specific titles**, distinct from content | Sticky `MainNav`: Home · Calculator · Guides · Haqooq · Sources · Demo · About |
| Content readable, organized, **scannable**; links clear/consistent/underlined | Section numbering, tables for fees/routes, `SourceChip` under every claim, link style token |
| No commercial advertisements | No ads/trackers (already a product red line) |

### 1b. Global gov best-practices (trust = performance + accessibility + plain language)
Sources: [shadowdigital — Gov website examples 2026](https://www.shadowdigital.cc/resources/best-government-website-design-examples) (Canada.ca, GOV.UK, gov.sg benchmarks) · [digital.gov — "To build trust, aim for easy"](https://digital.gov/2022/12/13/to-build-trust-aim-for-easy) · [newtarget — gov design best practices](https://www.newtarget.com/web-insights-blog/government-website-design-best-practices/) · [vitalup — gov color codes](https://vitalupmarketing.com/the-color-codes-ui-themes-to-include-in-your-website-if-you-are-a-government-agency/)

- **Performance is a trust signal** — slow = institutional neglect. Our stack (static pages, bundled knowledge, engine-only report) stays lean; guides pages are SSG (zero runtime cost).
- **WCAG 2.2 AA minimum**, keyboard + screen-reader, contrast ≥4.5:1 — we already ship focus rings, live regions; the audit formalizes it.
- **Plain language**, written per language (not translated structure) — our copy deck: EN structure + Urdu labels + Roman input, per `urdu-voice-copy`.
- **Consistency** is the #1 institutional failure mode — one token file, one component set.
- **Palette guidance:** navy/white/gray primary + gold/green accent for authority. **Our brand already fits:** deep teal `#0f4c46`-family header/footer, paper `#faf7f2`, white cards, **gold** CTA accents, teal-700 links — Pakistan-adjacent green without copying the flag.

### 1c. The impersonation trap (why we look official but say we're not)
Sources: [brandsynario — fake gov.pk sites](https://www.brandsynario.com/news/pakistan/fake-government-websites/) · [techx.pk — National CERT alert](https://techx.pk/national-cert-fake-government-websites-nadra-fbr-fia-phishing-pakistan/)

National CERT (Oct 2026) is actively warning about clones of nadra.gov.pk/fbr.gov.pk. **Rule for v2:** institutional chrome + seal + formal document styling = trust; any implication of being *the government* = hard no. Footer carries: *"Yeh MirasHaq ek mustaqil taleemi (educational) platform hai — kisi sarkari idaray se wabasta nahi. Official confirmation zaroori."*

---

## 2. Design direction — "Institutional Portal" (design-spec §11 draft)

**One-line aesthetic:** *Pakistan-ka official-document feel — deep teal masthead, paper-white body, gold accents, numbered sections, every claim stamped with source+date.*

```
┌─ UtilityBar (deep teal, 32px): اردو/Roman/EN · A- A A+ text size · "Not legal advice" chip · Last updated 2026-12-01
├─ Masthead (paper, bordered): [seal ≥64px] MirasHaq · میراث حق · "Pakistan ka sourced inheritance & succession guide"
│                              [Search: guides, fees, sources…]
├─ MainNav (deep teal bar, white text, sticky): Home · Hisse Calculator · Guides · Haqooq · Sources · Demo · About
├─ Breadcrumb (inner pages): Home › Guides › Succession Certificate (NADRA)
├─ Content (max-w-5xl, numbered sections, white cards on paper)
└─ Footer (deep teal, 4-col): Quick links · Disclaimer+not-gov notice · Sources(14)+engine version · Contact(Discord)
                              + "Reference: pakistan.gov.pk" link (labelled reference, not affiliation)
```

**Report = official document treatment (the hero screen):**
- **Letterhead:** seal + wordmark + "Report of Shares & Succession Route" + **Reference No.** `MH-26-<random>` + generated date + jurisdiction badge
- **Table of contents** (1. Hisse · 2. Raasta · 3. Papers · 4. Haqooq · 5. Sources)
- Numbered section headings, tabular share table (heir | fraction | % | rule), signature-style footer: engine version · disclaimerId · "computer-generated, verify with official sources" · page 1/1
- Print stylesheet already keeps source URLs — letterhead prints too

**Typography/tokens:** headings 600–700 weight, slight letter-spacing (institutional); body 16px/1.6; Urdu blocks Noto Nastaliq (existing RTL rule); numbers tabular-nums in tables.

---

## 3. Information architecture v2 (portal)

```
/                     Portal home (hero + 4 service cards + trust row + demo + stats)
/flow                 Guided calculator (restyled: gov-form fieldsets, formal step bar)
/report               Official-document report (letterhead, TOC, numbered sections)
/guides               Guide hub (cards)
/guides/[slug]        AUTO-GENERATED SSG pages from knowledge JSON:
                        nadra-sc · frc · intiqal-punjab · society-transfer · vehicle · bank-sc · overseas-poA
                      (each: steps table, fees table, authority, SourceChips, caveat callout)
/rights               Rights & ombudsperson hub (rights-rules flags + 4 jurisdiction cards)
/sources              Full citation index (14 sources: title, publisher, date, link)
/about                How it works (engine vs LLM), team charter, contact, FAQ
/disclaimer           Full disclaimer + not-a-government-notice + privacy (no storage)
```

**Why this shape:** NITB wants information organized "in a few steps"; judges' criteria (end-to-end, shippability, use-of-agents) are all demonstrable from the portal home in ≤3 clicks; guides pages **cost zero authoring** — they render the same JSON the report already cites (single source of truth, legal-gate keeps them honest).

---

## 4. Component system (frontend-design skill — build once, use everywhere)

| Component | Replaces |
|---|---|
| `SiteHeader` = UtilityBar + Masthead + Search | per-page ad-hoc headers |
| `MainNav` (sticky, aria-current) | scattered Link buttons |
| `Breadcrumb` | none |
| `SiteFooter` (4-col + notices) | tiny text footers |
| `ServiceCard` (icon, title, one-liner, CTA) | home CTA cluster |
| `SectionCard` + `SectionHeading` (numbered) | current `Section` (kept, extended) |
| `DataTable` (fees, shares, routes — responsive stack on mobile) | ad-hoc ul/li tables |
| `NoticeBar` (variants: disclaimer · not-gov · vacancy · offline) | one-off amber boxes |
| `SourceChip` (existing) | — |
| `DocumentLetterhead` + `ReportTOC` | report header block |
| `StepProgress` (formal numbered bar) | current dots |
| `FormFieldset` (legend + hint + error) | flow inputs |
| `TextSizeControl` (A- A A+ → html font-scale, persisted) | none |

Tokens extend `globals.css`: `--mh-deep: #0f4c46`, `--mh-gold: #b45309` (existing amber family), borders, focus, table styles.

---

## 5. Migration plan — fits the freeze (cut order defined)

### M0 — "Looks like a professional platform" (tonight, 1 Dec — submission-critical P0)
1. `SiteHeader` + `MainNav` + `SiteFooter` + `Breadcrumb` shell wrapping every route (incl. error/404).
2. Portal home rebuild: hero + 4 `ServiceCard`s + trust row (source chips) + not-gov `NoticeBar`.
3. Report → letterhead + TOC + numbered sections + ref number (keep all data logic untouched).
4. Utility bar with language toggle (visual for now — full wiring in M1) + text-size control.
5. **Gate:** 243 tests green · tsc · build · keyboard walk-through · screenshots (new pack).
**Cut if slipped:** search (M1), text-size (M1).

### M1 — The platform (2–3 Dec, P1)
1. `/guides` + `/guides/[slug]` SSG from `knowledge/*.json` (+ legal-gate already validates their sourceIds).
2. `/rights`, `/sources`, `/about`, `/disclaimer` pages.
3. Flow → `FormFieldset` gov-form restyle + bilingual labels pass (`urdu-voice-copy`).
4. Search (client-side index over guides+sources JSON).
5. Language toggle wiring (EN ↔ UR labels for nav/sections; Roman stays input mode).
**Cut if slipped:** search, language wiring → keep static EN+UR labels.

### M2 — impeccable + acceptance (4 Dec morning, before freeze)
1. `impeccable`: `/critique` → `/audit` → `/polish` across Home/Flow/Report/Guides + a11y matrix (contrast, focus, TalkBack labels, live regions).
2. Full suite + PRD §7 6/6 re-demo · NITB checklist table ticked (§1 below) · screenshot pack v2 · video re-record if visuals changed materially.
3. LC re-pass on new footer/not-gov wording.

### M3 — Post-event (NOT committed to judges)
Real search index · share-by-link (hash-only graph) · PWA offline shell · counsel disclaimer review · domain (avoid .gov.pk — use .pk/.com) · analytics-free usage stats.

---

## 6. Skills invoked & team assignments

| Role | M0 | M1 | M2 |
|---|---|---|---|
| **DL** (UI) | Header/Nav/Footer tokens, letterhead | guides template, cards | impeccable critique/polish |
| **FE** (flow) | shell wiring, breadcrumbs | form fieldsets, text-size | a11y matrix |
| **CL** (copy) | nav/footer labels en+ur+roman | guides intros, about/disclaimer copy | plain-language pass |
| **LC** (claims) | not-gov + disclaimer wording | guides = JSON-driven (auto-cited) | final legal-gate run |
| **QA** | suite green + keyboard walk | SSG page smoke tests | full acceptance re-run |
| **SL** | header CSP unaffected, links noopener | search has no injection surface (textContent only) | security-gate re-run |
| **PS** (acceptance) | screenshot pack v2 | PRD §7 re-demo on portal | NITB checklist sign-off |
| **ED** | scope/cut decisions | scope | freeze noon 4 Dec |

Skills used: **writing-plans** (this doc) · **frontend-design** (component process, tokens) · **impeccable** (M2) · **urdu-voice-copy** (bilingual labels) · **source-card-author** (guides pages) · **legal-claim-gate** (auto on JSON-driven pages) · **webapp-testing** (smoke) · **verification-before-completion** (each M-gate).

---

## 7. Acceptance for Platform v2 (Definition of Done)

- [ ] **NITB checklist:** identity on every page · pakistan.gov.pk reference link · search · contact · single-click home · distinct nav · short titles · scannable tables · consistent links · no ads
- [ ] **Not-gov + not-legal disclaimers visible on every page AND in print/export**
- [ ] Existing **243 tests green**, tsc, build; PRD §7 6/6 demonstrable from portal home in ≤3 clicks
- [ ] Keyboard-only complete journey; contrast ≥4.5:1; live regions intact (M2 audit table attached)
- [ ] Report prints with letterhead + source URLs + disclaimer (print test = screenshot)
- [ ] Screenshot pack v2 + demo video updated for submission
- [ ] No impersonation language anywhere (grep: "official website of", "sarkari", "govt of" → none)

## 8. Risks & cut order

| Risk | Mitigation |
|---|---|
| Redesign eats freeze window | M0 scoped to 4 files + 2 pages; cut order: search → language wiring → guides index polish; **never cut:** shell, letterhead, disclaimers, tests |
| Breaks working product | All data/engine/report logic untouched — presentation-only refactor; suite green at every milestone |
| Looks like phishing clone | Mandatory not-gov notice + no .gov.pk domain + no national emblems (we use our own girih seal only) |
| Brand drift | Seal usage rules (design-spec §9) unchanged: ≥64px raster, never recolored |
| Bilingual quality | CL reviews all nav/footer strings before M1 merge (not machine-translated structure) |
