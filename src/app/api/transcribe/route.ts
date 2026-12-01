// POST /api/transcribe — audio file → Groq whisper-large-v3-turbo (voice entry STT)
// Rate: 5/min/IP · file cap 4 MB · key server-side only · Web Speech is the in-browser fallback.
import { NextResponse } from 'next/server';

const WINDOW_MS = 60_000;
const MAX_REQ = 5;
const MAX_BYTES = 4_000_000;
const hits = new Map<string, number[]>();

function rateLimit(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_REQ) {
    hits.set(ip, list);
    return false;
  }
  list.push(now);
  hits.set(ip, list);
  return true;
}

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

  const key = process.env.GROQ_API_KEY;
  if (!key) {
    // No key (CI / chaos mode) → UI falls back to Web Speech or typed entry
    return NextResponse.json({ error: 'stt_unavailable', fallback: 'web_speech' }, { status: 503 });
  }

  const fd = new FormData();
  fd.append('file', file, file.name || 'recording.webm');
  fd.append('model', 'whisper-large-v3-turbo');
  fd.append('response_format', 'json');

  try {
    const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: fd,
      signal: AbortSignal.timeout(20_000)
    });
    if (!r.ok) {
      return NextResponse.json({ error: 'stt_provider_error', status: r.status }, { status: 502 });
    }
    const data = (await r.json()) as { text?: string };
    const text = (data.text ?? '').trim();
    if (!text) {
      return NextResponse.json({ error: 'empty_transcript' }, { status: 502 });
    }
    return NextResponse.json({ text, provider: 'groq-whisper' });
  } catch {
    return NextResponse.json({ error: 'stt_timeout' }, { status: 504 });
  }
}
