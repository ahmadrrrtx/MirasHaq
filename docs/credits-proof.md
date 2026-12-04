# Google Cloud credits — proof pack (DevFest Buildathon '26 requirement)

**Brief requirement (verbatim):** *"Google Cloud credits proof: screenshot of credit redemption and a description of how the credits were used."*

## 1. Redemption proof ✅

![GDP Codelab credit — $5.00 redeemed](assets/credits-redemption.png)

- **Credit:** GDP – Codelab credit · **Original value $5.00** · Type: One-time · Credit ID `C08158R04Y…`
- **Usage scope:** any service on that billing account
- **Status at redemption (1 Dec 2026):** 100% remaining, expiring in 0 days (per Google's event terms — this credit expires early on 2 Dec 2026)
- Redeemed via the official Buildathon '26 Discord event URL (12-hour validity link, per the brief's credits section).

## 2. How the credits were used

> The credit paid for the Google Cloud work behind the app, on project **`mirashaq-26`** (the billing account
> shown in the redemption screenshot):
>
> 1. **Cloud Run** — a proof service (`mirashaq-proof`, region `asia-south1`) deployed as the deployment and
>    billing proof: the service answered a loop of production HTTP requests with 200s, then `min-instances` was
>    set to 0 so nothing idles.
> 2. **Gemini API** — model calls from the same project while the agent chain was being built and tested,
>    before the shipped app settled on its free-tier providers.
>
> The public build then runs on free tiers on purpose — Vercel Hobby for hosting, Groq as the last-resort model —
> so no credit is needed to keep the demo online. Nothing is left running on the billing account, and the
> remaining balance simply expires with the event.

## 3. Notes for a reviewer

The Cloud Run proof service has since been scaled to zero and its hostname no longer serves traffic; the
redemption screenshot above plus the description in §2 are the credit proof. The shipped product does not
depend on any Google Cloud resource: it is a static/SSR Next.js app on Vercel with the case stored in the
browser.
