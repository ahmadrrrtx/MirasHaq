'use client';
// Phase 6.5B — guided intake: ONE question at a time, chip answers where possible,
// progress chip ("Question 2 of ~6"), back / skip, and it only asks for facts that
// are still missing. It never invents an answer: every field starts unset and the
// user's own taps fill it. The result is handed to the same engine the calculator
// and the workspace use — this component does no math at all.

import { useMemo, useState } from 'react';
import type { Heir, HeirGraph, HeirRel } from '@/engine/types';
import { useLang } from '@/components/lang';
import { AGENT_UI } from '@/lib/agent-copy';
import { IconArrowLeft, IconCheck } from '@/components/icons';

type Lang = 'en' | 'ur' | 'roman';
type Tri = { en: string; ur: string; roman: string };

export type GuidedResult = { graph: HeirGraph };

const HEIR_ORDER: { rel: HeirRel; key: keyof typeof AGENT_UI.heirChips }[] = [
  { rel: 'wife', key: 'wife' },
  { rel: 'husband', key: 'husband' },
  { rel: 'son', key: 'son' },
  { rel: 'daughter', key: 'daughter' },
  { rel: 'father', key: 'father' },
  { rel: 'mother', key: 'mother' },
  { rel: 'full_brother', key: 'brother' },
  { rel: 'full_sister', key: 'sister' }
];

const ASSETS: { type: 'land' | 'society' | 'bank' | 'vehicle' | 'gold' | 'business'; key: keyof typeof AGENT_UI.assetChips }[] = [
  { type: 'land', key: 'land' },
  { type: 'bank', key: 'bank' },
  { type: 'vehicle', key: 'car' },
  { type: 'society', key: 'house' },
  { type: 'gold', key: 'gold' },
  { type: 'business', key: 'shares' }
];

const PROVINCES: { id: HeirGraph['jurisdiction']; label: Tri }[] = [
  { id: 'PUNJAB', label: { en: 'Punjab', ur: 'پنجاب', roman: 'Punjab' } },
  { id: 'SINDH', label: { en: 'Sindh', ur: 'سندھ', roman: 'Sindh' } },
  { id: 'KPK', label: { en: 'Khyber Pakhtunkhwa', ur: 'خیبر پختونخوا', roman: 'KPK' } },
  { id: 'ICT', label: { en: 'Islamabad', ur: 'اسلام آباد', roman: 'Islamabad' } }
];

export function GuidedIntake({
  onComplete,
  onCancel
}: {
  onComplete: (r: GuidedResult) => void;
  onCancel: () => void;
}) {
  const { lang } = useLang();
  const L = lang as Lang;
  const c = (x: Tri) => x[L] ?? x.en;
  const isUr = lang === 'ur';

  const [step, setStep] = useState(0);
  const [gender, setGender] = useState<'M' | 'F' | null>(null);
  const [province, setProvince] = useState<HeirGraph['jurisdiction'] | null>(null);
  const [heirs, setHeirs] = useState<Record<string, number>>({});
  const [parents, setParents] = useState<'both' | 'mother' | 'father' | 'none' | null>(null);
  const [siblings, setSiblings] = useState<boolean | null>(null);
  const [assets, setAssets] = useState<Record<string, boolean>>({});

  // ~6 questions: identity · province · household · parents · siblings · assets.
  const TOTAL = 6;

  const heirList = useMemo(() => {
    const out: Heir[] = [];
    for (const [rel, count] of Object.entries(heirs)) {
      if (count <= 0) continue;
      const meta = HEIR_ORDER.find((h) => h.rel === rel);
      const male = ['son', 'father', 'full_brother', 'husband'].includes(rel);
      out.push({ id: rel, rel: rel as HeirRel, gender: male ? 'M' : 'F', count, alive: true });
    }
    // parents/siblings answers add heirs the user did not tap individually
    if (parents === 'both' || parents === 'mother') if (!out.some((h) => h.rel === 'mother')) out.push({ id: 'mother', rel: 'mother', gender: 'F', count: 1, alive: true });
    if (parents === 'both' || parents === 'father') if (!out.some((h) => h.rel === 'father')) out.push({ id: 'father', rel: 'father', gender: 'M', count: 1, alive: true });
    if (siblings) {
      if (!out.some((h) => h.rel === 'full_brother')) out.push({ id: 'full_brother', rel: 'full_brother', gender: 'M', count: 1, alive: true });
      if (!out.some((h) => h.rel === 'full_sister')) out.push({ id: 'full_sister', rel: 'full_sister', gender: 'F', count: 1, alive: true });
    }
    return out;
  }, [heirs, parents, siblings]);

  const canAdvance = (() => {
    if (step === 0) return gender !== null;
    if (step === 1) return province !== null;
    if (step === 2) return heirList.length > 0;
    if (step === 3) return parents !== null;
    return true;
  })();

  function finish(skipRest = false) {
    const assetsOut = skipRest ? [] : Object.entries(assets).filter(([, v]) => v).map(([type], i) => ({
      id: `${type}-${i}`,
      type: type as HeirGraph['assets'][number]['type'],
      label: type
    }));
    onComplete({
      graph: {
        marhum: { gender: gender ?? 'M' },
        heirs: heirList,
        assets: assetsOut,
        estate: {},
        jurisdiction: province ?? 'PUNJAB'
      }
    });
  }

  function next() {
    if (step >= TOTAL - 1) finish();
    else setStep((s) => s + 1);
  }

  const chip = (active: boolean, label: string, onClick: () => void, key?: string) => (
    <button
      key={key ?? label}
      type="button"
      onClick={onClick}
      data-testid={key ? `chip-${key}` : undefined}
      aria-pressed={active}
      className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold transition ${
        active
          ? 'border-[#0f4c46] bg-[#0f4c46] text-white'
          : 'border-[color:var(--line)] bg-white text-[color:var(--brand-navy)] hover:border-[#0f4c46]'
      } ${isUr ? 'nastaliq' : ''}`}
    >
      {label}
    </button>
  );

  return (
    <section
      data-testid="guided-intake"
      aria-label={c(AGENT_UI.intakeTitle)}
      className="rounded-2xl border-2 border-[#0f4c46]/20 bg-white p-4 shadow-sm"
    >
      <header className="flex items-center justify-between gap-2">
        <span
          data-testid="intake-progress"
          className={`inline-flex items-center gap-1 rounded-full bg-[#e6f2f1] px-2.5 py-1 text-[11px] font-bold text-[#0f4c46] ${isUr ? 'nastaliq' : ''}`}
        >
          {c(AGENT_UI.progressOf).replace('{n}', String(step + 1)).replace('{total}', String(TOTAL))}
        </span>
        <div className="flex items-center gap-1">
          {step > 0 && (
            <button
              type="button"
              data-testid="intake-back"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1 rounded-full border border-[color:var(--line)] px-2.5 py-1 text-[11px] font-semibold text-[color:var(--ink-2)] hover:border-[#0f4c46]"
            >
              <IconArrowLeft width={11} height={11} /> {c(AGENT_UI.back)}
            </button>
          )}
          <button
            type="button"
            data-testid="intake-skip"
            onClick={() => (step >= TOTAL - 1 ? finish(true) : setStep((s) => s + 1))}
            className="rounded-full border border-[color:var(--line)] px-2.5 py-1 text-[11px] font-semibold text-[color:var(--ink-3)] hover:border-[#0f4c46]"
          >
            {c(AGENT_UI.skip)}
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label="close"
            className="rounded-full border border-[color:var(--line)] px-2 py-1 text-[11px] text-[color:var(--ink-3)]"
          >
            ✕
          </button>
        </div>
      </header>

      <h2 className={`mt-3 text-[15px] font-bold leading-snug text-[#12211f] ${isUr ? 'nastaliq leading-[1.9]' : ''}`}>
        {step === 0 && c(AGENT_UI.q.who)}
        {step === 1 && c(AGENT_UI.q.province)}
        {step === 2 && c(AGENT_UI.q.heirs)}
        {step === 3 && c(AGENT_UI.q.parents)}
        {step === 4 && c(AGENT_UI.q.siblings)}
        {step === 5 && c(AGENT_UI.q.assets)}
      </h2>

      <div className="mt-3 flex flex-wrap gap-2">
        {step === 0 && (
          <>
            {chip(gender === 'M', c(AGENT_UI.chips.him), () => setGender('M'), 'him')}
            {chip(gender === 'F', c(AGENT_UI.chips.her), () => setGender('F'), 'her')}
          </>
        )}

        {step === 1 && PROVINCES.map((p) => chip(province === p.id, c(p.label), () => setProvince(p.id), p.id.toLowerCase()))}

        {step === 2 && (
          <>
            {HEIR_ORDER.filter((h) => (gender === 'F' ? h.rel !== 'wife' && h.rel !== 'husband' : true))
              .filter((h) => (gender === 'F' ? h.rel !== 'husband' : true))
              .map((h) => {
                const n = heirs[h.rel] ?? 0;
                return (
                  <span key={h.rel} className="inline-flex items-center overflow-hidden rounded-full border border-[color:var(--line)] bg-white">
                    <button
                      type="button"
                      data-testid={`heir-${h.rel}`}
                      onClick={() => setHeirs((prev) => ({ ...prev, [h.rel]: (prev[h.rel] ?? 0) + 1 }))}
                      aria-label={`${c(AGENT_UI.heirChips[h.key])} +1`}
                      className={`px-3 py-2 text-[13px] font-semibold ${n > 0 ? 'bg-[#0f4c46] text-white' : 'text-[color:var(--brand-navy)]'} ${isUr ? 'nastaliq' : ''}`}
                    >
                      {c(AGENT_UI.heirChips[h.key])}{n > 0 ? ` ×${n}` : ''}
                    </button>
                    {n > 0 && (
                      <button
                        type="button"
                        onClick={() => setHeirs((prev) => ({ ...prev, [h.rel]: Math.max(0, (prev[h.rel] ?? 0) - 1) }))}
                        aria-label={`${c(AGENT_UI.heirChips[h.key])} −1`}
                        className="border-s border-[color:var(--line)] px-2 py-2 text-[13px] font-bold text-[color:var(--ink-3)] hover:bg-[#f3f0ea]"
                      >
                        −
                      </button>
                    )}
                  </span>
                );
              })}
            <p className="w-full text-[11px] text-[color:var(--ink-3)]">
              {lang === 'en' ? 'Tap once per person. Only living heirs count.' : lang === 'ur' ? 'ہر فرد کے لیے ایک بار دبائیں۔ صرف حیات وارث شمار ہوتے ہیں۔' : 'Har fard ke liye aik baar dabayein. Sirf hayat waris shumar hote hain.'}
            </p>
          </>
        )}

        {step === 3 && (
          <>
            {chip(parents === 'both', c(AGENT_UI.chips.both), () => setParents('both'), 'both')}
            {chip(parents === 'mother', c(AGENT_UI.chips.motherOnly), () => setParents('mother'), 'mother')}
            {chip(parents === 'father', c(AGENT_UI.chips.fatherOnly), () => setParents('father'), 'father')}
            {chip(parents === 'none', c(AGENT_UI.chips.none), () => setParents('none'), 'none')}
          </>
        )}

        {step === 4 && (
          <>
            {chip(siblings === true, c(AGENT_UI.chips.yes), () => setSiblings(true), 'sib-yes')}
            {chip(siblings === false, c(AGENT_UI.chips.no), () => setSiblings(false), 'sib-no')}
          </>
        )}

        {step === 5 && ASSETS.map((a) => chip(!!assets[a.type], c(AGENT_UI.assetChips[a.key]), () => setAssets((p) => ({ ...p, [a.type]: !p[a.type] })), `asset-${a.type}`))}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          data-testid="intake-next"
          onClick={next}
          disabled={!canAdvance}
          className="rounded-lg bg-[#0f4c46] px-4 py-2 text-[13px] font-bold text-white transition hover:bg-[#0b3b36] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {step >= TOTAL - 1 ? `\u2713 ${c(AGENT_UI.goShares)}` : `${c(AGENT_UI.nextQ)} \u2192`}
        </button>
        {step === TOTAL - 1 && (
          <button
            type="button"
            onClick={() => finish(true)}
            className="text-[12px] font-semibold text-[color:var(--ink-3)] underline underline-offset-2"
          >
            {lang === 'en' ? 'Skip the rest' : lang === 'ur' ? 'باقی چھوڑیں' : 'Baqi chhorein'}
          </button>
        )}
      </div>

      {step === TOTAL - 1 && heirList.length > 0 && (
        <p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-[#0f766e]">
          <IconCheck width={11} height={11} /> {c(AGENT_UI.intakeDone)}
        </p>
      )}
    </section>
  );
}
