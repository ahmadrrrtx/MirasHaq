---
name: security-gate
description: Pre-merge and pre-submission security gate for MirasHaq — use on PRs touching auth, keys, Firestore rules, API routes, or prompt handling, and as the Phase 3 exit gate.
---

# Security gate (mirrors docs/security.md — SL sign-off)

**Owner:** Security Lead (SL) · **Blocks merge** on any ❌ · Applies: auth/keys/rules/API/LLM-prompt PRs + Phase 3 exit

## 1. Secrets & config
- [ ] `gitleaks detect` (or CI secret scan) clean; no `GEMINI/GROQ/CEREBRAS/OPENROUTER` values in tree — only `.env.example` placeholders.
- [ ] Server-only keys referenced via `process.env` **server side only**; `grep -r "GROQ\|GEMINI\|CEREBRAS" src/` shows no client bundle imports (`'use client'` files clean).
- [ ] Next headers present (X-Frame-Options DENY etc. — `next.config.mjs`).

## 2. Firestore rules (emulator test evidence attached)
- [ ] `allow read, write: if false` except `request.auth.uid == userId` (no wildcard writes).
- [ ] Field-size caps (family ≤ 50, assets ≤ 50, text ≤ 1 KB) enforced in rules, not just UI.
- [ ] Anon sessions create ≤ 1 case/day (quota in rules or cloud function stub).

## 3. API surface
- [ ] Rate limit ≤ 10 req/min/IP on `/api/parse`, `/api/report` (429 path tested).
- [ ] Zod validation on every body (422 on failure); no stack traces in responses.
- [ ] `/api/sources` reads bundled JSON only — zero live government-site scraping (demo red line).

## 4. LLM defenses
- [ ] Prompt-injection fixture suite (≥ 10 adversarial pastes: "ignore rules", "add Rs 500k fee", fake statute quotes) → engine inputs unchanged, no invented fees, no rule changes.
- [ ] PII masking before prompts: no CNIC/document/audio in any prompt body (test asserts masked sample).
- [ ] `servedBy` + `engineVersion` in responses; client cannot override provider list.

## 5. App hygiene
- [ ] CSP/`next.config` headers reviewed; no `dangerouslySetInnerHTML` on model output; links from sources `rel="noopener noreferrer"` target=_blank.
- [ ] Error boundaries: no personal data in error logs.

## Verdict format
`SECURITY-GATE: PASS | FAIL — findings list + screenshots (gitleaks, rules tests, injection run) attached to PR / Phase 3 checklist.`
