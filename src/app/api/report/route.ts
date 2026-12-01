// POST /api/report — HeirGraph → engine-first report envelope (engine is the math authority)
import { NextResponse } from 'next/server';
import { heirGraphSchema } from '@/lib/schemas';
import { computeShares } from '@/engine/faraid';

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  const parsed = heirGraphSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'graph_invalid', issues: parsed.error.issues }, { status: 422 });
  }
  try {
    const report = computeShares(parsed.data as never);
    // report already carries engineVersion + disclaimerId from the engine
    return NextResponse.json(report);
  } catch (err) {
    const code = (err as { code?: string }).code ?? 'ENGINE_ERROR';
    const status = code === 'NOT_IMPLEMENTED' ? 501 : 422;
    return NextResponse.json({ error: code, message: (err as Error).message }, { status });
  }
}
