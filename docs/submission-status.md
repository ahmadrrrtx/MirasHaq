# Phase 4 — Ship checklist (challenge §6) · status as of 1 Dec 2026 evening

**Freeze:** noon **Fri 4 Dec** (P0-only after, ED approval) · **Submit by 9:00 PM PKT Fri 4** (not 11:58) · judging Sun 6 Dec.

| # | Requirement (challenge §6) | Status | Owner / note |
|---|---|---|---|
| 1 | Registered + team of 1–4 confirmed | ✅ | client did day-1 |
| 2 | GitHub repo link (brief: repo) | 🟡 **code green, REPO IS PRIVATE** | ⚠️ **DECISION: make public at submit?** (checklist expects a linkable repo; secrets scan green, keys live outside repo in `.secrets`) — client call |
| 3 | README (story, screenshots, architecture) | 🟡 story+architecture ✅ · screenshot table pending files | ED/DL — capture 4 app shots + credits shots |
| 4 | LICENSE (MIT) + NOTICE (islamic-utils attribution) | ✅ | both in tree |
| 5 | Tests green | ✅ **243/243** · tsc ✓ · build 12 pages ✓ | QA — re-run morning of 4 Dec |
| 6 | Deployed link (Vercel) + working save/load | 🟡 app works on preview :3000 · **no public URL yet** | **client: `npx vercel` → login → deploy** (5 min) · save/load = device-local (ADR-0003) |
| 7 | **Credits proof: redemption screenshot + usage description** | ✅ **`docs/credits-proof.md`** (screenshot archived in `docs/assets/`) | drawdown re-shot morning 2 Dec |
| 8 | Demo video (60s + offline clip) | ⏳ script frozen in `docs/phase3-qa-pack.md` | client records — phone camera on preview is fine |
| 9 | Name + description text | ✅ `docs/submission-text.md` (paste-ready) | ED |
| 10 | Discord presence | ✅ client | watch for schedule changes |
| 11 | Disclaimers visible | ✅ in-app + print export (legal-gate tested) | LC wording pass pre-4 Dec |
| 12 | gitleaks clean | 🟡 automated credential scan green (5 patterns × tree) · CLI run pending | SL — `gitleaks detect` once |
| 13 | Keys rotated if ever committed | ✅ never committed (`.secrets` outside repo, 600) · GitHub PAT already rotated | SL |
| 14 | Late-competitor sweep | ✅ run 1 Dec (see Ledger 011: **Vrasat** updated 30 Nov, **Mirath+** Oct 6 — both math-only, no PK process layer) | re-run morning of 4 Dec (commands in README) |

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
