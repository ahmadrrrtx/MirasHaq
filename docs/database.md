# Database Design — Firestore (Spark)
**Version** 0.9 · 1 Dec 2026 · **Review:** Data Engineer ✓ · Security ✓

## 1. Why Firestore (vs Supabase) — one paragraph
No idle pause (Supabase sleeps after 1 week — fatal for judging-day demos), Google-stack synergy for credits proof, document model fits "one case with nested plan", daily free caps (50K reads/20K writes) ≫ demo load. Trade-off accepted: no joins/SQL — reporting done client-side or via scheduled export later.

## 2. Collections

```
users/{uid}                          # anonymous auth anchor
  └─ cases/{caseId}                  # one inheritance journey
       ├─ field: graph (HeirGraph)
       ├─ field: estate {gross, debts, funeral, wasiyyah, assets[]}
       ├─ field: progress {tickedDocs: string[], notes}
       ├─ field: flags[]             # cached rights flags (ids only)
       ├─ field: meta {createdAt, updatedAt, engineVersion, province, disclaimerVersion}
       └─ subcollection: reports/{reportId}   # immutable snapshots
sources/{sourceId}                   # optional server cache of bundled pack (else static)
telemetry/agg/{day}                  # {servedBy: {gemini: n, …}, errors: n} — no PII
```

**Deliberately absent:** CNIC numbers, document images, audio, real names, bank details. v1 stores **user-entered display labels only** (e.g., "son 1") + HMAC fingerprints if dedup needed.

## 3. Document shapes (TypeScript-ish)

```ts
HeirGraph = {
  deceased: { sex: 'male'|'female', era?: string },
  spouses: number,          // wives/husband count
  sons: number, daughters: number,
  parents: { mother: boolean, father: boolean },
  grandparents?: { maternal: boolean, paternal: boolean },
  siblings: { full: {m,f}, paternal: {m,f}, maternal: {m,f} },
  grandchildrenViaPredeceased?: { sons: number, daughters: number },
  others?: { uncles?: …, nephews?: … }   // engine-supported set
  notes?: string
}

Estate = {
  gross: number, debts: number, funeral: number,
  wasiyyah?: number,          // capped 1/3 by engine
  assets: Array<{ id, type: 'bank'|'land'|'society'|'vehicle'|'business'|'prizebond'|'other',
                  label, province, value? }>
}

Report = {
  generatedAt, engineVersion,
  shares: Array<{ heir, fraction, amount?, rule, blockedBy? }>,
  journey: Array<{ assetId, action: 'intiqal'|'sc'|'society'|'loa'|'court', checklistId, province }>,
  flags: Array<{ id, severity, citationId, text }>,
  sources: SourceId[],
  servedBy: string[],         // gemini|groq|…
  disclaimer: string
}

Source = { id, title, url, fetchedAt, quote? }
```

## 4. Indexes
- `cases`: `meta.updatedAt DESC` (list view), `meta.province` (demo filter). Composite: `(meta.updatedAt DESC, meta.province)`.
- `reports`: none beyond parent (read via caseId).
- Telemetry append-only by day key (single-doc increment — watch write budget: aggregate client-side, flush ≤1/min).

## 5. Security rules (target)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
      match /cases/{caseId} {
        allow read, write: if request.auth.uid == uid;
        allow read: if false; // nested explicit for clarity
        match /reports/{reportId} {
          allow read: if request.auth.uid == uid;
          allow write: if false;   // server-only writes (admin SDK)
        }
      }
    }
    match /telemetry/{doc} { allow write: if request.auth != null; allow read: if false; }
  }
}
```
Client writes limited to `cases` (their own) with **field-size validation** in rules (e.g., graph < 8 KB) to prevent quota abuse. Reports written server-side (admin) → immutable audit trail.

## 6. Retention & privacy
- Case TTL: user-deletable anytime (client delete + rule); **90-day scheduled sweep** (Cloud Function needs Blaze — instead: lazy delete on list-load if `updatedAt > 90d`, or keep manual — document choice at build).
- Export: JSON/PDF client-side; deletion confirmation copy in Urdu.
- HMAC fingerprints: `HMAC_SHA256(secret, cnic)` truncated 128-bit — only if cross-case dedup needed; secret in env.

## 7. Quota headroom (demo math)
100 cases × (1 write create + 40 reads + 10 writes progress) = 4K reads / 1.1K writes ≪ 50K/20K daily. Reports subcollection: 100 writes total. Telemetry: ~1.4K writes/day if flushed/min — acceptable; else aggregate hourly.

## 8. Migration/backup
No prod data yet. Before post-event migration to SQL (if needed): export via Firebase console → CSV/JSON → Postgres (Supabase) with `cases`→`case`, `reports`→`report` 1:1. No lock-in risk beyond document shape documented above.
