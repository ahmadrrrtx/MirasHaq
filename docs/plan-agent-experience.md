# Plan — Agent Experience v3 ("cook it"): ChatGPT-grade chat + visible thinking + trilingual Laws

_Sprint plan for the /agent redesign & Laws section. Supersedes plan-agent-great §6 step 8 (design)
and extends §4. Written 2026-12-02. Freeze 4 Dec noon · submit 9:00 PM PKT 4 Dec._

## 0. What the client asked (verbatim intent)

1. Agent page opens like ChatGPT — an elevated, theme-first welcome screen.
2. When the user asks something, the agent **thinks, and the user SEES the thinking** (streamed).
3. The **user chooses how the agent thinks** (thinking mode).
4. Attach documents (deep read) stays.
5. **Source search** — search the statute corpus.
6. A **Laws section in Urdu, Roman Urdu, and English**.
7. Team works the tasks; gates stay green; no invented law.

## 1. Team task board (archive/agent.md roster → this sprint)

| Role | Task | Acceptance |
|---|---|---|
| **Product lead** | Scope lock: welcome screen + streaming thinking + 3 modes + /laws + source search. Cut anything not above. | This doc §0 = backlog, nothing else ships. |
| **Legal Counsel (LC)** | Gate every new string: laws-trilingual summaries = plain-language only, no new numbers/sections; 498 ban extended to new file; disclaimers on /laws + agent. | `tests/unit/laws-trilingual.test.ts` + legal-gate stay green. |
| **RAG engineer** | `/api/laws` (GET q/act/lang) over statutes-index (663); reuse BM25-lite; headings+summaries merged from laws-trilingual. | search('polygamy') → MFLO s6; act filter works; server-only. |
| **Agent engineer** | `/api/agent` streaming SSE: status → THINK → streamed ANSWER (JSON tail: followUps+citations); modes quick/deep/research change retrieval depth + token budget + think line. Offline templates still stream. | curl -N shows event stream; JSON contract unchanged for non-stream. |
| **Chat UX designer** | Welcome screen (seal + tagline + example cards), centered composer, mode picker, thinking panel (animated + collapsible), streamed answer render, source chips, follow-up chips, graph confirm path preserved. | /agent first paint = welcome; demo scenario works. |
| **i18n/UR** | All new UI keys ×2 (EN/UR) + Roman-Urdu outputs come from laws-trilingual (not dict). | keys ×2 test green; no EN-only strings. |
| **QA** | Unit tests for laws search, trilingual integrity, stream parser, mode enum; full gate run; live smoke (stream + laws + graph + rate-limit). | 257+ tests green, lint 0, build, smoke log in Ledger 018. |
| **Docs** | LEDGER 018 + this plan + datasets-verified cross-link. | pushed. |

## 2. Architecture

### 2.1 Streaming contract (`/api/agent`, `stream:true`)

SSE `data:` events (one JSON per line):

```
{type:'status', phase:'retrieving', found:3, flow:'daughter_denied_share'|null}
{type:'status', phase:'thinking'}
{type:'thinking', delta:'...'}          // model THINK line, streamed
{type:'answer',  delta:'...'}           // model reply string, streamed (escaped JSON string body)
{type:'done',    followUps:[...], citations:[{ref,sourceId}], sources:[{id,title,url}], provider:'gemini'|groq|offline'}
{type:'error',   code:'rate_limited'|...}
```

Model output format (temp 0, single call, both providers):

```
THINK: <1-3 sentences, user's language, what I'm checking>
JSON: {"reply":"...","followUps":[...],"citations":[{"ref","sourceId"}]}
```

Server transform (`src/lib/llm/stream-format.ts`, unit-tested): before `JSON:` → thinking deltas;
after → extract `"reply":"` string chars (escape-aware) → answer deltas; on stream end → full
JSON.parse for followUps/citations (fallback: whole tail = plain reply).

Order of attempts (revised during build): **Groq stream `openai/gpt-oss-120b` first** (Gemini free
tier was 429/503 all sprint — wasting ~300ms/turn) → Gemini non-stream (single delta through the
same parser) → offline template (chunked with tiny delays so the UI still "streams").
Done-event fallbacks: if the model omits followUps/citations, the server injects the flow's
follow-ups + step sources so chips never come back empty.

### 2.2 Thinking modes (user chooses how it thinks)

| mode | retrieval | think line | answer budget |
|---|---|---|---|
| `quick` | top-1 statute + flow | short | 350 tok |
| `deep` (default) | top-3 + flow + anatomy | full | 700 tok |
| `research` | top-5 + full excerpts (1200c) + flow/anatomy | full + "verify" pass reminder | 1100 tok |

Persisted in `localStorage mirashaq:think-mode`. Shown as a segmented control on the composer
(⚡ Quick · 🔍 Deep · 📚 Research) with one-line tooltip each. Rate limit unchanged (10/min).

### 2.3 `/api/laws` + `knowledge/laws-trilingual.json`

- `laws-trilingual.json`: for a curated core (MFLO 11 + Transfer of Property 20 key + Limitation 8
  + PPC 12 family/property-relevant) → `{key:'act|section', heading:{en,roman,ur},
  summary:{en,roman,ur}}`. Generated ONCE by Groq temp 0 from the exact index text (prompt: plain
  language, no new numbers, no 498, label not-official-translation), then committed as data.
- LC tests: every key exists in statutes-index; all 3 langs present; lengths ≤ 400; **no "498"**;
  no penalty figures (regex for Rs/yr patterns) in summaries; `_meta` disclaimer.
- GET `/api/laws?q=polygamy&act=mflo&lang=ur&limit=12` → hits merged with trilingual (lang picks
  heading+summary variant; English original text always included as `text`).

### 2.4 `/laws` page (the section)

- Language toggle: **English | Roman | اردو** (drives headings/summaries/UI copy).
- Search box (source search) + act chips + result rows → expandable: localized summary, original
  English statute text ( collapsible, "original text (English)" ), citation + anchor `#mflo-6`.
- Banner: "Plain-language summaries — not an official translation; original English text from
  CC-BY dataset; not legal advice."
- Nav: add `laws` to shell NAV (9 items, horizontal scroll on mobile).

### 2.5 `/agent` page (ChatGPT-grade, our theme)

- **Welcome (empty chat):** centered seal (icon-192), wordmark, tagline, 6 example cards
  (2 rights-flow, 2 facts→calculator, 1 laws, 1 docs), laws link, mode picker hint.
- **Composer (bottom-center, elevated):** attach (deep read) · mic · mode segmented control ·
  input · send. Enter sends, Shift+Enter newline.
- **Chat:** user right (navy), agent left (paper). Agent message = optional **thinking panel**
  (collapsible, animated shimmer + live THINK text + status badges "🔎 N laws checked") then the
  streamed answer (bold/lists via tiny renderer), then source chips ↗, follow-up chips (fill,
  never auto-send), graph summary card (confirm → /flow preserved).
- Footer strip: disclaimer + mode name. Session restore kept (mirashaq:agent-chat).
- Design: navy #0f4c46 / teal / paper, Noto Naskh + Nastaliq, RTL mirrors (dir from layout).

## 3. Build order (dependencies)

1. Clean preview restart (stop dev → rm .next → start) — client reported broken.
2. This plan + team board (done here).
3. Generate `laws-trilingual.json` (Groq batch, temp 0) → LC tests.
4. `agent-search`: `searchLaws()` + `stream-format` helpers (unit-tested).
5. `/api/laws` route.
6. `/api/agent`: modes + SSE streaming (JSON path kept for tests/back-compat).
7. i18n keys ×2 (rfind rule for 2nd dict).
8. `/laws` page + nav.
9. `/agent` redesign (full rewrite — write_file, not patch).
10. Tests → gates → smoke → LEDGER 018 → commit → push → demo (woman-property scenario).

## 4. Cut order if time-boxed (never cut: LC tests, disclaimers, engine confirm-gate, offline fallback)

1. research mode → deep only (mode picker with 2 options)
2. anatomy in /laws browse (agent keeps it)
3. welcome example cards → static chips row
