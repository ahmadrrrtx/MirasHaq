---
name: legal-claim-gate
description: Legal wording and claim review gate for MirasHaq — use on every disclaimer, fee table, rights claim, statute citation, and report/PDF/share string before it ships.
---

# Legal claim gate

**Owner:** Legal Counsel (LC) · **Blocks Phase 2/3 exit** on any ❌ · Corpus of record: `research/04-legal-corpus.md`

## Per-claim checklist
- [ ] **Source:** ≥ 1 `sourceId` with `fetchedAt`; fee/section claims dual-sourced or explicitly `medium` with visible caveat.
- [ ] **Jurisdiction:** claim scoped to the state it came from (Punjab intiqal ≠ Sindh succession; no "in Pakistan…" from one-province source).
- [ ] **Currency of law:** statute amendment dates checked (Land Revenue Act 2020 s.42/42-A; Punjab Act X 2021; SC 15 Nov 2026). Stale = reject.
- [ ] **No legal advice:** phrasing follows the corpus pattern — "کاغذات میں / the papers require / this route is used for…" — never "you are entitled to / you must claim / we guarantee".
- [ ] **Disclaimer present** wherever claims appear: web footer, report header, PDF footer, share card: *"Educational guidance only — not legal advice. Official confirmation required."*
- [ ] **Non-Muslim personal law:** out of scope — no implied universal application (PRD non-goal).
- [ ] **Ombudsperson caveat:** Sindh no statute; Punjab 10k+ cases/4k pending (2026) — vacancy claims must match corpus §E.
- [ ] **Fees:** NADRA list effective 30 Aug 2026 (FRC Rs 1,000 verified); anything unverified = amber offline step, not a number.
- [ ] **SC delay principle (15 Nov 2026):** quoted accurately (rights withheld → contempt context), not as "your case will finish fast".

## Verdict format
`LEGAL-GATE: PASS | FAIL — line items with replacement wording.` Keep an open-questions list (corpus §F) for anything needing actual counsel.

## Red line
No ship with a FAIL verdict — schedule beats never bypass this gate (`agent.md` §8).
