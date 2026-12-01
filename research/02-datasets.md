# 02 · Free Datasets, Engines & Evidence Corpora
**Role view:** Researchers + Data Engineers · **Date:** 1 Dec 2026

Everything below is free-to-use (license noted). Split by purpose: **(A) runtime** (ships with the product), **(B) engine base** (code we can fork/port), **(C) evidence** (demand/claims, used in docs and claim-cards), **(D) gaps** (what doesn't exist).

## A. Runtime datasets → bundle as versioned, dated JSON

| Dataset | Source | Format we ship | Fetch/verified |
|---|---|---|---|
| Faraid share rules (Hanafi-default: fixed shares, residuary, hijab, aul, radd, umariyyatain, mushtarakah, akdariyyah, wasiyyah 1/3 cap) | Quran 4:11–12 + classical fiqh tables; encoded in engine (§B) | TypeScript rules module + test vectors | Engine port verified 1 Dec |
| NADRA succession checklist + fees | [Dawn 11 Nov 2026](https://www.dawn.com/news/2043817/), [janopk](https://janopk.com/nadra-succession-certificate/), [gnslawassociates](https://gnslawassociates.com/how-to-get-succession-certificate/), [Letters of Administration and Succession Certificates Act 2020 summary](https://pakobserver.net/letters-of-administration-and-succession-certificates-act-2020-by-q-a-minhas/) | `nadra-route.json` (steps, docs, fees Rs10k/20k/Sindh Rs22k/dup Rs5k, 14-day notice, helpline 051-111-786-100 / 1777, succession.nadra.gov.pk) | cross-checked 3 sources |
| Asset→document routing | [lawyerinpakistan.com](https://lawyerinpakistan.com/succession-certificate-in-pakistan/) + [qanoonidastak](https://qanoonidastak.com.pk/succession-certificate/) | `asset-routing.json`: bank/shares/prize bonds→Succession Certificate; land/houses→**intiqal**; society→society transfer (some ask LoA); whole-estate sale→LoA | 2 sources |
| Punjab intiqal (inheritance mutation) docs | [PLRA official](https://www.punjab-zameen.gov.pk/mutationsInfo) (HTTP 200, 1 Dec), [pakera](https://pakera.pk/inheritance-mutation-punjab-intiqal/) | `plra-intiqal.json` — death cert, FRC, affidavit, property details, all heirs' CNICs; **no succession cert on list**; Land Revenue Act ss.42/42-A | official + guide |
| Conflict flags | identityservices.pk claims court SC needed for mutation (contradicts PLRA) | `conflicts.json` — show both, PLRA wins for Punjab, amber elsewhere | recorded |
| Women's-rights protections | SC judgment 15 Nov 2026 ([Dawn](https://www.dawn.com/news/2044595/)); Punjab Act X of 2021; KP Act 2019 | `rights-rules.json` — notice-to-all-heirs, woman revenue officer, record statement, ombudsperson routes + timelines (15/60/7 days) | statutes fetched |
| Ombudsperson contact/timeline data | [pakera KP guide](https://pakera.pk/complain-women-property-inheritance-share-kp-ombudsperson-60-days/) (phone 091-9212308), courtingthelaw, Legum | `ombudsperson.json` per province (exists/absent, timelines, appeal 45 days PHC) | Sindh = absent |
| Cost cards | NADRA fees, FRC ~Rs1k (Reddit+janopk), court fee formula (advocate quotes) | `costs.json` with source+date per row | dated |

**Rule:** every JSON file has `_meta: {sources: [...urls], fetchedAt, reviewedBy}` — the SafeMigrate pattern.

## B. Free engines we can build on (code)

| Repo | Lang | License | Coverage | Fit |
|---|---|---|---|---|
| **[azkal182/islamic-utils](https://github.com/azkal182/islamic-utils)** | **TypeScript** | **MIT** | 30+ heir types, 7 hijab rules, 10 special cases (Umariyyatain, Mushtarakah, Akdariyyah), aul & radd, wasiyyah 1/3 cap, exact fraction math, blocked-heir reporting | ★ **Primary base** (MIT + TS = Next.js-native). 2 stars, last push Jan 2026 → fork + wrap in our own test suite; do not trust untested paths |
| [sahlahadesina/inheritance-calc](https://github.com/sahlahadesina/inheritance-calc) | Python/PyScript | README says MIT; **GitHub API license field empty → verify before use** | aul, radd, mushtarakah/himariyya, umariyyatain, hajb | Reference oracle for cross-tests (run in CI, not shipped) |
| [Adedoyin214/islamic-inheritance-calculator](https://github.com/Adedoyin214/islamic-inheritance-calculator) | Python | not checked | faraid, awl, radd, tanzeel | Second oracle |
| [RaghadFarhoud/Inheritance-Law-Expert-System](https://github.com/RaghadFarhoud/Inheritance-Law-Expert-System) | Python/Experta | not checked | simplified; **explicitly incomplete** (no maternal siblings, no aul/radd) | Do not use for prod logic |
| [ZhestyRin/Islamic-Inheritance](https://github.com/ZhestyRin/Islamic-Inheritance) | C | not checked | simplified, educational disclaimer | Ignore |

**Decision:** port `islamic-utils` (MIT) into `src/engine/` with attribution in NOTICE; build an independent **test-vector suite** (≥30 cases: classic aul, radd, hijab combos,2 wives, grandchildren via predeceased son, maternal siblings, wasiyyah cap) cross-checked against the Python oracles above + textbook cases (e.g., Mughniyya/Hidaya examples). *Unit-tested determinism is our anti-wrapper moat.*

## C. Evidence datasets (demand & claims — not runtime)

| Dataset | What it gives | Access |
|---|---|---|
| **PDHS 2017-18 microdata** (NIPS/DHS) | Women's asset ownership variables: `v745a` owns house, `v745b` owns land, `v745c/d` title deed held; ~15,930 women | Request via [World Bank microdata](https://microdata.worldbank.org/index.php/catalog/3411) / DHS; citation-grade for PRD demand section |
| [opendata.com.pk](https://opendata.com.pk) (CKAN, has API) | Zameen property listings CSV (5 cities), other PK open data | free CSV download |
| [khurrambhutto/datadarbar](https://github.com/khurrambhutto/datadarbar) | ETL + source map: Census 2017/2023, LFS, HIES 2024-25, PSLM, MICS, SBP EasyData | free; methodology transparent |
| Gazette/news corpus | Dawn/Samaa/ProPakistani/ARY/Nation/Pakistan Today articles linked throughout these docs | fetched, cited |
| Case law full texts | [pakistankanoon.com](https://pakistankanoon.com/pakistan-law-reporter/plr-2023/plr-2023-lahore/plr-2023-lahore-13/) (PLD 2023 Lahore 711), qanoonidastak write-ups (2026 MLD 1001) | free web |
| Reddit corpus | 16 threads in `01-problem-validation.md` | free JSON via reddit .json endpoints if needed |

## D. Gaps (what does NOT exist — record honestly)

1. **No national inheritance-dispute dataset** — only provincial ombudsperson tallies (KP Rs4.10B; Punjab 10k cases) and court pendency counts.
2. **No NADRA API** — succession.nadra.gov.pk returned 404/403 to automated fetches (1 Dec); id.nadra.gov.pk 403; sindhsuccession.nadra.gov.pk **404** (Reddit-era link is dead). We bundle news-sourced checklists instead; human verifies at NADRA counter (amber step).
3. **No PLRA API** — official pages are HTML (200 OK); no machine interface.
4. **data.gov.pk root 404**; catalog unreachable (1 Dec) — PK gov open-data portal effectively dark.
5. **No public faraid benchmark dataset** — we create our own test vectors (open-source them as a contribution).
6. **No English/Urdu parallel corpus of official succession documents** — we author copy fresh (design-spec governs tone).

## E. Licensing/attribution checklist

- `islamic-utils` → MIT: keep copyright notice in NOTICE.md.
- News articles → cite, quote ≤25 words, link.
- Statutes → public law; quote sections with citation.
- PDHS → citation per DHS terms; no redistribution of microdata, only aggregates.
- Reddit → quote short excerpts with thread link; no usernames beyond what's public in thread titles.
