---
name: gcp-credits-ops
description: Runbook for the $5 GCP DevOps credit — verification smoke, Cloud Run deploy, screenshots-as-proof, budget alert, and $0/week steady state. Use TONIGHT before ~5:00 AM PKT 2 Dec and again at production deploy.
---

# GCP $5 credits operations runbook

**Owner:** DevOps Lead (DO) · **Clock:** credit dies ~5:00 AM PKT 2 Dec · **Evidence:** screenshots to submission pack

## A. Verification smoke (prove the grant works)
1. Redeem/confirm via Google Developer Program grant (link: g.dev/ai/usecloudcredits — verify in Discord announcements).
2. Console → billing → confirm grant active + screenshot.
3. Vertex AI Studio: one Gemini text call + one image (vision) call → success screenshot (billing shows ~$0.0x).

## B. Cloud Run burn (converts credit → visible proof)
1. `gcloud run deploy mirashaq --image <uri> --region asia-south1 --allow-unauthenticated` (or Cloud Build → artifact → run).
2. Hit the URL ×100 (`for i in $(seq 100); do curl -s -o /dev/null -w "%{http_code}\n" $URL; done`).
3. Screenshots: **URL responding**, **Cloud Run request logs**, **billing cost line** (small cents), **Cloud Build history**.
4. Set budget alert at $0.01 (email) so no silent overrun.

## C. Zero out before sleep
- Cloud Run → `--min-instances 0` (auto-scale to zero) — idle costs nothing.
- No GPU/TPU anywhere. Vertex calls only during demo windows.

## D. Steady state (after credits die ~5 AM 2 Dec)
- **App never needs GCP for correctness:** Vercel Hobby + Firestore Spark + local engine + optional LLM keys (free tiers).
- Firestore rules tests via **emulator** (free) — not live project.
- Daily redemption reminder: DevOps grant links refresh daily (challenge.md §7) — set Discord reminder.

## E. Evidence bundle (submission, Phase 4)
`credits/` folder: (1) grant-active, (2) Vertex text+vision success, (3) Cloud Run URL, (4) logs, (5) billing cents, (6) budget alert, (7) min-instances=0 after-hours. All screenshots dated.

## Red lines
- ❌ No spend without ED approval beyond pre-authorized $5.
- ❌ No long-running idle resources.
- ❌ Never paste full billing numbers with account IDs into the public repo.
