---
name: source-card-author
description: Rules for authoring any claim card, SourceChip, citation, or knowledge/*.json entry in MirasHaq — use before writing or editing user-facing claims and their sources.
---

# Source card authoring protocol

**Owners:** CL (Content & Urdu Lead) + LC (Legal Counsel sign-off) · **Applies to:** claim cards, SourceChips, `knowledge/*.json`, report footers, export footers

## Required fields (every source)
`publisher | title | url | fetchedAt | relevance` — one JSON object in `knowledge/sources.json` (pattern already seeded).

## Acceptance per claim
- [ ] Claim maps to ≥ 1 source via `sourceId`; zero-source claims ship as **amber** ("offline step + offline confirmation required") — never as fact.
- [ ] `fetchedAt` present and ≤ 90 days old for fees; re-verify if older (fee volatility: NADRA fees changed 30 Aug 2026 while an older list said Rs 2,000).
- [ ] Secondary sources (Dawn, Legum, Courting the Law) cited **as what they are**; primary (statute text) linked when fetched.
- [ ] Level is honest: `high` = primary/dual-sourced; `medium` = reputable secondary; `low` = single secondary → UI must show caveat.
- [ ] Numbers copied exactly (Rs 1,000 FRC — not "about a thousand"). Percentages/sections spelled as the source spells them.
- [ ] Jurisdiction tagged (ICT/PUNJAB/SINDH/KPK) — national generalization from one province = automatic LC reject.

## Forbidden
- ❌ Invented URLs, sections, fees, timelines, office lists ("never fetched a page → never cite it").
- ❌ Citing aimasterly.com or any source flagged fabricated in research history.
- ❌ "Verified/official/guaranteed" adjectives on secondary-source claims.

## Handoff
Every card batch → LC runs `legal-claim-gate` before Phase 2 exit; CL keeps a change log in the PR description.
