---
name: urdu-voice-copy
description: Roman Urdu / Urdu / voice UX copy standard for MirasHaq — use for every user-facing string, prompt, hint, error, TTS line, or demo script line.
---

# Urdu & voice copy standard

**Owner:** CL (Content & Urdu Lead) · **Applies to:** all UI strings, prompts, errors, TTS/STT hints, demo script

## Bilingual rule
- Every user-facing string exists in **English + Urdu (Nastaliq)** with RTL (`dir`) correctness; **Roman Urdu** is the primary *input* dialect (users type/ speak it), not a third UI language.
- Layout must survive both scripts (design-spec §6): no fixed-height buttons, test with longest Urdu string.

## Register
- **Urdu:** formal-leaning, dignified — موت مریض، ورثہ، ہسّہ، ورثہ کا راستہ — never colloquial slang for legal steps.
- **Roman Urdu:** natural spoken form, lowercase-friendly: "marhum ki family mein kaun kaun hain?" — matches voice prompts users already type.
- Avoid loaded words implying blame (no "jhagra wala case"); family-dispute threat model = neutral tone (security.md §6).

## Voice UX
- Prompts ≤ 12 seconds spoken; one question per turn; repeat + rephrase offered after 2 failures.
- STT results always shown for confirmation before parsing (never silently trust audio → graph).
- TTS read-back: `ur-PK` probe first (`speechSynthesis.getVoices()`); if absent, graceful fallback to default voice + note (FR-11).
- Whisper: server-side proxy only — audio never persisted (security red line).

## Hard constraints
- ❌ No legal advice phrasing ("aap ka haq hai X lein") — use: "کاغذات میں X کا ذکر ہے؛ قانونی مشورہ لیں".
- ❌ No machine-translated Urdu for statute summaries — LC reviews every legal string.
- ❌ Placeholder/lorem strings never ship (Phase 2 exit check).

## QA pass
Walk the 60s demo script aloud in Roman Urdu; flag any line that sounds translated, robotic, or >12s.
