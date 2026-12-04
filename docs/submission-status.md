# Ship checklist (challenge §6) · status as of 4 Dec 2026, before submission

**Freeze:** noon **Fri 4 Dec** (P0-only after, ED approval) · **Submit by 9:00 PM PKT Fri 4** (not 11:58) · judging Sun 6 Dec.

| # | Requirement (challenge §6) | Status | Owner / note |
|---|---|---|---|
| 1 | Registered + team of 1–4 confirmed | ✅ | client did day-1 |
| 2 | GitHub repo link (brief: repo) | ✅ **PUBLIC** — https://github.com/ahmadrrrtx/MirasHaq | secrets scan green (tree + full history); keys never in the repo |
| 3 | README (story, screenshots, architecture) | ✅ rewritten 4 Dec — 7 real screenshots, 2 mermaid diagrams, live/CI badges | screenshots in `docs/screenshots/readme-*.png` |
| 4 | LICENSE (MIT) + NOTICE (islamic-utils attribution) | ✅ | both in tree |
| 5 | Tests green | ✅ **503 passed / 2 skipped** · tsc ✓ · `next build` ✓ · CI green on `main` | QA — re-run 4 Dec |
| 6 | Deployed link (Vercel) + working save/load | ✅ https://mirashaq-pied.vercel.app (200 on `/ /agent /hisse /drafts`) | save/load = device-local (ADR-0003) |
| 7 | **Credits proof: redemption screenshot + usage description** | ✅ **`docs/credits-proof.md`** (screenshot in `docs/assets/`) | usage described as performed; balance unspent and expiring with the event |
| 8 | Demo video | ✅ 56 s cut + 2:50 walkthrough, both public on Drive (links in README) | recorded from the production build; slides use real screenshots |
| 9 | Name + description text | ✅ `docs/submission-text.md` (paste-ready) | ED |
| 10 | Discord presence | ✅ client | watch for schedule changes |
| 11 | Disclaimers visible | ✅ in-app + print export (legal-gate tested) | LC wording pass pre-4 Dec |
| 12 | gitleaks clean | ✅ automated scan green over the tree **and** the full git history (no `.env`, no keys, no service-account JSON) | re-checked 4 Dec before making the repo public |
| 13 | Keys rotated if ever committed | ✅ never committed (`.secrets` outside repo, 600) · GitHub PAT already rotated | SL |
| 14 | Late-competitor sweep | ✅ run 1 Dec (see `docs/archive/LEDGER.md` 011: **Vrasat** updated 30 Nov, **Mirath+** Oct 6 — both math-only, no PK process layer) | awareness only |

## Team assignments — Phase 4 (per IMPLEMENTATION_PLAN §4)
- **ED:** freeze noon 4 Dec · confirm Discord receipt after submit · owns decision #2 (public repo)
- **Client:** Vercel deploy · 4 app screenshots · video record · credits drawdown re-shot (morning 2 Dec) · budget alert · Discord
- **SL:** gitleaks CLI once · final key-unreachable spot-check (tests already green)
- **LC:** disclaimer wording pass (report header, print footer, share waiver, vacancy caveat)
- **QA:** full suite re-run morning 4 Dec (243+ expected)
- **RT:** live rehearsal ×3 on 5 Dec (answers frozen in qa-pack)
- **DO:** after Vercel URL exists — verify from a clean device (phone, no login) + engine version visible on report

## Cut-order reminders if slip (plan §risk)
Never cut: engine vectors · source chips · disclaimers · security+legal gates · credits proof · deployed proof. First cuts: live-voice polish → PDF already covered by print stylesheet.
