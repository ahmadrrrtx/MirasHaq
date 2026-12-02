// GET /api/laws — source search over the statute corpus (663 sections) with
// trilingual headings/summaries from knowledge/laws-trilingual.json.
// Server-only: statutes-index stays out of the client bundle.
import { NextResponse } from 'next/server';
import { createRateLimit } from '@/lib/rate-limit';
import { searchLaws, type LawLang } from '@/lib/agent-search';

const rateLimit = createRateLimit(30, 60_000);

export async function GET(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (!rateLimit(ip)) {
    return NextResponse.json({ error: 'rate_limited', retryInSec: 60 }, { status: 429 });
  }
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') ?? '').slice(0, 200);
  const act = (url.searchParams.get('act') ?? '').slice(0, 10);
  const langRaw = url.searchParams.get('lang') ?? 'en';
  const lang: LawLang = langRaw === 'ur' || langRaw === 'roman' ? langRaw : 'en';
  const limit = Number.parseInt(url.searchParams.get('limit') ?? '24', 10) || 24;

  const { total, results } = searchLaws(q, { act, lang, limit });
  return NextResponse.json({ ok: true, total, lang, results });
}
