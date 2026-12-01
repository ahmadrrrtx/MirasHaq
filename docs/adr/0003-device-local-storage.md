# ADR-0003 — Case storage: device-local (localStorage) instead of Firestore

**Date:** 2026-12-01 · **Status:** Accepted · **Supersedes:** `docs/database.md` Firestore plan for v1 · **Deciders:** ED + SL + client (org policy)

## Context
The plan (Phase 1/2, challenge §6) called for Firestore (Spark) save/load of cases. Two hard constraints arrived after that plan was written:

1. **Client's organization forbids creating API keys / service accounts** in the GCP project `mirashaq-26`. Browser Firestore requires a Firebase web config (an API key); Admin SDK requires a service account. Both paths are blocked by policy.
2. PII red line: no CNIC/documents ever leave the device (design-spec, PRD FR).

## Decision
v1 stores cases **device-local only**: `localStorage` keys `mirashaq:cases` (named cases, ≤20) and `mirashaq:pending` / `mirashaq:graph` (session handoff). Export = Print/PDF (print stylesheet keeps sources + disclaimer) + Share-as-text (clipboard).

## Consequences
- **Submission checklist deviation:** challenge §6 says "Firestore live (save/load case works)". We claim **save/load works, device-local**, and state the org-policy reason on stage/README — never claim Firestore we don't run.
- Chaos gate "kill Firestore → draft still works" becomes trivially true (there is no Firestore).
- Cross-device sync (overseas family sharing one case) = post-event backlog if policy allows a keyless backend (e.g., self-hosted) — NOT committed to judges.
- Security gate item "Firestore rules emulator tests" → N/A for v1; replaced by: no network writes exist for case data (asserted: case store never calls `fetch`).

## Alternatives considered
- Firebase web key (blocked by org policy).
- Server-side DB via service account (blocked by org policy; also adds a PII store we explicitly do not want).
- URL-encoded graph in share link (leaks family structure in history/logs; deferred).
