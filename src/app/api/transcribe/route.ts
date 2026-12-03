// POST /api/transcribe — audio → transcript (Urdu / Roman Urdu / English).
// Primary: Gemini audio input (inline_data) — billed to the credit-linked GCP project (P3).
// Fallback: Groq whisper (existing). Limits: ≤5 MB, recommend ≤60 s clips (client caps).
// Key server-side only · rate 5/min/IP · Web Speech remains the in-browser fallback (R5).
import { NextResponse } from 'next/server';
import { createRateLimit } from '@/lib/rate-limit';

const MAX_BYTES = 5_000_000; // ~5 MB (≈60 s webm/opus at 64 kbps)
const rateLimit = createRateLimit(5, 60_000); // 5 req/min/IP on STT

const LANG_HINT: Record<string, string> = {
  ur: 'Urdu (Nastaliq script).',
  roman: 'Roman Urdu (Urdu words in Latin letters).',
  en: 'English.',
  auto: 'Undetermined — detect whether it is Urdu (Nastaliq script), Roman Urdu, or English, and transcribe accordingly.'
};

export async function POST(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (!rateLimit(ip)) {
    return NextResponse.json({ error: 'rate_limited', retryInSec: 60 }, { status: 429 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'invalid_form' }, { status: 400 });
  }
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'file_required' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'file_too_large', maxBytes: MAX_BYTES }, { status: 413 });
  }
  const lang = typeof form.get('lang') === 'string' ? String(form.get('lang')) : 'roman';
  const hint = LANG_HINT[lang] ?? LANG_HINT.auto;

  // ── 1) Gemini audio input (credit-linked project key, server-side only) ──
  const gemKey = process.env.GEMINI_API_KEY;
  if (gemKey) {
    try {
      const b64 = Buffer.from(await file.arrayBuffer()).toString('base64');
      const mime = file.type || 'audio/webm';
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-3.8-flash'}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': gemKey },
          body: JSON.stringify({
            contents: [{
              parts: [
                {
                  text:
                    'Transcribe this audio exactly as spoken. Language: ' + hint +
                    ' Reply with ONLY the transcript text — no labels, no commentary, no translation.'
                },
                { inline_data: { mime_type: mime, data: b64 } }
              ]
            }],
            generationConfig: { temperature: 0, maxOutputTokens: 1600 }
          }),
          signal: AbortSignal.timeout(25_000)
        }
      );
      if (res.ok) {
        const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const text = (data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '').trim();
        if (text) return NextResponse.json({ text, provider: 'gemini-audio' });
      }
    } catch { /* fall through to Groq */ }
  }

  // ── 2) Groq whisper fallback ──
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    return NextResponse.json({ error: 'stt_unavailable', fallback: 'web_speech' }, { status: 503 });
  }
  try {
    const fd = new FormData();
    fd.append('file', file, file.name || 'recording.webm');
    fd.append('model', 'whisper-large-v3-turbo');
    fd.append('response_format', 'json');
    const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${groqKey}` },
      body: fd,
      signal: AbortSignal.timeout(20_000)
    });
    if (!r.ok) {
      return NextResponse.json({ error: 'stt_provider_error', status: r.status }, { status: 502 });
    }
    const data = (await r.json()) as { text?: string };
    const text = (data.text ?? '').trim();
    if (!text) return NextResponse.json({ error: 'empty_transcript' }, { status: 502 });
    return NextResponse.json({ text, provider: 'groq-whisper' });
  } catch {
    return NextResponse.json({ error: 'st_timeout' }, { status: 504 });
  }
}
