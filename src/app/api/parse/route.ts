// POST /api/parse — text/STT [+ optional file extraction] → provider chain → zod HeirGraph
// Rate limit: 10 req/min/IP (docs/TRD). Keys stay server-side.
import { NextResponse } from 'next/server';
import { heirGraphSchema } from '@/lib/schemas';
import { parseWithChain } from '@/lib/llm/chain';
import { createRateLimit } from '@/lib/rate-limit';

const rateLimit = createRateLimit(10, 60_000); // 10 req/min/IP (docs/TRD)

type FilePart = { mime: string; name: string; b64: string };

const MAX_FILES = 3;
const MAX_B64_CHARS = 2_600_000; // ~2MB/file base64 — keeps request under serverless body cap

/** Read attached image/PDF with Gemini (multimodal) → plain facts. null on any failure. */
async function extractFiles(files: FilePart[]): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  try {
    const parts: unknown[] = [
      {
        text:
          'Extract every family and estate fact from these files as short plain sentences (names as roles only: marhum, wife, son…; counts; alive/deceased; assets with amounts; city/province). Roman Urdu or English. No commentary, no advice, max 40 lines.'
      },
      ...files.map((f) => ({ inline_data: { mime_type: f.mime, data: f.b64 } }))
    ];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30_000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ parts }] }),
        signal: ctrl.signal
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('\n').trim();
    return text && text.length > 10 ? text.slice(0, 4000) : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (!rateLimit(ip)) {
    return NextResponse.json({ error: 'rate_limited', retryInSec: 60 }, { status: 429 });
  }

  let body: { rawTranscript?: unknown; locale?: unknown; files?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  const rawTranscript = typeof body.rawTranscript === 'string' ? body.rawTranscript.trim() : '';
  const files: FilePart[] = Array.isArray(body.files)
    ? body.files
        .slice(0, MAX_FILES)
        .map((f) => f as Partial<FilePart>)
        .filter((f): f is FilePart =>
          typeof f?.mime === 'string' &&
          typeof f?.b64 === 'string' &&
          f.b64.length <= MAX_B64_CHARS &&
          ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(f.mime)
        )
    : [];
  if (rawTranscript.length < 3 && files.length === 0) {
    return NextResponse.json({ error: 'bad_transcript_length' }, { status: 422 });
  }
  if (rawTranscript.length > 4000) {
    return NextResponse.json({ error: 'bad_transcript_length' }, { status: 422 });
  }
  const locale = body.locale === 'ur' || body.locale === 'roman' ? body.locale : 'en';

  // File reading (deep-read): attach extracted facts to the transcript before the chain.
  let fileRead: 'none' | 'ok' | 'failed' = 'none';
  let transcript = rawTranscript;
  if (files.length > 0) {
    const extracted = await extractFiles(files);
    if (extracted) {
      fileRead = 'ok';
      transcript = `${rawTranscript}\n\n[Attached files — extracted facts]\n${extracted}`.slice(0, 6000);
    } else {
      fileRead = 'failed';
    }
  }

  const result = await parseWithChain({ rawTranscript: transcript, locale });

  if (result.graph === null) {
    // Offline terminal — UI shows guided entry (never a fabricated graph)
    return NextResponse.json(
      { provider: result.provider, graph: null, fallback: 'guided_entry', latencyMs: result.latencyMs, fileRead, extracted: fileRead === 'ok' ? transcript.slice(rawTranscript.length) : undefined },
      { status: 200 }
    );
  }

  const parsed = heirGraphSchema.safeParse(result.graph);
  if (!parsed.success) {
    // Provider returned malformed structure → treat as miss (do not ship bad graphs)
    return NextResponse.json(
      { provider: result.provider, graph: null, fallback: 'guided_entry', reason: 'schema_invalid', fileRead },
      { status: 200 }
    );
  }
  return NextResponse.json({
    provider: result.provider,
    graph: parsed.data,
    latencyMs: result.latencyMs,
    fileRead,
    extracted: fileRead === 'ok' ? transcript.slice(rawTranscript.length) : undefined
  });
}
