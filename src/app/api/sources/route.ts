// GET /api/sources — bundled, cached source register (no DB, no live scraping)
import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import path from 'path';

export const dynamic = 'force-static';

export async function GET() {
  const file = path.join(process.cwd(), 'knowledge', 'sources.json');
  const data = JSON.parse(readFileSync(file, 'utf8'));
  return NextResponse.json(data);
}
