# TRD — Waris Technical Requirements Document
**Version** 0.9 · 1 Dec 2026 · **Review:** Software Architect ✓ · AI/ML Engineer ✓ · Data Engineer ✓ · DevOps ✓

## 1. System context
Next.js (Vercel) SPA + serverless API routes; Firestore (Spark) for cases; LLM chain (Gemini primary, Groq/Cerebras/OpenRouter fallbacks, offline terminal); deterministic faraid engine (TypeScript, ported from MIT `islamic-utils` + own tests); bundled dated JSON knowledge pack; Groq whisper STT; browser TTS. One Cloud Run service (GCP credits proof) can host `/api/report` if we want GCP-side compute — otherwise proxy from Vercel.

## 2. Functional technical requirements

| ID | Requirement | Notes |
|---|---|---|
| TR-1 | **Intake parser:** voice/text (Roman Urdu, Urdu, English) → validated `HeirGraph` JSON (zod schema) | LLM step; low temperature (0–0.2); schema-constrained output; on parse failure → guided form fallback (never dead-end) |
| TR-2 | **Engine purity:** `computeShares(estate, heirs) → {shares[], rulesFired[], specialCase}` — pure, synchronous, no I/O, no LLM | Port MIT engine; exact `Fraction` math; blocked-heir (hajb) output |
| TR-3 | **Test-vector suite ≥30 cases** incl. aul, radd, hijab (father blocks grandfather, full brothers block paternal), umariyyatain, mushtarakah, akdariyyah, grandchildren via predeceased son, 2 wives, wasiyyah 1/3, debts/funeral deduction | CI must be green before demo; cross-check ≥10 vectors against Python oracle (inheritance-calc) |
| TR-4 | **Router:** `resolveJourney(case) → per-asset ActionPlan[]` from bundled `asset-routing.json` + province matrix | Pure rules; conflict flags surfaced |
| TR-5 | **Checklist generator:** ActionPlan + province + documents-owned → gap list ("you still need: FRC, Schedule-I…") | Diff against user's ticked list (Firestore-persisted) |
| TR-6 | **Rights checker:** input anomalies → `Flag[]` (severity info/warn/critical) with citation ids | e.g., no female heirs entered + female children exist in FRC story; waiver language detected → warn + SC citation |
| TR-7 | **Citation resolution:** every card ↔ `Source {id, title, url, fetchedAt, quote?}` | Sources bundled; date-stamped |
| TR-8 | **LLM chain (see research/03):** adapters `gemini`, `groq`, `cerebras`, `openrouter` behind one `chat(messages, opts)` | 8s/5s timeouts; circuit breaker; `servedBy` telemetry |
| TR-9 | **Offline terminal mode:** if all providers fail → report from engine + JSON pack; explanation strings from canned templates | Demo invariant: core never blocked |
| TR-10 | **STT:** audio blob → text (Groq whisper-large-v3-turbo; browser SpeechRecognition secondary) | 28.8K audio-s/day free |
| TR-11 | **TTS read-back:** report sections via `speechSynthesis`; voice list probed at load; ur-PK→ur-IN→any Urdu fallback; if none → hide button with note | Verified OS-pack risk |
| TR-12 | **Case persistence:** anonymous auth; case doc + progress; export PDF client-side | No Cloud Storage (Blaze-only) |
| TR-13 | **Rate limiting:** per-IP token bucket on LLM routes (e.g., 10/min) in middleware | Protects free quotas |
| TR-14 | **Prompt hygiene:** CNIC masked (`****1234`); names HMAC'd in logs; system prompt forbids legal-advice phrasing; outputs JSON for structured steps | Security.md |

## 3. Non-functional

| Area | Target |
|---|---|
| Latency | Intake parse p95 < 4s (Gemini); engine < 10ms; full report < 8s warm |
| Availability (event) | Core = static + engine: works even if all APIs down (offline mode) |
| Correctness | Engine = 100% on test vectors; **never** LLM-arithmetic |
| Scale | Free tiers: Gemini free RPD + Groq 1K RPD → comfortable for demo traffic; circuit breakers prevent quota stampedes |
| i18n | Copy keys for ur-PK (Roman + Nastaliq), en; RTL layout on; numerals latin by default (PK convention) with toggle |
| A11y | WCAG 2.2 AA target: contrast, focus, labels, live regions for voice, TalkBack-safe (design-spec) |
| Privacy | Anonymous auth; retention: cases deletable by user, 90-day TTL sweep; no CNIC stored raw; HMAC fingerprints only |
| Budget | $0/week steady-state (research/03 §E); GCP credit one-time burn tonight |

## 4. API surface (internal, serverless)

```
POST /api/parse      {text|audioRef}        → HeirGraph + confidence + servedBy
POST /api/report     {caseId}               → Report {journey[], shares, flags, sources[]}
POST /api/voice/stt  {audio}                → {text}          (or Groq direct from client w/ rate limit)
GET  /api/sources    → Source[] (cache headers)
POST /api/case/save  {patch}                → {id}            (Firestore admin or client SDK w/ rules)
```

Auth: Firebase anonymous session; Firestore rules scope by uid. No cookies needed.

## 5. Error handling matrix

| Failure | Behaviour |
|---|---|
| Gemini timeout/429 | → Groq (5s) → … → offline templates; toast: "explaining offline — calculations unaffected" |
| Whisper fails | browser STT → typed input (always visible) |
| TTS no voice | hide read-aloud, show text |
| Firestore write fails | local draft in localStorage; retry queue; export still works |
| Engine exception (shouldn't) | hard fail page with test-vector debug dump + report saved client-side |
| Bad LLM JSON | one repair prompt → else guided form path |

## 6. Observability (lightweight)
`servedBy` + latency + failure reason per request (console + optional free log drain); engine version hash in every report footer (`engine v0.3+abc123`); weekly quota dashboard = provider consoles.

## 7. Testing strategy
1. **Engine:** vitest —30+ vectors, property tests (shares sum to 1 after aul/radd normalization), oracle cross-check script.
2. **Router/checklists:** table-driven per province × asset × dispute flag.
3. **LLM adapters:** contract tests with recorded fixtures; chaos test = kill keys → offline path green.
4. **E2E:** Playwright happy path + demo seed + a11y scan (axe).
5. **Load (free):** autocannon 50 rps static+engine only (no LLM) to prove shippability.

## 8. Build plan (milestones, 72h — no tickets here)
M0 tonight: engine port + vectors green; providers wired; $5 GCP burn (research/03 §D).
M1: intake + report v1 with sources; Firestore save.
M2: rights flags + province matrix polish; voice; demo seed; PDF.
M3: hardening (chaos test), video, submission package (challenge.md checklist).
