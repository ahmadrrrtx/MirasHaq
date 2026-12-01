// Phase 3 — security-gate automation (SL): secrets scan · key-unreachable-from-client · headers · link hygiene.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { createRateLimit } from '@/lib/rate-limit';

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.next', '.git', '.secrets'].includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const SECRET_PATTERNS: { name: string; re: RegExp }[] = [
  { name: 'groq key', re: /gsk_[A-Za-z0-9]{20,}/ },
  { name: 'openai key', re: /sk-[A-Za-z0-9]{20,}/ },
  { name: 'google api key', re: /AIza[A-Za-z0-9_-]{30,}/ },
  { name: 'github pat', re: /gh[pousr]_[A-Za-z0-9]{20,}/ },
  { name: 'private key block', re: /-----BEGIN (RSA |EC )?PRIVATE KEY-----/ }
];

describe('security-gate §1 — secrets never in tree', () => {
  it('repo sources contain no live credential material', () => {
    const files = walk('.').filter((f) => /\.(ts|tsx|js|mjs|json|md|css|yml|yaml)$/.test(f));
    const hits: string[] = [];
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      for (const p of SECRET_PATTERNS) {
        if (p.re.test(text)) hits.push(`${f} :: ${p.name}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('.env.example-style placeholders only (no key=value with real-looking secrets)', () => {
    const example = readFileSync('.env.example', 'utf8');
    for (const line of example.split('\n')) {
      if (!line.trim() || line.startsWith('#')) continue;
      const value = line.split('=').slice(1).join('=');
      for (const p of SECRET_PATTERNS) {
        expect(p.re.test(value), `${line.split('=')[0]} looks like a live ${p.name}`).toBe(false);
      }
    }
  });
});

describe('security-gate §1 — keys unreachable from client bundle', () => {
  it("no 'use client' file references LLM env keys", () => {
    const clientFiles = walk('src').filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));
    const offenders: string[] = [];
    for (const f of clientFiles) {
      const text = readFileSync(f, 'utf8');
      if (!text.includes("'use client'")) continue;
      if (/process\.env\.(GEMINI|GROQ|CEREBRAS|OPENROUTER)/.test(text)) offenders.push(f);
    }
    expect(offenders).toEqual([]);
  });
});

describe('security-gate §5 — app hygiene', () => {
  it('next.config sets X-Frame-Options DENY', () => {
    const cfg = readFileSync('next.config.mjs', 'utf8');
    expect(cfg).toContain("key: 'X-Frame-Options'");
    expect(cfg).toContain('DENY');
  });

  it('report external links use rel noopener noreferrer + target _blank', () => {
    const page = readFileSync('src/app/report/page.tsx', 'utf8');
    const anchors = page.match(/<a\s[^>]*>/g) ?? [];
    const external = anchors.filter((a) => a.includes('href={s.url}') || a.includes('target='));
    expect(external.length).toBeGreaterThan(0);
    for (const a of external) {
      expect(a).toContain('rel="noopener noreferrer"');
    }
  });

  it('no dangerouslySetInnerHTML anywhere in src', () => {
    const files = walk('src');
    const offenders = files.filter((f) => /\.(ts|tsx)$/.test(f) && readFileSync(f, 'utf8').includes('dangerouslySetInnerHTML'));
    expect(offenders).toEqual([]);
  });
});

describe('security-gate §3 — burst 30 → 429 (chaos: rate limiter)', () => {
  it('parse limiter (10/min) rejects request 11 in the same window', () => {
    const rl = createRateLimit(10, 60_000);
    const t0 = 1_000_000;
    for (let i = 0; i < 10; i++) expect(rl('ip1', t0 + i)).toBe(true);
    expect(rl('ip1', t0 + 10)).toBe(false);
    // other IP unaffected
    expect(rl('ip2', t0 + 10)).toBe(true);
    // window slides → allowed again
    expect(rl('ip1', t0 + 61_000)).toBe(true);
  });

  it('burst of 30 concurrent hits → only max pass', () => {
    const rl = createRateLimit(10, 60_000);
    const results = Array.from({ length: 30 }, (_, i) => rl('burst', 5_000 + i));
    expect(results.filter(Boolean)).toHaveLength(10);
  });
});
