# 04 · Legal Corpus — Applicable Laws, Processes & Case Law
**Role view:** Lawyers + Critical Thinkers · **Date:** 1 Dec 2026
**Status:** Research compilation for counsel review — NOT legal advice; product ships with disclaimers (§F).

## A. Statutes that govern the product's content

| Instrument | Jurisdiction | Key provisions we use | Product implication | Source |
|---|---|---|---|---|
| **Constitution 1973** | Federal | Art. 23 (property), Art. 25 (equality) | Rights framing; women's equality in inheritance messaging | standard text |
| **Letters of Administration and Succession Certificates Act, 2020** | ICT (federal) | NADRA may issue SC/LoA via Succession Facilitation Units; 5-step flow (application → heirs/assets → public notice → biometric → issuance/denial); fees Rs20,000 (≥Rs100k assets) / Rs10,000 (<Rs100k); denial certificate → court | Core of `nadra-route.json`; helpline 051-111-786-100 / 1777 | [pakobserver summary](https://pakobserver.net/letters-of-administration-and-succession-certificates-act-2020-by-q-a-minhas/) |
| **Succession Act, 1925** | Federal (general) | s.372–373 (SC petition), s.376 (extension to new debts/security); notice ~14–21 days; surety possible | Court-route flow; SC = movable assets | [qanoonidastak](https://qanoonidastak.com.pk/succession-certificate/), lawyerinpakistan |
| **Muslim Family Laws Ordinance, 1961** | Federal | Registration of marriages/divorces; wills limited to 1/3 (with heirs' consent post-death) | Wasiyyah cap in engine; FRC/marriage proof requirements | standard |
| **Qanun-e-Shahadat Order, 1984** | Federal | Evidence rules; presumptions about documents | Evidence tips on claim-cards | standard |
| **Punjab Land Revenue Act, 1967** | Punjab | **s.42, 42-A** (inheritance report to designated official at Arazi Record Centre), s.135-A; amendments May 2026 | `plra-intiqal.json`: **no succession certificate required** for inheritance mutation in Punjab | [PLRA official](https://www.punjab-zameen.gov.pk/mutationsInfo), [pakera](https://pakera.pk/inheritance-mutation-punjab-intiqal/) |
| **Punjab Enforcement of Women's Property Rights Act, 2021** (Act X of 2021, enacted 17 May 2021) | Punjab | s.3 ombudsperson powers (= Harassment Act 2010); s.4 complaint + DC summary enquiry **15 days**; s.5 order **preferably 60 days**, restore possession/title "including measures to perfect such title", police assistance, DC compliance **7 days**; s.6 complex → civil court reference; s.7 court-pending interplay; **s.8 market rent for period of deprivation**; s.9 any executive functionary | `rights-rules.json` + `ombudsperson.json` (Punjab: exists, but **office vacant since May 2025 → 4,000+ pending**); complaint is free, **no lawyer required** | [Legum full text](https://law.legumlawfirm.co/Punjab-Enforcement-of-Womens-Property-Rights-Act/), [courtingthelaw](https://courtingthelaw.com/2023/11/18/commentary/punjab-enforcement-of-womens-property-rights-act-2021/), [pakera](https://pakera.pk/women-property-rights-ombudsperson-punjab/) |
| **KP Women's Property Rights Act, 2019** | KPK | Same 15/60/7-day cadence; appeal to Peshawar High Court within **45 days**; secretariat 091-9212308 | KP ombudsperson card (active — Rs4.10B restored) | [pakera KP](https://pakera.pk/complain-women-property-inheritance-share-kp-ombudsperson-60-days/) |
| **Federal Enforcement of Women's Property Rights Act, 2021** | Federal | Ombudsperson machinery for federally administered areas | Islamabad card | cited in qanoonidastak litigation summary |
| **Sindh** | Sindh | Sindh passed law allowing NADRA to issue succession certificates (2021); **NO women's property ombudsperson statute** — court called this a "serious exception" | Sindh cards: NADRA route via lawyer (wakalatnama + search certificate for immovable); ombudsperson = **absent** → route to court/DC | samaa 2021 headline; qanoonidastak |
| **Criminal Law (Amendment) Act 2016 / PPC 498-A** | Federal | Coercion re: dowry/death-linked cruelty; SC (Nov 2026) suggested amendment/extension to inheritance deprivation | Mentioned in rights layer as "criminal remedy pointer", never as automatic claim | Dawn SC report |
| **Guardians and Wards Act, 1890** | Federal | Minor heirs need guardian before release of funds | Engine rule: minor present → NADRA route blocked → court/guardian amber | lawyerinpakistan "Common problems" |
| **Stamp Act 1899 / Registration Act 1908** | Federal | Affidavits on stamp paper; deed registration | Checklist line-items (Schedule-I attested by Oath Commissioner) | janopk/gnslaw |
| **NADRA Ordinance 2000** | Federal | Family-tree-based identity system (khandaan by birth + marriage) | Explains FRC quirks; FRC is family composition evidence, not final title adjudication | Reddit AMA + qanoonidastak |

## B. Case law (binding/persuasive anchors)

| Case | Date | Holding we encode | Source |
|---|---|---|---|
| **Supreme Court — inheritance deprivation judgment** (Justice Shahid Waheed, 106 pages) | **15 Nov 2026** | No inheritance mutation attested without NADRA family record; **written notice to every heir at their address** (incl. female heirs); recorded statement of any heir alleged underpaid; personal appearance + identity verification before attesting gift/sale/relinquishment/settlement; **female heir → woman revenue officer where available**; consider PPC 498A amendment | [Dawn](https://www.dawn.com/news/2044595/) |
| **LHC: W.P. 63956/2021 → PLD 2023 Lahore 711 (= 2022 LHC 398)** | decided 19 Jan 2022 / reported 2023 | Ombudsperson under Punjab Act 2021 can act **even when civil court proceedings pending** (s.7 proviso, own-motion + NGO complaints valid); DC + SHO must implement within 7 days | [pakistankanoon](https://pakistankanoon.com/pakistan-law-reporter/plr-2023/plr-2023-lahore/plr-2023-lahore-13/) |
| **LHC 2026 MLD 1001** (Civil Rev. 13153/2022, decided 12 Nov 2025) | reported Sep 2026 | A conceding statement about a Post Office account did **not** surrender house share; SC proceedings are summary — contested title needs civil court | [qanoonidastak](https://qanoonidastak.com.pk/succession-certificate/) |

## C. Province matrix (what the product tells users)

| | ICT | Punjab | KPK | Sindh | Balochistan | AJK/GB |
|---|---|---|---|---|---|---|
| NADRA SC/LoA route | ✅ Act 2020 | ✅ 2021 law | ✅ 2021 law | ✅ own law (via lawyer; wakalatnama + search certificate) | court (per guides) | court (verify — amber) |
| Land mutation (intiqal) | revenue office | **PLRA: no SC needed** (death cert+FRC+affidavit+CNICs) | revenue office | revenue (SC often demanded by offices — conflict flag) | revenue | revenue |
| Women property ombudsperson | federal act | ✅ Act X 2021 (**office vacant since May 2025**) | ✅ Act 2019 (**active**, Rs4.10B) | ❌ **no statute** | ❌ (verify amber) | verify amber |
| Overseas biometric | Pak ID app / missions (London, Manchester, Birmingham, Bradford, Jeddah, Riyadh, Medina, Dubai, Abu Dhabi, Doha) | same | same | same | same | same |

## D. Official process flows we render

1. **Death first:** hospital/home death certificate → graveyard slip → UC death certificate (≈Rs2–2.5k per r/karachi) → NADRA death registration + **CNIC cancellation** → FRC (≈Rs1,000, online 10–15 min).
2. **NADRA route (all-heirs-agree):** SFU application → heirs+assets list → **14-day public notice** (newspaper + website) → biometric (all heirs; Pak ID for abroad) → certificate **or** denial certificate → court.
3. **Court route:** advocate petition (SC s.372 / LoA) → court fee on asset value → notices + newspaper → evidence → certificate (± surety). Months; objections add months.
4. **Per asset after certificate:** bank/NSC/shares → present SC; land/house → **intiqal** at ARC/patwari (Punjab: 5 docs, no SC); housing society → society transfer (own fees, Rs150k observed); whole-estate sale → LoA.
5. **If deprived (women):** complaint to provincial ombudsperson (free, no lawyer) → DC enquiry 15 days → order ≤60 days → DC compliance 7 days → police assistance if needed → **market rent** for deprivation period → appeal (KP: PHC 45 days). Even with a civil suit pending.

## E. Official statistics for PRD (all citable)

- KP ombudsperson: **Rs 4.10 B** restored; 20,000+ hearings; backlog 2,397 cleared; 15–20 complaints/day; ~4,000 fresh cases; 97% open-court complaints resolved on site (Aug 2026 reports).
- Punjab: **10,000+** inheritance cases since 2021; ~6,000 resolved; **4,000+ pending**; office vacant since May 2025 (Pakistan Today, Apr 2026).
- One office, government response: **1,742 complaints / 38 districts**; 1,025 under process (qanoonidastak, Aug 2026).
- NADRA fees: Rs10k / Rs20k / Sindh Rs22k / duplicate Rs5k; FRC ≈Rs1k; certificate verification Rs50 (Samaa 2021 + janopk 2026).
- KP civil courts: >5,000 inheritance cases; ombudsman 975 pending (assajournal academic, earlier session).

## F. Mandatory product disclaimers (lawyer sign-off checklist)

1. Every report header: *"Guidance from cited public sources as of [date]. Not legal advice. Contested cases → consult a licensed advocate."*
2. Share results labelled **"calculation under standard Hanafi rules applied to the facts you entered — verify with an alim/advocate for complex estates (masail khawas)."*
3. Never assert title/ownership; never claim a certificate "will be issued."
4. Ombudsperson/complaint guidance = procedural info only; no representation.
5. Data notice: what we store, for how long, how to delete (links to security.md §retention).
6. Attribution: statutes cited with name+year; SC judgment with Dawn URL.
7. **Open questions for counsel before 4 Dec:** (a) any restriction on publishing share calculators for non-Muslim personal law (v1 = Muslim estates only — scope decision); (b) defamation risk if engine flags "possible omission" — wording must be neutral; (c) whether fee tables can drift (we date-stamp them).
