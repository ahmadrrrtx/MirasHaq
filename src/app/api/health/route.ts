// GET /api/health — version, engine version, uptime, db config state (no secrets).
import { NextResponse } from 'next/server';
import { ENGINE_VERSION } from '@/engine/faraid';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const dynamic = 'force-dynamic';

function appVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as { version?: string };
    return pkg.version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}

export async function GET() {
  const dbConfigured = !!(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.GCP_PROJECT_ID
  );
  return NextResponse.json({
    status: 'ok',
    version: appVersion(),
    engine: ENGINE_VERSION,
    uptimeSec: Math.round(process.uptime()),
    db: dbConfigured ? 'configured' : 'unconfigured',
    time: new Date().toISOString()
  });
}
