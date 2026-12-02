/**
 * Sprint-4 gates (plan-agent-product §7): trilingual i18n parity, no-emoji
 * designed controls, the two new flows + application kinds, mic error keys.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { DICT, type Lang } from '@/lib/i18n';

const LANGS: Lang[] = ['en', 'ur', 'roman'];

function keysOf(o: unknown, prefix = ''): string[] {
  if (o === null || typeof o !== 'object') return [prefix];
  if (typeof o === 'function') return [prefix];
  return Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
    keysOf(v, prefix ? `${prefix}.${k}` : k)
  );
}

describe('trilingual dictionary parity', () => {
  it('en / ur / roman expose identical key sets', () => {
    const base = keysOf(DICT.en).sort();
    expect(keysOf(DICT.ur).sort()).toEqual(base);
    expect(keysOf(DICT.roman).sort()).toEqual(base);
  });

  it('sprint-4 keys exist in all three languages', () => {
    for (const l of LANGS) {
      expect(DICT[l].agent.artifacts).toBeTruthy();
      expect(DICT[l].agent.artifactEmpty).toBeTruthy();
      expect(DICT[l].agent.latestPill).toBeTruthy();
      expect(DICT[l].agent.micPermission).toBeTruthy();
      expect(DICT[l].agent.micNoSpeech).toBeTruthy();
      expect(DICT[l].agent.micNetwork).toBeTruthy();
      expect(DICT[l].agent.micUnsupported).toBeTruthy();
      expect(DICT[l].chooser.romanTitle).toBeTruthy();
      expect(DICT[l].hisse.goals.length).toBe(5);
      expect(DICT[l].hisse.qOf(1, 6)).toContain('1');
      expect(DICT[l].hisse.disclaim.length).toBeGreaterThan(10);
    }
  });

  it('ur stays Nastaliq (Arabic script) for core chrome', () => {
    expect(DICT.ur.agent.greeting).toMatch(/[؀-ۿ]/);
    expect(DICT.ur.hisse.title).toMatch(/[؀-ۿ]/);
    // roman must NOT be Arabic script
    expect(DICT.roman.hisse.title).not.toMatch(/[؀-ۿ]/);
    // en must NOT be Roman-Urdu-flavored chrome
    expect(DICT.en.chooser.title.toLowerCase()).toContain('language');
  });
});

const EMOJI = /\p{Extended_Pictographic}/u;

describe('no emoji in designed UI copy', () => {
  it('think-mode labels, chooser and hisse goals are emoji-free', () => {
    for (const l of LANGS) {
      const a = DICT[l].agent;
      for (const s of [a.modeQuick, a.modeDeep, a.modeResearch, a.modeQuickTip, a.modeDeepTip, a.modeResearchTip]) {
        expect(s).not.toMatch(EMOJI);
      }
      const c = DICT[l].chooser;
      for (const s of [c.title, c.urduTitle, c.romanTitle, c.englishTitle, c.hint]) expect(s).not.toMatch(EMOJI);
      for (const g of DICT[l].hisse.goals) {
        expect(g.t).not.toMatch(EMOJI);
        expect(g.d).not.toMatch(EMOJI);
      }
    }
  });

  it('icons module ships no emoji (pure SVG paths)', () => {
    const src = readFileSync('src/components/icons.tsx', 'utf8');
    expect(src).not.toMatch(EMOJI);
  });
});

describe('sprint-4 knowledge — flows & applications', () => {
  const flows = JSON.parse(readFileSync('knowledge/agent-flows.json', 'utf8')) as {
    flows: { id: string; steps: { en: string; ur: string; sourceId: string }[]; triggers: { en: string[]; ur: string[]; roman: string[] } }[];
  };
  const sources = new Set(
    (JSON.parse(readFileSync('knowledge/sources.json', 'utf8')) as { sources: { id: string }[] }).sources.map((s) => s.id)
  );
  const apps = JSON.parse(readFileSync('knowledge/applications.json', 'utf8')) as {
    kinds: { id: string; sections: { body: { en: string; ur: string } }[]; sourceIds: string[] }[];
  };

  it('succession certificate + property recovery flows ship with sourced steps', () => {
    for (const id of ['succession_certificate_punjab', 'property_recovery_cohair']) {
      const f = flows.flows.find((x) => x.id === id);
      expect(f, id).toBeTruthy();
      expect(f!.steps.length).toBeGreaterThanOrEqual(6);
      expect(f!.triggers.en.length + f!.triggers.ur.length + f!.triggers.roman.length).toBeGreaterThanOrEqual(6);
      for (const s of f!.steps) {
        expect(sources.has(s.sourceId), `${id} → ${s.sourceId}`).toBe(true);
        expect(s.en.length).toBeGreaterThan(30);
        expect(s.ur.length).toBeGreaterThan(10);
      }
    }
  });

  it('two new application kinds are complete and sourced', () => {
    for (const id of ['nadra_schedule1_authorization', 'partition_demand_notice']) {
      const k = apps.kinds.find((x) => x.id === id);
      expect(k, id).toBeTruthy();
      expect(k!.sections.length).toBeGreaterThanOrEqual(5);
      expect(k!.sourceIds.length).toBeGreaterThan(0);
      for (const sid of k!.sourceIds) expect(sources.has(sid), sid).toBe(true);
      const all = k!.sections.map((s) => s.body.en).join('\n');
      expect(all).toContain('[___]');
      expect(all).not.toMatch(/\b\d{5,}\b/);
      expect(all).not.toMatch(/s\.\s*\d+/);
    }
  });
});
