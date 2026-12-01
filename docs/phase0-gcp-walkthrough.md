# GCP $5 Credit — EXACT Step-by-Step Guide (do this tonight, ~15 minutes)
**Deadline: ~5:00 AM PKT, 2 Dec 2026.** Project: **`mirashaq-26`** (number 22121180717).
**Why:** the challenge requires *verification screenshots* of the Google Developer Program $5 DevOps credit in action. After expiry the app runs fine at $0/week — this burn is **proof**, nothing more.

You have two options. **Option B is easier if the console confuses you** (I do the rest from here).

---

## Option A — You click (7 steps)

### Step 1 · Open the right page (1 min)
1. Go to **https://console.cloud.google.com/** — top project bar → select **mirashaq-26**.
2. If it says no billing/credit: confirm the grant first at **https://console.cloud.google.com/billing** (the $5 Google Developer Program DevOps credit must show as attached — organizers' link `g.dev/ai/usecloudcredits`).

### Step 2 · Enable the APIs (2 min)
1. Left menu → **APIs & Services → Enable APIs and Services** (or visit https://console.cloud.google.com/apis/library).
2. Search each name → click → **Enable** (repeat ×4):
   - `Cloud Run Admin API`
   - `Vertex AI API`
   - `Cloud Build API`
   - `Artifact Registry API`

### Step 3 · Vertex AI smoke — TEXT proof (3 min)
1. Open **https://aistudio.google.com/** → **New chat / prompt** (free tier uses your grant).
2. **Paste this prompt** (exact):
   ```
   In exactly 4 bullets, list the documents a Pakistani family typically needs to open a bank account succession case. One line per bullet.
   ```
3. Wait for the answer → **screenshot** the full page (prompt + answer + project visible) → save as **`credits/02a-vertex-text.png`**.

### Step 4 · Vertex AI smoke — VISION proof (2 min)
1. Same page → click the **+ / image** icon → upload **any photo from your phone** (e.g., a photo of your desk).
2. **Paste this prompt** (exact):
   ```
   Describe this image in one sentence.
   ```
3. **Screenshot** prompt + answer → **`credits/02b-vertex-vision.png`**.

### Step 5 · Cloud Run deploy — the big proof (5 min)
1. Console → search **Cloud Run** → **Create Service**.
2. **Container image URL** (exact): `us-docker.pkg.dev/cloudrun/container/hello`
3. Region: **asia-south1 (Mumbai)** → Service name: `mirashaq-proof`
4. Toggle **Allow unauthenticated invocations** → **Create** (leave everything else default).
5. Wait ~1 min for the URL like `https://mirashaq-proof-…a.run.app` →
   - **Screenshot #1** the service page with the URL → **`credits/03a-cloudrun-url.png`**
   - Click **Logs → Request logs** → **Screenshot #2** → **`credits/03b-cloudrun-logs.png`**
6. **💬 Send me the URL** — I'll hit it ×100 from here so your logs show real traffic.

### Step 6 · Money proof (2 min)
1. Console → **Billing → Budgets & alerts → Create budget** → Project: mirashaq-26 → amount **$5** → Create → **Screenshot** → **`credits/04-budget.png`**.
2. **Billing → Reports** (date: last 7 days) → you should see a tiny cents line for Vertex/Cloud Run → **Screenshot** → **`credits/05-billing-cents.png`**.
   *(Crop out any full account numbers before anything goes public.)*

### Step 7 · Zero-out (1 min)
1. Cloud Run → your service → **Edit & Deploy New Revision → Variables & Networking / Container → Minimum number of instances: 0** → Deploy.
2. **Screenshot** showing min instances 0 → **`credits/06-min-instances-0.png`**.

**You're done when these 6 files exist:** `02a, 02b, 03a, 03b, 04, 05, 06` (7 screenshots) + you sent me the Cloud Run URL.

---

## Option B — I do it from here (you make ONE key)
If clicking through is annoying, hand me a **service account key** and I run Steps 2–7 programmatically from the sandbox (Vertex calls, Cloud Run deploy, 100 hits, screenshots of responses via API).

Your only job (exact clicks):
1. Console → search **IAM & Admin → Service Accounts** → **+ Create Service Account**.
2. Name: `mirashaq-burner` → **Create and Continue**.
3. **Role 1**: `Vertex AI User` · **Role 2**: `Cloud Run Admin` · **Role 3**: `Cloud Build Builder` → Continue → **Done**.
4. Click the new account → **Keys tab → Add Key → Create new key → JSON** → Create (a `.json` file downloads).
5. **Send me the JSON file** (drop it anywhere in the workspace, e.g. `uploads/`).

⚠️ That JSON = full control of those 3 roles on `mirashaq-26`. It's a throwaway project, so risk is low — but **never** commit it to git (I'll store it in `.secrets/` with 600 permissions like the API keys).

---

## Proof pack checklist (submission needs these)
| File | Proves |
|---|---|
| `02a-vertex-text.png` | Gemini grant works (text) |
| `02b-vertex-vision.png` | Gemini grant works (vision) |
| `03a-cloudrun-url.png` | Cloud Run deploy live |
| `03b-cloudrun-logs.png` | Real request logs |
| `04-budget.png` | Budget alert armed ($0.01 discipline) |
| `05-billing-cents.png` | Credit actually consumed (cents) |
| `06-min-instances-0.png` | Nothing idles → $0 after expiry |

## Troubleshooting
- **"Billing required"** → the $5 credit isn't attached yet → redo the grant from the organizers' link first.
- **Region unavailable** → try `europe-west1` instead of asia-south1.
- **No cents visible yet** → usage can take a few minutes to appear in Reports; Cloud Run hello image alone may show $0.00 — **Vertex calls are what generate the cents**, so do Steps 3–4 first.
- **Stuck anywhere** → tell me exactly what the screen says; I'll talk you through the next click.
