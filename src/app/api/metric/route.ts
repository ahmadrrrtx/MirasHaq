// POST /api/metric — anonymous event counter (R2: NO PII, NO case data).
// Body: { event: "agent.done" | ... } — lowercase slug ≤40 chars only.
// Firestore `metrics/{autoId}` create-only; if DB unavailable → 202 stored:false (never breaks app).
import { NextResponse } from 'next/server';
import { createRateLimit } from '@/lib/rate-limit';
import { writeHandle } from '@/lib/server/firebase';
import { addDoc, collection } from 'firebase/firestore';

export const dynamic = 'force-dynamic';
const rateLimit = createRateLimit(30, 60_000);
const EVENT_RE = /^[a-z0-9][a-z0-9_.-]{0,39}$/;

export async function POST(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  if (!rateLimit(ip)) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });

  let body: { event?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  const event = typeof body.event === 'string' ? body.event.trim() : '';
  if (!EVENT_RE.test(event)) {
    return NextResponse.json({ error: 'bad_event', hint: 'lowercase slug, ≤40 chars' }, { status: 422 });
  }

  const handle = writeHandle();
  if (!handle) return NextResponse.json({ ok: true, stored: false, reason: 'db_unconfigured' }, { status: 202 });

  try {
    const stored = await Promise.race([
      addDoc(collection(handle.db, 'metrics'), { event, ts: Date.now() }).then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 4000))
    ]);
    return stored
      ? NextResponse.json({ ok: true, stored: true }, { status: 201 })
      : NextResponse.json({ ok: true, stored: false, reason: 'db_timeout' }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: true, stored: false, reason: 'db_unavailable' }, { status: 202 });
  }
}
