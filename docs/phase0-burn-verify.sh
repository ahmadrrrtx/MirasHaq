#!/usr/bin/env bash
# MirasHaq — verify Vision burst actually billed + TEMPORARY VM burn (e2-standard-2).
# Why: Credits page can lag usage by up to 24h; the burst printed no output, so first
# PROVE the API answered, then (if you want a guaranteed hourly accrual) run a temp VM.
set -euo pipefail
P=mirashaq-26
gcloud config set project "$P" >/dev/null

echo "== STEP 1: one VISIBLE Vision call (proves API + image accepted) =="
KEY=$(gcloud auth print-access-token)
curl -sS -X POST "https://vision.googleapis.com/v1/images:annotate" \
  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  --data @/tmp/v.json | head -c 600
echo
echo "[SHOT] 08-vision-one-call.png  (JSON with \"responses\" = API working)"

echo "== STEP 2: which billing account is this project on? =="
gcloud billing projects describe "$P" --format='table(project,billingAccountName,enabled)'
echo "→ Credits tab must be for THIS billing account. [SHOT] 09-billing-account.png"

echo "== STEP 3: usage line yet? (Billing -> Reports, filter today) =="
echo "   Open: console.cloud.google.com/billing -> Reports -> date=Today"
echo "   Vision burst = ~$0.30 after the first 1,000 free units. Costs can take up to 24h."
echo "   [SHOT] 10-reports-today.png"

echo "== STEP 4 (optional): TEMPORARY burn VM — ~\$0.0805/hr, NO free tier =="
echo "   (e2-standard-2 asia-south1 — two price sources; per-second billing)"
read -r -p "Create mirashaq-burn VM now? [y/N] " yn
if [[ "$yn" == "y" || "$yn" == "Y" ]]; then
  gcloud services enable compute.googleapis.com --project="$P"
  gcloud compute instances create mirashaq-burn \
    --zone=asia-south1-a --machine-type=e2-standard-2 \
    --image-family=debian-12 --image-project=debian-cloud --quiet
  echo "VM RUNNING. Wait 60-90 min, then:"
  echo "  1) Billing -> Reports -> today -> Compute Engine line (~\$0.13-0.16 by then)"
  echo "  2) Billing -> Credits -> balance drops from \$5.00 (may lag up to 24h)"
  echo "  3) [SHOT] 11-vm-burn.png + [SHOT] 12-credits-after.png"
  echo "DELETE WHEN DONE (important!):"
  echo "  gcloud compute instances delete mirashaq-burn --zone=asia-south1-a --quiet"
fi
echo "DONE. Never leave the VM running overnight — delete right after screenshots."
