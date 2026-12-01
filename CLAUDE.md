# CLAUDE.md
This repository is the MirasHaq buildathon build (formerly "Waris" — renamed, see docs/adr/0001-product-name.md).

1. Read `agent.md` first — team charter, skills matrix, red lines, Definition of Done.
2. Read `IMPLEMENTATION_PLAN.md` — you are executing a phase; hit its exit boxes.
3. Legal facts live in `research/04-legal-corpus.md` + `knowledge/sources.json` — never improvise legal/fee claims.
4. Engine is deterministic (`src/engine/`) — LLMs parse/explain only. 30+ vectors in `tests/` are the gate.
5. Every claim card needs a source + fetchedAt. Every user-facing string passes `urdu-voice-copy` + `legal-claim-gate` when applicable.
