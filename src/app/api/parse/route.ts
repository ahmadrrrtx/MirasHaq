// POST /api/parse — text/STT → provider chain → zod-validated HeirGraph
// Rate limit: 10 req/min/IP (docs/TRD). Keys stay server-side.
import { NextResponse } from 'next/server';
import { heirGraphSchema } from '@/lib/schemas';
import { parseWithChain } from '@/lib/llm/chain';

const WINDOW_MS = 60_000;
const MAX_REQ = 10;
const hits = new Map<string, number[]>(); // ip → timestamps (in-memory, single instance)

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

  let body: { rawTranscript?: unknown; locale?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  const rawTranscript = typeof body.rawTranscript === 'string' ? body.rawTranscript.trim() : '';
  if (rawTranscript.length < 3 || rawTranscript.length > 4000) {
    return NextResponse.json({ error: 'bad_transcript_length' }, { status: 422 });
  }
  const locale = body.locale === 'ur' || body.locale === 'roman' ? body.locale : 'en';

  const result = await parseWithChain({ rawTranscript, locale });

  if (result.graph === null) {
    // Offline terminal — UI shows guided entry (never a fabricated graph)
    return NextResponse.json(
      { provider: result.provider, graph: null, fallback: 'guided_entry', latencyMs: result.latencyMs },
      { status: 200 }
    );
  }

  const parsed = heirGraphSchema.safeParse(result.graph);
  if (!parsed.success) {
    // Provider returned malformed structure → treat as miss (do not ship bad graphs)
    return NextResponse.json(
      { provider: result.provider, graph: null, fallback: 'guided_entry', reason: 'schema_invalid' },
      { status: 200 }
    );
  }
  return NextResponse.json({
    provider: result.provider,
    graph: parsed.data,
    latencyMs: result.latencyMs
  });
}
