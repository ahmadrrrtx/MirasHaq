/**
 * Phase-3 workspace gates (plan-agent-workspace): demo engine numbers,
 * slot intake math, real tool records, confirm gate, AppShell (no footer),
 * Sources/S# wiring, and no-emoji custom icons.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { computeShares } from '@/engine/faraid';
import { DEMO_GRAPH, DEMO_FACTS, DEMO_TITLE } from '@/lib/demo-case';
import { computeSlots, SLOT_IDS, EMPTY_FACTS } from '@/lib/case-facts';
import { DICT, type Lang } from '@/lib/i18n';

const EMOJI = /\p{Extended_Pictographic}/u;
const LANGS: Lang[] = ['en', 'ur', 'roman'];

describe('demo case — engine numbers match exactly (R4)', () => {
  const out = computeShares(DEMO_GRAPH);

  it('brief facts: Late Muhammad Aslam, Lahore, d. 14-08-2026, PUNJAB', () => {
    expect(DEMO_FACTS.deceased.name).toBe('Late Muhammad Aslam');
    expect(DEMO_FACTS.deceased.death_date).toBe('14-08-2026');
    expect(DEMO_FACTS.deceased.province).toBe('PUNJAB');
    expect(DEMO_GRAPH.jurisdiction).toBe('PUNJAB');
    expect(DEMO_TITLE.en).toContain('Muhammad Aslam');
  });

  it('heirs: widow + 2 sons + 1 daughter + refusing brother', () => {
    expect(DEMO_GRAPH.heirs.map((h) => `${h.rel} x${h.count}`)).toEqual([
      'wife x1', 'son x2', 'daughter x1', 'full_brother x1'
    ]);
    expect(DEMO_FACTS.dispute).toContain('partition');
  });

  it('assets: 5 Marla Lahore land + bank Rs 850,000', () => {
    const land = DEMO_GRAPH.assets.find((a) => a.type === 'land');
    const bank = DEMO_GRAPH.assets.find((a) => a.type === 'bank');
    expect(land?.note).toContain('Lahore');
    expect(bank?.valuePkr).toBe(850_000);
  });

  it('shares: wife 1/8 · son(×2) 7/10 · daughter 7/40 · brother blocked (hajb) · Σ = 1', () => {
    const byId = Object.fromEntries(out.shares.map((s) => [s.heirId, s]));
    expect(byId.wife.fraction).toEqual({ n: 1, d: 8 });
    expect(byId.son.fraction).toEqual({ n: 7, d: 10 });
    expect(byId.son.asaba).toBe(true);
    expect(byId.daughter.fraction).toEqual({ n: 7, d: 40 });
    expect(byId.brother.blocked).toBe(true);
    expect(byId.brother.blockReason).toBe('other');
    expect(byId.brother.notes).toContain('Excluded by hijab');
    expect(byId.brother.fraction).toBeNull();

    const sum = out.shares
      .filter((s) => !s.blocked && s.fraction)
      .reduce((a, s) => a + (s.fraction ? s.fraction.n / s.fraction.d : 0), 0);
    expect(sum).toBeCloseTo(1, 12);
    expect(out.engineVersion).toBe('0.1.0+islamic-utils-0.3.0');
  });
});

describe('slot intake — 9 fixed slots, demo is 5/9 known', () => {
  it('SLOT_IDS matches the brief schema', () => {
    expect([...SLOT_IDS]).toEqual([
      'death_date', 'province', 'sect',
      'heirs', 'asset_types', 'asset_values', 'asset_locations',
      'dispute', 'documents_held'
    ]);
    expect(SLOT_IDS).toHaveLength(9);
  });

  it('demo reports 5/9 known — missing sect, asset values, asset locations, documents', () => {
    const r = computeSlots(DEMO_FACTS);
    expect(r.total).toBe(9);
    expect(r.known).toBe(5);
    expect(r.missing).toEqual(['sect', 'asset_values', 'asset_locations', 'documents_held']);
  });

  it('graph-derived facts count the same as brief facts', () => {
    // the page builds CaseFacts from the graph — same slot answer
    const fromGraph = {
      ...DEMO_FACTS,
      heirs: DEMO_GRAPH.heirs.map((h) => ({ rel: h.rel, count: h.count, alive: h.alive })),
      assets: DEMO_GRAPH.assets.map((a) => ({ type: a.type, value: a.valuePkr, location: a.note }))
    };
    expect(computeSlots(fromGraph)).toEqual(computeSlots(DEMO_FACTS));
  });

  it('empty case = 0/9 known', () => {
    const r = computeSlots(EMPTY_FACTS);
    expect(r.known).toBe(0);
    expect(r.missing).toHaveLength(9);
  });
});

describe('server emits real tool records (R4)', () => {
  const src = readFileSync('src/app/api/agent/route.ts', 'utf8');

  it('law_check derives from searchStatutes hits with [S#] ref', () => {
    expect(src).toContain("name: 'law_check'");
    expect(src).toContain('searchStatutes(convo, cfg.k)');
    expect(src).toMatch(/law_check'[\s\S]{0,400}SOURCES\.findIndex/);
  });

  it('draft_renderer carries the real detectApplication kindId', () => {
    expect(src).toContain("name: 'draft_renderer'");
    expect(src).toContain('appKind.id');
  });

  it('parse_graph reports the validated heir count', () => {
    expect(src).toContain("name: 'parse_graph'");
    expect(src).toContain('heirs.length} heirs · zod ok');
  });

  it('slot intake reaches the prompt as [CASE SLOTS]', () => {
    expect(src).toContain('[CASE SLOTS]');
    expect(src).toContain('Ask ONLY about the missing facts');
    expect(src).toContain('slots?: unknown');
  });

  it('tools ride both SSE done and non-stream JSON', () => {
    expect(src.match(/tools:/g)!.length).toBeGreaterThanOrEqual(8);
    expect(src).toContain('tools?: ToolCall[]');
  });
});

describe('client wiring — gate, demo, tracker, citations', () => {
  const page = readFileSync('src/app/agent/page.tsx', 'utf8');

  it('AppShell replaces marketing Shell (no nav/footer on /agent)', () => {
    expect(page).toContain("from '@/components/app-shell'");
    expect(page).not.toContain("from '@/components/shell'");
    expect(page).toContain('<AgentShell');
    const shell = readFileSync('src/components/app-shell.tsx', 'utf8');
    expect(shell).not.toContain('<footer');
    expect(shell).not.toContain('t.shell.quickLinks');
  });

  it('confirm gate blocks draft sends until ticked', () => {
    expect(page).toContain('detectApplication(text)');
    expect(page).toContain('setWsTab(\'drafts\')');
    expect(page).toContain('t.ws.gateBlock');
    const ws = readFileSync('src/components/workspace.tsx', 'utf8');
    expect(ws).toContain('data-testid="confirm-tick"');
    expect(ws).toContain('data-testid="confirm-cta"');
    expect(ws).toContain('confirmLabel');
    expect(ws).toContain('disabled={!canDraft || busy}');
  });

  it('demo button loads bundled case + real engine tool card', () => {
    expect(page).toContain('data-testid="demo-btn-welcome"');
    expect(page).toContain('loadDemo');
    expect(page).toContain("name: 'faraid_engine.compute'");
    expect(page).toContain('DEMO_GRAPH');
    expect(page).toContain('computeShares(DEMO_GRAPH)');
    const ws = readFileSync('src/components/workspace.tsx', 'utf8');
    expect(ws).toContain('data-testid="demo-btn"');
    expect(ws).toContain('DEMO_TITLE');
  });

  it('tool cards + UNVERIFIED badge render in chat', () => {
    expect(page).toContain('data-testid="tool-cards"');
    expect(page).toContain('data-testid="unverified-badge"');
    expect(page).toContain('t.ws.unverified');
    const tc = readFileSync('src/components/tool-card.tsx', 'utf8');
    expect(tc).toContain('data-testid="tool-card"');
  });

  it('citation chips open the Sources tab with S# numbering', () => {
    expect(page).toContain('cite-');
    expect(page).toContain('openSource');
    expect(page).toContain('font-mono font-bold">[S{');
    const ws = readFileSync('src/components/workspace.tsx', 'utf8');
    expect(ws).toContain('data-testid="sources-list"');
    expect(ws).toContain('data-source-id');
    expect(ws).toContain('ws.fetched');
  });

  it('step tracker lights only on real completion', () => {
    expect(page).toContain('<StepTracker');
    expect(page).toContain('verify: verifySeen');
    expect(page).toContain('confirm: confirmed');
    const st = readFileSync('src/components/step-tracker.tsx', 'utf8');
    expect(st).toContain('data-testid="step-tracker"');
    expect(st).not.toMatch(EMOJI);
  });

  it('slot counts travel with every request', () => {
    expect(page).toContain('slots: { known: slots.known, missing: slots.missing }');
    expect(page).toContain('computeSlots(facts)');
  });

  it('voice hooks from Phase-2 survive the surgery', () => {
    expect(page).toContain('<VoiceMic');
    expect(page).toContain('data-testid="webspeech-mic"');
    expect(page).toContain('{micOk && (');
    expect(page).toMatch(/onTranscript=\{\(text\) => setInput\(/);
    expect(page).toContain('data-testid="voice-lang"');
  });
});

describe('Phase-3 components ship custom SVG only (no emoji)', () => {
  const files = [
    'src/components/app-shell.tsx',
    'src/components/workspace.tsx',
    'src/components/tool-card.tsx',
    'src/components/step-tracker.tsx',
    'src/components/icons.tsx',
    'src/lib/case-facts.ts',
    'src/lib/demo-case.ts'
  ];
  for (const f of files) {
    it(`${f} is emoji-free`, () => {
      expect(readFileSync(f, 'utf8')).not.toMatch(EMOJI);
    });
  }

  it('ws dictionary copy is emoji-free in all three languages', () => {
    for (const l of LANGS) {
      const ws = DICT[l].ws as Record<string, unknown>;
      const walk = (o: unknown): string[] =>
        Object.values(o as Record<string, unknown>).flatMap((v) =>
          typeof v === 'string' ? [v] : v && typeof v === 'object' ? walk(v) : []
        );
      for (const s of walk(ws)) expect(s).not.toMatch(EMOJI);
    }
  });
});

describe('ws dictionary — parity + brief strings', () => {
  it('all three languages carry the workspace keys', () => {
    for (const l of LANGS) {
      const ws = DICT[l].ws;
      expect(ws.badge).toBeTruthy();
      expect(ws.demoBtn).toBeTruthy();
      expect(ws.confirmLabel).toBeTruthy();
      expect(ws.gateBlock).toBeTruthy();
      expect(DICT.en.ws.unverified).toBe('UNVERIFIED — no source');
      expect(ws.unverified.startsWith('UNVERIFIED')).toBe(true);
      expect(Object.keys(ws.steps)).toEqual([
        'intake', 'family', 'shares', 'law', 'confirm', 'draft', 'verify',
        'outline', 'retrieve', 'cite', 'review'
      ]);
      expect(ws.tab_sources).toBeTruthy();
      expect(ws.fetched).toContain('{d}');
      expect(ws.slots).toContain('{n}');
    }
  });

  it('ur ws copy is Arabic script, roman is not', () => {
    expect(DICT.ur.ws.confirmCta).toMatch(/[؀-ۿ]/);
    expect(DICT.roman.ws.confirmCta).not.toMatch(/[؀-ۿ]/);
  });
});

describe('bundled sources for the Sources tab', () => {
  const sources = JSON.parse(readFileSync('knowledge/sources.json', 'utf8')) as {
    sources: { id: string; fetchedAt: string; title: string }[];
  };

  // Phase 6: the registry grew (official Acts, provincial ombudsperson sources, the
  // corrected SC case source). The invariant that matters is not the old count of 32 —
  // it is that the Phase-3 core sources are still present and every row is date-stamped.
  it('grows past the Phase-3 set, every row with fetchedAt (card shows a fetch date)', () => {
    expect(sources.sources.length).toBeGreaterThanOrEqual(32);
    for (const s of sources.sources) expect(s.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('keeps the Phase-3 first fifteen sources in their original S# order', () => {
    const first15 = ['src-dawn-sc-2026', 'src-nadra-chatbot', 'src-act2020-nadra', 'src-plra-punjab', 'src-pakera-intiqal',
      'src-punjab-women-property-2021', 'src-legum-punjab-act', 'src-pakera-punjab-ombud', 'src-pakera-kp-ombud', 'src-lhc-pld711',
      'src-qanoon-succession', 'src-lawyer-common-problems', 'src-reddit-overseas', 'src-reddit-frc', 'src-dataset-paklaw'];
    expect(sources.sources.slice(0, 15).map((s) => s.id)).toEqual(first15);
    expect(sources.sources.findIndex((s) => s.id === 'src-dataset-paklaw') + 1).toBe(15);
  });
});

describe('asset routing rows for the Route tab', () => {
  const routing = JSON.parse(readFileSync('knowledge/asset-routing.json', 'utf8')) as {
    _meta: { verifiedAt: string };
    rows: { asset: string; route: string; sourceId: string }[];
  };

  it('rows exist with a verifiedAt date (amber note in UI)', () => {
    expect(routing.rows.length).toBeGreaterThanOrEqual(5);
    expect(routing._meta.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const r of routing.rows) expect(r.sourceId).toBeTruthy();
  });
});
