# Architecture — Waris
**Version** 0.9 · 1 Dec 2026 · **Review:** Software Architect ✓ · DevOps ✓ · AI/ML Engineer ✓

## 1. Diagram

```mermaid
flowchart TB
  subgraph Client["Browser (Vercel edge/CDN)"]
    UI[Next.js App · RTL/Urdu UI]
    TTS[Web Speech TTS]
    STT[Web Speech STT secondary]
    PDF[Client-side PDF export]
  end

  subgraph Vercel["Vercel Serverless"]
    MW[Middleware: rate-limit · sanitize]
    A1[POST /api/parse]
    A2[POST /api/report]
    A3[POST /api/voice/stt proxy]
  end

  subgraph Chain["LLM chain (adapters)"]
    G[Gemini Flash-Lite free]
    Q[Groq gpt-oss-120b free]
    C[Cerebras free if avail]
    O[OpenRouter :free]
    OFF[Offline templates]
  end

  subgraph GCP["Google Cloud"]
    CR[Cloud Run: /api/report mirror — credits-proof artifact]
    VER[Vertex AI smoke tests — credits burn tonight]
  end

  subgraph Data["Firestore Spark (no idle pause)"]
    CASES[(cases / progress / flags)]
    ANON[Firebase Auth anonymous]
  end

  subgraph Engine["Deterministic core (pure TS, no I/O)"]
    FAR[faraid engine port · MIT islamic-utils + own vectors]
    RTE[province/asset router]
    CHK[checklist + rights rules]
    SRC[(bdated JSON knowledge pack + sources)]
  end

  WHIS[Groq whisper-large-v3-turbo STT]

  UI --> MW --> A1 & A2 & A3
  A1 --> G -.fail.-> Q -.fail.-> C -.fail.-> O -.fail.-> OFF
  A2 --> G
  A2 --> FAR & RTE & CHK & SRC
  A2 --> CR
  CR --> VER
  A2 --> ANON --> CASES
  A3 --> WHIS
  STT --> A3
  UI --> TTS
  UI --> PDF
```

## 2. Component responsibilities

| Component | Owns | Explicitly does NOT own |
|---|---|---|
| Next.js UI | flows, a11y, RTL, voice UX, source cards | any computation of shares |
| `/api/parse` | messy→structured (LLM chain) | verdicts, shares |
| LLM chain | explanation text, dialog, parse | arithmetic, legal conclusions (prompt-enforced) |
| Engine pack (FAR/RTE/CHK/SRC) | **all math, routes, checklists, flags, citations** | natural-language generation (templates only) |
| Firestore | case state, progress, HMAC fingerprints | raw CNICs, documents/images (never uploaded in v1) |
| Cloud Run | GCP-side report render + health (credits proof) | primary traffic (Vercel is primary) |
| Groq whisper | audio→text | storage of audio (volatile) |

## 3. Request flows

**A. Report generation (core):**
1. Client loads case → `POST /api/report`.
2. Server: rate-limit → load case → **engine pack computes shares + routes + flags synchronously** (no network).
3. Server: assemble explanation paragraphs via LLM chain (Gemini→…→offline) *for each section* — parallel with 8s cap; failures degrade per-section, never abort.
4. Response: `{journey, shares, flags, sources, engineVersion, servedBy[], generatedAt}`.
5. Client renders cards (source+date on each), TTS optional, PDF client-side.

**B. Intake:** audio → whisper (client-direct to Groq w/ restricted key? **No** — proxy via `/api/voice/stt` to keep key server-side) → text → `/api/parse` → zod-valid HeirGraph → UI confirm step (user corrects graph before computing — trust + accuracy).

**C. Chaos/offline:** all keys invalid → step 3 uses templates; UI badge "offline explanations — all calculations verified locally". Demo proof: revoke keys live on stage if challenged.

## 4. Security boundaries
- Secrets only in Vercel env + (tonight) GCP Secret Manager; never in `NEXT_PUBLIC_*`.
- Server routes = trust boundary; client never receives provider keys (STT proxied).
- Firestore rules: `allow read,write: if request.auth.uid == userId` (anonymous).
- HMAC secret separate from session config; rotation documented.

## 5. Deploy topology & environments

| Env | Stack | Purpose |
|---|---|---|
| Local | Next dev + Firebase emulator + engine tests | dev |
| Preview (Vercel per PR) | full, test keys | team review |
| **Production** | Vercel main + Firestore + Groq/Gemini keys | judges' link |
| GCP sidecar | Cloud Run `/api/report` (+ Vertex smoke) | **credits proof only**, URL included as secondary |

**Credits-proof flow (tonight):** enable billing w/ $5 → Vertex chat+vision smoke → Cloud Run deploy & hit → screenshots (billing, logs, URL) → store in submission folder; disable auto-scale min-instances before 5 AM.

## 6. Key decisions (ADR-style)

| Decision | Choice | Why | Rejected |
|---|---|---|---|
| Compute for core | Client+server pure TS engine | instant, free, testable, offline | Python microservice (adds deploy surface) |
| LLM role | explain/parse only | correctness + anti-wrapper story | LLM-computed shares (hallucination risk) |
| Primary DB | Firestore Spark | no idle pause, Google synergy, doc model | Supabase (1-week idle pause = demo risk) |
| Hosting | Vercel Hobby | DX, previews, fits non-commercial event | Netlify (credits model), self-host |
| GCP presence | Cloud Run sidecar | satisfies mandatory credits proof cheaply | full GCP migration (overkill for 3 days) |
| Chain design | multi-provider + offline terminal | free-tier volatility (Groq dropped Llama Aug 2026!) | single provider (SPOF) |
| Images/docs | **none stored** v1 | avoids Blaze-only Cloud Storage; privacy | Firebase Storage (billing + PII) |

## 7. Capacity math (why free tiers suffice)
Demo traffic ≈ 100 reports × (1 parse + 3 explain calls) ≈ 400 LLM calls/day. Groq free alone = 1,000 RPD; Gemini free RPD unlisted but ample for this; whisper 2,000 RPD ≫ 100 audios. Firestore: 100 cases × ~40 reads = 4K reads ≪ 50K/day cap.
