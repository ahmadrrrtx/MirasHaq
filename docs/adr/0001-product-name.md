# ADR-0001: Product name → **MirasHaq**

**Date:** 2026-12-01 · **Status:** Accepted · **Decider:** ED with research sweep (GitHub API, npm, PyPI, web)

## Context
Working name "Waris" is unusable: **WarisNama-AI** exists (3 GitHub repos, "AI-powered legal-tech platform … property and inheritance disputes" — same domain, same space). Buildathon requires a name usable for submission.

## Candidates verified (all checks 1 Dec 2026)
| Name | GitHub `in:name` | npm | PyPI | Web |
|---|---|---|---|---|
| **WarisNama** | ❌ 3 repos (inheritance legal-tech) | — | — | project pages |
| Faraiz | ❌ 2 repos (Hanafi calculators) | — | — | — |
| MirasNama | ✅ 0 | ✅ 404 | ✅ 404 | ⚠️ Rohingya poetry series "Mirasnama" (Mayyu Ali, Amazon) — literature, different category; also suffix-adjacent to WarisNama-AI |
| **MirasHaq** | ✅ 0 | ✅ 404 | ✅ 404 | ✅ no product match (only unrelated "Miras" prayer app) |
| Taqseem | ✅ 0 | 404 | — | word used in music ("taqseem" solo) + generic "division" |
| Naslah | ⚠️ naslah-site exists | — | — | existing site |

## Decision
**MirasHaq (میراث حق)** — "the right to one's inheritance."
- Meaning fits positioning (sourced journey + women's/minors' rights layer).
- 100% clean across registries checked; no homonym in product space.
- Distinct from WarisNama-AI (no shared tokens → no judge confusion).
- Readable for judges, pronounceable in Roman Urdu, legal-document dignified.

**Runner-up:** MirasNama (میراث نامہ, "the inheritance record") — rejected for (a) exact-string literature homonym, (b) `Nama` suffix adjacency to active WarisNama-AI repos.

## Consequences
- Repo dir `mirasnama` is a historical artifact of the rename (`waris` → in-progress rename) — **canonical name in all user-facing + submission copy is MirasHaq**; directory rename pending with remote creation (ED, Phase 0).
- Trademark-ish sweep caveat: exact-string searches clean ≠ freedom-to-operate opinion (not legal advice — LC note stands).
- All docs updated: README, agent.md, plan, submission strings.
