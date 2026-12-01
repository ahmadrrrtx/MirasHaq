#!/usr/bin/env bash
# MirasHaq — $5 GCP credit burn via CLOUD SHELL (no API keys, no service accounts —
# runs as YOU, already authenticated). Deadline: ~5:00 AM PKT, 2 Dec 2026.
#
# HOW TO RUN (2 minutes to start):
#   1. console.cloud.google.com → project `mirashaq-26`
#   2. Click the terminal icon top-right: "Activate Cloud Shell"
#   3. Paste EVERYTHING below → Enter
#   4. Screenshots as the steps print (names in [SHOT] markers)
set -euo pipefail
P=mirashaq-26
R=asia-south1
gcloud config set project "$P" >/dev/null

echo "== STEP 1: enabling APIs =="
gcloud services enable \
  aiplatform.googleapis.com run.googleapis.com \
  cloudbuild.googleapis.com artifactregistry.googleapis.com --project="$P"
echo "[SHOT] 01-apis-enabled.png  (this output)"

echo "== STEP 2: Vertex AI text smoke (global endpoint — Gemini 3.x is NOT in us-central1) =="
TOKEN=$(gcloud auth print-access-token)
curl -sS -X POST \
  "https://aiplatform.googleapis.com/v1/projects/$P/locations/global/publishers/google/models/gemini-3.8-flash:generateContent" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"contents":[{"parts":[{"text":"In exactly 3 bullets: what documents open a bank succession case in Pakistan?"}]}]}' \
  | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['candidates'][0]['content']['parts'][0]['text'][:600] if 'candidates' in d else json.dumps(d)[:600])"
echo "[SHOT] 02-vertex-text.png   (prompt answer above)"

echo "== STEP 3: Cloud Run deploy (the big proof) =="
gcloud run deploy mirashaq-proof \
  --image us-docker.pkg.dev/cloudrun/container/hello \
  --region "$R" --allow-unauthenticated --project="$P" --quiet
URL=$(gcloud run services describe mirashaq-proof --region "$R" --format 'value(status.url)' --project="$P")
echo "LIVE_URL=$URL"
echo "[SHOT] 03a-cloudrun-url.png  (this output with URL)"

echo "== STEP 4: 100 hits (traffic proof) =="
for i in $(seq 1 100); do curl -s -o /dev/null -w "%{http_code} " "$URL"; done; echo
echo "[SHOT] 04-traffic-100.png    (the 100 status codes above)"

echo "== STEP 5: zero-out (nothing idles overnight) =="
gcloud run services update mirashaq-proof --region "$R" --min-instances=0 --project="$P" >/dev/null
echo "min-instances=0 set ✓"
echo "[SHOT] 05-min-instances-0.png (this output)"

echo "== DONE — now browser screenshots: =="
echo "  • console.cloud.google.com/billing → Budgets & alerts → Create budget \$5  → [SHOT] 06-budget.png"
echo "  • Billing → Reports (last 7 days) → tiny cents line                    → [SHOT] 07-billing-cents.png"
echo "  • Cloud Run → Logs → Request logs                                      → [SHOT] 03b-cloudrun-logs.png"
echo "TOTAL: 7 screenshots + LIVE_URL  → send to the team for the submission pack."
