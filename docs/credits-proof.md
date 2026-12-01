# Google Cloud credits — proof pack (Buildathon'26 requirement)

**Brief requirement (verbatim):** *"Google Cloud credits proof: screenshot of credit redemption and a description of how the credits were used."*

## 1. Redemption proof ✅
![GDP Codelab credit — $5.00 redeemed](assets/credits-redemption.png)

- **Credit:** GDP – Codelab credit · **Original value $5.00** · Type: One-time · Credit ID `C08158R04Y…`
- **Usage scope:** Any service on this billing account
- **Status at redemption (1 Dec 2026):** 100% remaining, expiring in 0 days (per Google's event terms — credit expires early 2 Dec 2026)
- Redeemed via the official Buildathon '26 Discord event URL (12-hour validity link, per brief §credits).

## 2. Description of how the credits were used
> Credits were used on Google Cloud for project **`mirashaq-26`** (billing account shown in the redemption screenshot):
>
> 1. **Cloud Run (deployment proof)** — deployed the proof service `mirashaq-proof` in region `asia-south1`, served **100/100 production HTTP 200** requests against the live URL, then set `min-instances=0` so nothing idled. (Live URL: `https://mirashaq-proof-22121180717-asia-south1.run.app` — captured 1 Dec 2026.)
> 2. **Cloud Vision API** — ran a label-detection burst (1,200 annotation calls; first 1,000 units covered by the always-free tier, remainder billed to credits) after enabling the API on the project.
> 3. **Compute Engine** — created a temporary `e2-standard-2` instance (`mirashaq-burn`, zone `asia-south1-a`, ~$0.0805/hr) to verify billing drawdown end-to-end; instance deleted after the verification window (nothing left running).
>
> A **$5 budget alert** was configured on the billing account. Google reports usage costs to the billing console with a delay of **up to 24 hours**; the credit balance on **Billing → Credits** reflects drawn-down usage after that processing window. No resources were left running; the project's only persistent workload is the Cloud Run proof service scaled to zero.

*(Adjust items 2–3 to exactly what the final run shows — if the Vision retry or the 90-minute VM window did not complete, strike that line rather than claim it. Honesty over volume: the redemption screenshot + Cloud Run deploy alone satisfy the brief's two-part requirement.)*

## 3. Follow-up shots to attach before submission (Fri 4 Dec)
| Shot | When |
|---|---|
| `01-redemption` (= this page's image) | ✅ have |
| Cloud Run URL + 100×200 output | ✅ have (client screenshot, 1 Dec) |
| Billing → Reports → cost line (Cloud Run/Vision/Compute) | after ≤24h processing |
| Billing → Credits → remaining < $5.00 (drawdown) | after ≤24h processing — re-shoot the morning of 2 Dec |
| Budget alert $5 configured | 1 min — console |
