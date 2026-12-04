// Phase 6.5C — golden cases for the agentic answer layer (F2/F4/F5/F7/F8).
// These lock the behaviour that was broken in production (W2/W4/W5/W7):
//  · the reply is an ANSWER, not an echo of the facts
//  · both parents are detected, order of deaths is asked first
//  · the uncle is the respondent as stated and is treated as asaba/uncle heir class
//  · the free Punjab ombudsperson route is offered with [S#]-resolvable sources
//  · exactly ONE next step, and Roman Urdu in → Roman Urdu out
import { describe, it, expect } from 'vitest';
import { analyse, composeAnswer, detectRegister, flowForIntent } from '@/lib/agent-answer';

/** The exact production narrative that was reported broken (T1). */
const T1 =
  "i'm from punjab faislabad i have my father had property of like 5 kanal but my uncle took it all " +
  'when my parents died now idh anything i jus have prove that i\'m daughter of my parents and i have ' +
  'proof that property was my parents what i do to claim it back';

const T1_ROMAN =
  'mera walid sahib ka inteqal ho gaya, hamare gaon mein 5 kanal zameen thi, chacha ne qabza kar liya hai, ' +
  'main unki beti hoon, ab kya karoon';

describe('T1 — fresh session, mixed register, both parents dead (F2/F4/F5/F7)', () => {
  const a = analyse(T1, []);
  const r = composeAnswer({ text: T1, analysis: a });

  it('reads the district as typed (Faisalabad, not a demo district)', () => {
    expect(a.place).toBe('faisalabad');
    expect(a.province).toBe('PUNJAB');
    expect(r.reply).not.toMatch(/Lahore/i);
    expect(r.reply).toMatch(/Faisalabad/i);
  });

  it('stores the respondent as stated — the uncle, not the deceased father', () => {
    expect(a.respondentRel).toBe('uncle');
    expect(a.respondent).toBe('uncle');
    expect(a.intent).toBe('held_by_relative');
  });

  it('detects that BOTH parents died (W4)', () => {
    expect(a.deaths).toBe('both_parents');
    expect(r.reply.toLowerCase()).toContain('both parents deceased');
  });

  it('asks the order of deaths first — one question only (F4/F8)', () => {
    expect(a.missingQuestion?.text).toMatch(/which parent died first/i);
    expect(a.missingQuestion?.chips?.length).toBeGreaterThanOrEqual(2);
  });

  it('gives real guidance, not a facts echo: protection line + free ombudsperson route + qabza warning', () => {
    expect(r.reply.length).toBeGreaterThan(600);
    expect(r.reply.toLowerCase()).toContain('beti ka hissa mehfooz');
    expect(r.reply).toContain('Punjab Enforcement of Women’s Property Rights Act, 2021');
    // office-status caveat is mandatory — it has been vacant since May 2025
    expect(r.reply.toLowerCase()).toContain('vacant since may 2025');
    // possession warning is labelled as a legal-help question, not self-help
    expect(r.reply).toMatch(/do not try to re-take it yourself/i);
    expect(r.reply).toMatch(/seek legal help/i);
  });

  it('cites real sources and ends with exactly ONE next step', () => {
    const ids = r.sources.map((s) => s.sourceId);
    expect(ids).toContain('src-punjab-women-property-2021');
    expect(ids).toContain('src-ombudsmanpunjab-how');
    expect(new Set(ids).size).toBe(ids.length); // no duplicate citation chips
    expect(['process', 'shares', 'papers', 'answer']).toContain(r.nextStep.id);
    expect(r.nextStep.label.en.length).toBeGreaterThan(3);
    // the reply itself must not contain two competing "next" buttons
    expect((r.reply.match(/^Next:/gm) ?? []).length).toBe(0);
  });

  it('never claims the daughter alone owns 100% (W5)', () => {
    expect(r.reply).not.toMatch(/daughter[^.]*\b100\s?%/i);
    expect(r.reply).not.toMatch(/\b100\s?%\b/);
  });
});

describe('T1 (Roman Urdu) — language mirroring (F7)', () => {
  const a = analyse(T1_ROMAN, []);
  const r = composeAnswer({ text: T1_ROMAN, analysis: a });

  it('detects Roman Urdu input', () => {
    expect(detectRegister(T1_ROMAN)).toBe('roman');
    expect(a.register).toBe('roman');
  });

  it('answers in Roman Urdu — no English sentence leaks into the body', () => {
    expect(r.reply).toMatch(/Samajh gaya/);
    expect(r.reply).toMatch(/beti ka hissa/i);
    expect(r.reply).not.toMatch(/A relative is holding the whole estate and will not divide it\./);
    // the deterministic flow steps still carry their source ids for [S#] chips
    expect(r.reply).toMatch(/\[src-[a-z0-9-]+\]/);
  });

  it('keeps exactly one next step, mirrored', () => {
    expect(r.nextStep.label.roman).toBeTruthy();
  });
});

describe('F5 — provisional labelling when a whole heir class is unknown', () => {
  const a = analyse(T1, []);
  const r = composeAnswer({
    text: T1,
    analysis: a,
    graphSummary: {
      heirCount: 1,
      sum: 1,
      lines: ['daughter'],
      provisional: true,
      provisionalReasons: ['spouse (widow/widower) not stated', 'brothers/sisters (asaba) not stated']
    }
  });

  it('labels the numbers PROVISIONAL and lists what was assumed absent', () => {
    expect(r.reply).toContain('PROVISIONAL');
    expect(r.reply).toContain('spouse (widow/widower) not stated');
    expect(r.reply.toLowerCase()).toContain('not a final distribution');
  });

  it('sends the user to the shares pane once numbers exist', () => {
    expect(r.nextStep.id).toBe('shares');
  });
});

describe('flow routing — the free Punjab ombudsperson route is reachable', () => {
  it('held_by_relative maps to a real flow pack', () => {
    const f = flowForIntent('held_by_relative');
    expect(f?.id).toBe('property_recovery_cohair');
    expect(f?.steps.length).toBeGreaterThan(2);
  });

  it('every step source id is a real source id in knowledge/sources.json', async () => {
    const { readFileSync } = await import('node:fs');
    const ids = new Set(
      (JSON.parse(readFileSync('knowledge/sources.json', 'utf8')) as { sources: { id: string }[] }).sources.map((s) => s.id)
    );
    const f = flowForIntent('held_by_relative');
    expect(f).toBeTruthy();
    const a = analyse(T1, []);
    const r = composeAnswer({ text: T1, analysis: a });
    for (const s of r.sources) expect(ids.has(s.sourceId)).toBe(true);
    for (const st of f!.steps) expect(ids.has(st.sourceId)).toBe(true);
  });
});

describe('regressions — nothing is invented for a plain question', () => {
  it('an unrelated question gets no district, no respondent and no fake graph', () => {
    const a = analyse('what documents do i need for a succession certificate', []);
    expect(a.place).toBeNull();
    expect(a.respondent).toBeNull();
    expect(a.deaths).toBe('unknown');
  });

  it('one parent dead is not reported as both (W4 in reverse)', () => {
    const a = analyse('mera walid ka inteqal ho gaya, zameen 5 kanal hai', []);
    expect(a.deaths).toBe('one_parent');
  });
});
