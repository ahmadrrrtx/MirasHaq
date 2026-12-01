# 03 · Free Stack, AI Provider Chain, Deploy & the $5 GCP Credit
**Role view:** Developers + DevOps · **Date:** 1 Dec 2026 · All limits re-verified from cited pages in Oct–Dec 2026.

## A. Free AI providers — verified comparison

| Provider | Free allowance (verified) | Models | Card? | Catch | Source |
|---|---|---|---|---|---|
| **Google Gemini** (AI Studio key) | Free tier: **Flash / Flash-Lite input & output free of charge**; Gemini 3.8 Live free; 3.5 Transcribe free; Grounding **5,000 free searches/mo** then $14/1k (1,500/day cap) | Flash-Lite,3.6/3.8 Flash, Live, Transcribe | No | Free tier prompts **may improve Google products**; Gemini 4 Carbon/Argon **not free** and prices **double 1 Dec 2026** | [official pricing](https://ai.google.dev/gemini-api/docs/pricing), [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) |
| **Groq** | gpt-oss-120b: **30 RPM / 1,000 RPD / 8K TPM / 200K TPD**; gpt-oss-20b + qwen preview similar; **whisper-large-v3-turbo: 20 RPM / 2,000 RPD / 28,800 audio-sec/day** | gpt-oss-120b, gpt-oss-20b, qwen3.x preview, whisper v3/turbo | No | **Llama left free tier 16 Aug 2026**; TPM low | [klymentiev](https://klymentiev.com/blog/groq-pricing), [fireplexity](https://fireplexity.org/groq-free-tier/), [tokenmix](https://tokenmix.ai/blog/groq-api-access-2026-free-tier-rate-limits) |
| **Cerebras** | Conflicting reports: (a) **$5 signup credit, 30 days, card required, 5 RPM** (Aug 2026); (b) **30 RPM / 14.4K RPD / 60K TPM / 1M TPD, email-only** (Jul–Oct 2026) | gpt-oss-120b, qwen3.x, gemma-4-31b | Sometimes | Verify in console before depending on it | [continuumcode](https://continuumcode.ai/guides/free-llm-api/), [grokified](https://grokified.com/blog/free-llm-api), [tokenmix](https://tokenmix.ai/blog/free-llm-apis-2026-every-provider-free-tier-tested) |
| **OpenRouter `:free`** | **20 RPM; 50 RPD** (0 credits) → **1,000 RPD** after ever buying $10 | any `:free` id (~29 variants) | No | Roster churns; upstream rate limits; **failed requests count** | same surveys |
| **Mistral** | "Experiment" mode: **~1B tokens/month per model**, limits only in console | Mistral Large/Small/Codestral | Phone verify | **Prompts train models unless you opt out** | [continuumcode](https://continuumcode.ai/guides/free-llm-api/) |
| SambaNova / Cloudflare Workers AI / Cohere / NVIDIA | Free renewing quotas (no card for SambaNova) | various | No | Smaller catalogs | [grokified](https://grokified.com/blog/free-llm-api) |
| **Together** | signup credit | open-weights | maybe | expires | surveys |

### Chosen chain (spec — not code)

```
PRIMARY   Gemini 2.5/3.x Flash-Lite (AI Studio key)     ← required narrative: Google stack, free
FALLBACK1 Groq  gpt-oss-120b (OpenAI-compatible)        ← 30 RPM, fastest free general model
FALLBACK2 Cerebras gpt-oss-120b (if console shows free) ← 1M TPD if available
FALLBACK3 OpenRouter  :free model                        ← 50 RPD floor
TERMINAL  deterministic offline response (no LLM)        ← share engine + cached explanations ALWAYS work
```

**Routing rules (TRD FR-12):**
1. Every provider behind an **OpenAI-compatible chat/completions shape** except Gemini (own SDK) — one request interface, two adapters.
2. Per-request **timeout 8s** (Gemini) / **5s** (Groq/Cerebras) → advance on timeout, 429, 5xx.
3. **Circuit breaker:** 5 consecutive failures → skip provider for 60s.
4. **Idempotent** request ids; retries never re-bill twice (free tiers anyway).
5. **Response envelope** records `servedBy: gemini|groq|cerebras|openrouter|offline` — shown in debug panel = judges *see* the resilience (demo asset).
6. **Core invariant:** faraid math, routing rules, checklists **never depend on any LLM**. LLM only does: (a) messy-intake → structured JSON, (b) explanation strings, (c) voice/dialog glue. Terminal offline mode still yields a complete report.
7. **PII prompt hygiene:** no CNIC numbers in prompts (send masked tokens); no full names in logs (HMAC fingerprints).

### Speech

| Need | Choice | Limit |
|---|---|---|
| STT (voice intake) | **Groq whisper-large-v3-turbo** (free) + browser Web Speech API as secondary | 2,000 req/day, 28.8K audio-sec/day |
| TTS (report read-aloud) | Browser `speechSynthesis` with **ur-PK → ur-IN fallback** (verify at load); Edge `ur-PK-UzmaNeural` documented for demo machines | OS voice-pack dependent (verified risk, digital-saathi PR#2) |
| Live voice (stretch) | Gemini 3.8 Live (free tier) | only if time permits |

## B. Database — Supabase vs Firestore (both free, verified)

| | **Firebase Firestore (Spark)** | **Supabase Free** |
|---|---|---|
| Storage | 1 GiB | 500 MB |
| Ops | **50K reads / 20K writes / 20K deletes per DAY** (non-rolling) | unlimited API requests (resource-bound) |
| Egress | 10 GiB/mo | 5+5 GB |
| Auth | 50K MAU (anon + providers; **phone OTP bills**) | 50K MAU |
| Functions | Cloud Functions **require Blaze** | **500K Edge Function invocations FREE** |
| Idle pause | **None** | **After 1 week inactivity** ⚠️ |
| Model | document (1 MiB/doc cap) | Postgres + RLS + joins |
| Card | none | none |

**Decision: Firestore (Spark).** Rationale: (1) **no idle pause** — demo-safe on judging day + after; (2) Google-stack synergy for **credits proof**; (3) case data is naturally document-shaped (one case doc + subcollections); (4) daily caps ≫ demo load (each case ≈ 20–40 reads). Supabase's free **Edge Functions** are attractive but the idle-pause is a live-demo risk; revisit post-event if SQL reporting is needed.

## C. Hosting — Vercel vs alternatives (verified)

| | **Vercel Hobby (chosen)** | Cloudflare Pages | Netlify Free | GCP Cloud Run (always-free) |
|---|---|---|---|---|
| Price | $0, no card | $0 | $0 (credits model) | 2M req/mo + 360K GiB-s + 180K vCPU-s |
| Bandwidth | 100 GB FDT, 1M CDN req, 1M fn invocations, **4 CPU-hrs/mo** | static unlimited; Workers free ~100K req/day | 300 credits (≈100 GB) | per above |
| Function timeout | 60 s base (up to 300 s with Fluid — **verify in dashboard**) | Workers free = 10 ms CPU (bursts ok) | 10 s | request timeout up to 60 min (billed after free quota) |
| Commercial use | **Hobby = personal/non-commercial only** ⚠️ | allowed | allowed | allowed |
| Deploys | 100/day, preview URLs per PR | unlimited | 100/day | Cloud Build (uses credit) |
| Fit | Next.js native, fastest DX, preview links for judges | backup CDN | alt | **GCP proof artifact** |

**Decision:** **Vercel** for the web app (hackathon = non-commercial → Hobby compliant; if productized later → Pro $20/mo or move to Cloudflare). **Cloud Run**: deploy *one* service (the case-report API or even a health endpoint + job) **tonight with the $5 credit** → screenshot = credits-proof artifact required by submission. Frontend can call Vercel serverless for chat and Cloud Run for the "GCP-powered" report renderer — or simply proxy all API through Cloud Run to make the credits usage real.

⚠️ **Hobby non-commercial:** fine for the buildathon; flag in challenge.md risk register (post-event: Pro or Cloudflare).

## D. The $5 Google Cloud credit — expires ~5:00 AM tomorrow (2 Dec 2026)

**Spend it tonight, in this order (time-boxed):**

| # | Action | Est. cost | Why |
|---|---|---|---|
| 1 | **Vertex AI Gemini flash smoke test** (10–50 chat calls incl. one vision call on a sample document photo) | $0.05–0.40 | Proves *paid GCP AI usage* — the strongest credits-proof screenshot for submission |
| 2 | **Deploy Cloud Run service** (hello API or real report renderer), hit it 100× | $0.05–0.15 (image build via Cloud Build often the bigger chunk) | Deployed-link-on-GCP evidence |
| 3 | **Firestore test writes/reads** from that service (if Blaze enabled under credit) | pennies | Shows GCP data layer active |
| 4 | **Cloud Build image build** for the service | $0.01–0.10 | Build logs = usage log |
| 5 | Screenshots: billing→credits remaining, Vertex request logs, Cloud Run URL responding | $0 | **Submission requires "credits proof"** |

**Rules:**
- Do **not** leave billable resources running unattended after 5 AM (credit gone → surprise charges). Set **budget alert at $0.01** and **delete/stop min-instances** before sleeping; or keep only always-free quotas.
- After expiry, the production path is $0: Vercel Hobby + Firestore Spark + Gemini **AI Studio free tier** + Groq free + daily **hackathon GDP credit links** (Discord, 12-hour windows) as the ongoing GCP funding — redeem them tomorrow morning and screenshot redemption for the submission too.
- Conflict flag: trial/promo credits on accounts opened after 2026-03-02 / 2026-11-16 have Gemini/Vertex spend restrictions (prior research) — **test tonight, minute one**, and fall back to AI Studio key (free tier, not billed) if Vertex refuses the credit.

## E. Full $0 weekly budget (demo week, post-credit)

| Layer | Provider | $ |
|---|---|---|
| Web hosting | Vercel Hobby | 0 |
| DB/Auth | Firestore Spark + Firebase Auth (anon) | 0 |
| Primary LLM | Gemini Flash-Lite free tier | 0 |
| Fallback LLM | Groq free (1K RPD) | 0 |
| STT | Groq whisper free | 0 |
| TTS | Browser Web Speech | 0 |
| Report PDF (if any) | client-side render (jsPDF/html2canvas) — **no Cloud Storage (Blaze-only)** | 0 |
| Observability | console logs + optional free Axiom/Logtail | 0 |
| **Total** | | **$0** (+ any leftover GCP credit) |

## F. Secrets & env checklist

`GEMINI_API_KEY` (AI Studio), `GROQ_API_KEY`, `OPENROUTER_API_KEY` (optional), `CEREBRAS_API_KEY` (optional), `VERTEX_PROJECT_ID` (if used), `FIREBASE_*` (public by design), `HMAC_SECRET` (server-only). Never commit; Vercel/GCP secret managers; rotate after event.
