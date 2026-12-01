# Design Spec — MirasHaq
**Version** 1.0 · 1 Dec 2026 · **Review:** Designer ✓ · PK Market Researcher ✓ · Accessibility lens ✓ · **Logo approved by client (pick #2, 1 Dec)**
**Design north star:** *A calm, plain-speaking family advisor — not a legal portal, not a chatbot toy.*

## 1. Principles
1. **Roman Urdu first, Urdu second, English third** — switchable, persisted. Copy like a trusted relative: *"Aap ke case mein yeh papers chahiye"* — never "pursuant to Section…".
2. **One decision per screen** in the core flow (5 steps max to first report).
3. **Voice everywhere** — mic on every input; read-aloud on every report; text always visible (voice is additive, never blocking).
4. **Evidence is UI:** every card has a source chip (domain + date). Amber cards explain the offline next step.
5. **Respect the moment:** this is bereavement software — no gamification, no dark patterns, no "AI magic" claims; warm neutral palette, generous spacing.
6. **RTL-ready:** layout mirrors for Urdu (Nastaliq font: Noto Nastaliq Urdu fallback Noto Sans Arabic); numerals Latin by default (PK convention) with option.

## 2. Information architecture

```
Home (trust + start)
 └─ Step 1 Marhum/Marhuma (deceased: sex, #wives/husband)
 └─ Step 2 Waris (heirs — chips + counts, voice add: "do bete, ek beti")
 └─ Step 3 Maal (debts/funeral/wasiyyah + asset list w/ type+province)
 └─ Step 4 Report
      ├─ Hisse (share chart + rule popovers)
      ├─ Raasta (journey: per-asset action plan)
      ├─ Papers (checklist w/ tick + gap states)
      ├─ Haqooq (rights flags + ombudsperson cards)
      └─ Sources (all citations, dates)
 └─ Export (PDF / print / WhatsApp text)
```

Entry points: **"Demo dekhein"** (seeded fictional family, 3 clicks) beside **"Shuru karein"**.

## 3. Screen specs (key screens)

### 3.1 Home
- Hero: one sentence value + two CTAs. Trust row: *"Har baat ka source"* chips (Dawn, PLRA, NADRA fee table) + disclaimer line.
- Language toggle (اردو / Roman / EN) top-right; voice-help button.

### 3.2 Heir intake (Step 2)
- Chip-based counts (tap ±) grouped: Shohra/Zawja, Bachay (betai/beti), Walidain, Dada-dadi, Behen-bhai (khala/phuppo/taya/mama distinctions in Roman Urdu sub-labels), Pote (predeceased child).
- Mic button with waveform; parse → **confirmation card** (user must confirm graph before compute — accuracy gate).
- Inline hint when a group is empty: *"Kya koi beti bhi hai? NADRA FRC mein zaroor check karein"* (omission nudge, neutral tone).

### 3.3 Report (the hero screen)
- **Share section:** horizontal 100% stacked bar (accessible table fallback), each segment tappable → rule card (*"Beta ko do guna hissa — Surah Nisa 4:11"* + source chip).
- **Journey section:** timeline cards per asset — icon (bank/land/society), action verb (*"Intiqal karwana hai"*, *"Succession certificate chahiye"*), docs checklist, fee if known (dated), province badge.
- **Rights section (only if flags):** severity-styled cards (info blue / warn amber / critical red — never alarmist). Punjab card includes: *"Ombudsperson free hai, lawyer ki zaroorat nahi — magar Punjab office abhi khali hai (Apr 2026): court route batayein."*
- **Footer on every report:** engine version, generated date, disclaimer, `servedBy` in a tiny debug disclosure (judges love it).

### 3.4 Export
- PDF via client render; WhatsApp-friendly plain text summary (Urdu) — PK's native sharing medium.
- Big disclaimer block on PDF page 1 bottom + last page.

## 4. Components

| Component | Spec |
|---|---|
| **SourceChip** | domain + date pill; tap → sheet with title, quote, URL (opens new tab). Colors: neutral gray (not link-blue) to avoid clickbait feel |
| **AmberCard** | bg #FFF7E6, border #FA8C16, icon info, **required content:** what's unverified + exact offline step + official phone |
| **ShareBar** | 8px height, 100% width, min segment 2% with overflow list; a11y table below |
| **ChecklistRow** | checkbox + doc name + source chip + "kahan se" one-liner (e.g., "FRC: online, ~Rs1,000, 10 min") |
| **VoiceButton** | states: idle/listening(pulse)/processing/denied; permission denial → typed fallback never blocked |
| **DisclaimerBanner** | global, dismissible only within session, appears on export always |
| **FictionalBadge** | demo data: dashed border + "Fictional demo data" watermark on report |

## 5. Visual language
- **Palette:** ink #1F2937, paper #FAFAF7, accent deep green #0F766E (trust, PK-friendly), amber #FA8C16 (unverified), red #B91C1C (critical only), chart hues colorblind-safe (Okabe-Ito subset).
- **Type:** UI — Noto Sans Urdu/Inter; report body ≥16px; Nastaliq line-height ≥2.0 (required for readability).
- **Density:** low — one idea per card; max 2 cards per viewport on mobile (target: mid-range Android).
- **Motion:** ≤150ms transitions; respect `prefers-reduced-motion`; no confetti (bereavement context).

## 6. Accessibility (award-adjacent, not primary claim)
- WCAG 2.2 AA: contrast ≥4.5:1 body; focus rings visible; skip-link; live regions for voice status (`aria-live=polite`).
- TalkBack/VoiceOver labels on all chips/buttons (Urdu label + English fallback).
- Target: readable at 200% zoom; no color-only meaning (severity = icon + text).
- Voice read-back uses report headings as utterance boundaries; pause/stop control always visible.

## 7. Content voice guide (copywriting)
- Address as *aap*. Use *marhum/a* respectfully; avoid *jaidad ka qanoon* legalese.
- Numbers: *"1/8 hissa (12.5%)"* — fraction + percent together (threads show confusion over fractions alone).
- Never: *"guaranteed"*, *"aap ka haq hai — hum prove karenge"*. Always: *"source ke mutabiq… confirm karein"*.
- Share-waiver language (critical): neutral, informative — *"Agar koi apna hissa chhorne ka keh raha hai, zor na dein. SC ne 15 Nov 2026 ko har waris ko notice ka haq diya hai."*

## 8. Demo script design (60s live judging)
0–10s Home → **Demo** button. 10–25s graph fills (wife,2 sons,1 daughter, both parents) — voice line plays. 25–40s report loads: share bar animates + daughter's flag card pops with SC citation. 40–50s journey: bank → SC, land → intiqal (Punjab no-SC note), society → transfer. 50–60s: PDF export click + "sources" scroll + debug `servedBy` badge. Backup: offline-mode toggle if APIs die on venue wifi.

## 9. Brand assets
**Logo — v2 APPROVED (client pick 1, 1 Dec 2026):** circular **seal** — girih-inspired octagram in deep teal `#0f766e` with antique-gold `#c9a227` accents, balance-scale core on paper `#faf7f2`. Conveys authority, justice, and heritage (replaces the v1 tree mark).
- `design/logo-mark-v2.png` (approved AI master, 1408×768) → `design/logo-seal.png` (auto-cropped 708² canonical)
- `src/app/icon.svg` = reduced-detail vector seal for ≤32px (favicon)
- Generated set (crop+resize pipeline): `public/icon-{16,32,180,192,512}.png`, `apple-icon.png`, `favicon.ico` (+ `src/app/favicon.ico`)
- **Usage:** ≥64px = `logo-seal.png` (full detail); ≤32px = `icon.svg` simplified; lockup (wordmark) still uses v1 tree geometry until DL redraws type-only lockup in Phase 2. Never recolor/rotate. Clear space = inner gold ring radius.

**Still to produce:** wordmark lockup redraw (MirasHaq + میراث حق beside seal), 3 hero illustrations (max), icon set (bank/land/society/court/ombudsperson), Okabe-Ito chart colors, Urdu copy deck, demo seed content (fictional "Ch. Rafiq" family, Lahore), OG image with disclaimer microcopy.
