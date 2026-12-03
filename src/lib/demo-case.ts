// Phase-3 demo case — loads instantly, works fully offline (R5).
// Brief: Late Muhammad Aslam, Lahore, d. 14-08-2026, widow + 2 sons + 1 daughter,
// land (5 marla Lahore) + bank Rs 850,000, brother refusing partition.
// Engine-verified numbers (tests/unit/phase3-workspace.test.ts):
//   wife 1/8 · son(×2) 7/10 · daughter 7/40 · full_brother BLOCKED (hajb) · Σ = 1
import type { HeirGraph } from '@/engine/types';
import type { CaseFacts } from '@/lib/case-facts';

export const DEMO_TITLE = { en: 'Late Muhammad Aslam — demo', ur: 'مرحوم محمد اسلم — ڈیمو', roman: 'Marhum Muhammad Aslam — demo' };

export const DEMO_GRAPH: HeirGraph = {
  marhum: { gender: 'M' },
  heirs: [
    { id: 'wife', rel: 'wife', gender: 'F', count: 1, alive: true },
    { id: 'son', rel: 'son', gender: 'M', count: 2, alive: true },
    { id: 'daughter', rel: 'daughter', gender: 'F', count: 1, alive: true },
    { id: 'brother', rel: 'full_brother', gender: 'M', count: 1, alive: true }
  ],
  assets: [
    { id: 'land', type: 'land', label: '5 Marla plot, Lahore', note: 'Lahore' },
    { id: 'bank', type: 'bank', label: 'Bank account — Rs 850,000', valuePkr: 850000 }
  ],
  estate: {},
  jurisdiction: 'PUNJAB'
};

export const DEMO_FACTS: CaseFacts = {
  deceased: { name: 'Late Muhammad Aslam', death_date: '14-08-2026', province: 'PUNJAB' },
  heirs: [
    { rel: 'wife', count: 1, alive: true },
    { rel: 'son', count: 2, alive: true },
    { rel: 'daughter', count: 1, alive: true },
    { rel: 'full_brother', count: 1, alive: true }
  ],
  assets: [
    { type: 'land', location: 'Lahore' },
    { type: 'bank', value: 850000 }
  ],
  dispute: 'Brother refusing partition',
  documents_held: []
};
