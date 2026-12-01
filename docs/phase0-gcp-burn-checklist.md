# Phase 0 — $5 GCP Credit Burn Checklist (client-runnable)
**Why:** the DevOps credit expires **~5:00 AM PKT, 2 Dec 2026**. We convert it into **proof artifacts** (challenge requires verification screenshots) + one live Cloud Run deploy. After expiry the app runs $0/week on Vercel + Firestore Spark — this burn is *evidence only*.
**Owner:** client (console clicks) + DO (verifies results from here). Skill of record: `.claude/skills/gcp-credits-ops/SKILL.md`.

## Step 0 — Project (2 min)
1. Claim/confirm the grant: Google Developer Program → DevOps credit (link distributed by organizers: `g.dev/ai/usecloudcredits` — also pinned in Discord).
2. console.cloud.google.com → **New project** → name `mirashaq-26` → note the **Project ID** (e.g. `mirashaq-26-1234`).
3. 💬 **Send the Project ID to the team lead** — we drive verification from here.

## Step 1 — Enable APIs (2 min)
Console → APIs & Services → Enable APIs: **Vertex AI**, **Cloud Run**, **Cloud Build**, **Artifact Registry**.

## Step 2 — Vertex smoke proof (3 min)
AI Studio (aistudio.google.com) → pick Gemini Flash → send any prompt → then send an image → **screenshot both successes** (proves grant active; billing line shows cents).
→ Save as `credits/02-vertex-text+vision.png`

## Step 3 — Cloud Run deploy proof (5 min)
Console → Cloud Run → Create service → region **asia-south1** → image: `us-docker.pkg.dev/cloudrun/container/hello` → allow unauthenticated → Create.
→ Hit the URL once → **screenshot the responding URL** → **screenshot Request logs** (100 hits: team can generate traffic after you paste the URL).
→ Save as `credits/03-cloudrun-url.png` + `credits/04-cloudrun-logs.png`

## Step 4 — Money evidence (2 min)
Billing → Budgets & alerts → create budget **$0.01** alert on the grant → **screenshot**.
Billing → Transactions → **screenshot the small cents line** (do NOT crop account IDs into public repo — keep private).
→ `credits/05-budget-alert.png` + `credits/06-billing-cents.png`

## Step 5 — Zero-out (1 min)
Cloud Run service → Edit → **min instances = 0** → Save → **screenshot** (`credits/07-min-instances-0.png`). Nothing idles overnight.

## Done = 7 screenshots + Project ID + live URL sent to team.
*If the grant is not active or console blocks you — tell us immediately; fallback plan (still satisfies resilience story): deploy proof deferred to Vercel + document credit as organizer-side issue in submission notes.*
