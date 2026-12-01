#!/usr/bin/env bash
# MirasHaq — Buildathon'26 EXACT credit flow v2 (official brief rules, 2026-12-01).
# Brief says: redeem via Discord event URL (12h validity) → NEW GDP billing account
# with $5 → project linked to THAT account → usage draws the $5.
# Submission needs: (1) screenshot of credit redemption (2) description of how used.
set -uo pipefail
P=mirashaq-26
OLD_ACCT=017E94-C0B547-0786D9   # project's current billing account (from your output)
gcloud config set project "$P" >/dev/null 2>&1 || true
gcloud auth set-quota-project "$P" >/dev/null 2>&1 || true

echo "════ STEP 0 (MANUAL — do this FIRST, in Discord) ════"
echo "1. Discord → aaj ka 'redeem credits' event URL (12 ghante valid) → kholo"
echo "2. Flow: Claim GDP credits → verify NAYA billing account ($5 us par)"
echo "3. [SHOT] 01-redemption.png  ← submission requirement #1"
echo "4. Billing → Account management → NAYE account ki ID copy karo (FORMAT: XXXXXX-XXXXXX-XXXXXX)"
echo

echo "════ STEP 1: kahan credit, project kis account par ════"
echo "-- all billing accounts you own:"
gcloud billing accounts list --format='table(name,displayName,open)'
echo "-- project's current billing:"
gcloud billing projects describe "$P" --format='table(project,billingAccountName,enabled)'
echo "[SHOT] 02-accounts.png"
echo
echo "DECISION:"
echo "  A) Naye (GDP) account ki Credits page par \$5 dikhta hai? → STEP 2 karo"
echo "  B) Wahi \$5 purane account $OLD_ACCT par dikhta hai?     → STEP 3 seedha jao"
echo

echo "════ STEP 2 (only if credit is on the NEW account): relink project ════"
echo "  # NEECHE NAYI ID DAALO (Billing → Account management se), phir:"
echo "  # gcloud billing projects unlink $P --billing-account=$OLD_ACCT"
echo "  # gcloud billing projects link   $P --billing-account=NEW_ACCOUNT_ID"
echo "  # verify: gcloud billing projects describe $P   (billingAccountName = nayi ID)"
echo "  ⚠ UNLINK MAT KARO jab tak naye account par \$5 visibly na mil jaye —"
echo "    billing hati toh Cloud Run band ho jayega."
echo

echo "════ STEP 3: quota-project fix (your 403) + Vision retry ════"
gcloud services enable vision.googleapis.com --project="$P" 2>&1 | tail -2
KEY=$(gcloud auth print-access-token)
echo "-- one VISIBLE call:"
curl -sS -X POST "https://vision.googleapis.com/v1/images:annotate" \
  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  --data @/tmp/v.json 2>&1 | head -c 500
echo
echo "  responses JSON aaya? → 1200-wala burst dobara chalao (pehle wala script)"
echo "  403/403 SERVICE_DISABLED? → gcloud auth set-quota-project $P ; phir retry"
echo

echo "════ STEP 4: GUARANTEED burn — VM 90 min, AUTO-DELETE ════"
read -r -p "Create mirashaq-burn (e2-standard-2, ~\$0.0805/hr, auto-deletes in 90 min)? [y/N] " yn
if [[ "$yn" == "y" || "$yn" == "Y" ]]; then
  gcloud services enable compute.googleapis.com --project="$P"
  gcloud compute instances create mirashaq-burn \
    --zone=asia-south1-a --machine-type=e2-standard-2 \
    --image-family=debian-12 --image-project=debian-cloud --quiet
  nohup bash -c "sleep 5400; gcloud compute instances delete mirashaq-burn --zone=asia-south1-a --quiet" \
    >/tmp/vm-autodelete.log 2>&1 &
  echo "VM RUNNING + auto-delete scheduled (90 min). Beech me:"
  echo "  ~60 min baad → Billing → Reports → Today → Compute Engine (~\$0.13)  [SHOT] 03-reports.png"
  echo "  ~75 min baad → Billing → Credits → \$5 se kam (ya ≤24h me)           [SHOT] 04-credits.png"
  echo "  Manual delete (agar pehle karna ho): gcloud compute instances delete mirashaq-burn --zone=asia-south1-a --quiet"
fi

echo "════ STEP 5: budget alert (console, 1 min) ════"
echo "  Billing → Budgets → Create → amount 5 USD → alerts 50/90/100%  [SHOT] 05-budget.png"
echo
echo "SUBMISSION PROOF SET (brief line: 'screenshot of credit redemption and a description of how the credits were used'):"
echo "  01-redemption · 02-accounts · 03-reports · 04-credits · 05-budget + Cloud Run 100x200 (already have)"
