// POST /api/parse — text/STT [+ optional file extraction] → provider chain → zod HeirGraph
// Rate limit: 10 req/min/IP (docs/TRD). Keys stay server-side.
import { NextResponse } from 'next/server';
import { heirGraphSchema } from '@/lib/schemas';
import { parseWithChain } from '@/lib/llm/chain';
import { createRateLimit } from '@/lib/rate-limit';
import { extractFiles, MAX_FILES, MAX_B64_CHARS, type FilePart } from '@/lib/llm/vision';

const rateLimit = createRateLimit(10, 60_000); // 10 req/min/IP (docs/TRD)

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
