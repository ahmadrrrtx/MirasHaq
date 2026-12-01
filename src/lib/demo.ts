// Demo seed — fictional "Ch. Rafiq" family, Lahore (labelled fictional everywhere).
// MirasHaq demo data only: no real people, no real assets.
import type { HeirGraph } from '@/engine/types';

export const DEMO_LABEL = 'Ch. Rafiq (demo — fictional family, Lahore)';

export const DEMO_GRAPH: HeirGraph = {
  marhum: { gender: 'M' },
  heirs: [
    { id: 'wife', rel: 'wife', gender: 'F', count: 1, alive: true },
    { id: 'son', rel: 'son', gender: 'M', count: 2, alive: true },
    { id: 'daughter', rel: 'daughter', gender: 'F', count: 1, alive: true },
    { id: 'father', rel: 'father', gender: 'M', count: 1, alive: true },
    { id: 'mother', rel: 'mother', gender: 'F', count: 1, alive: true }
  ],
  assets: [
    { id: 'a-bank', type: 'bank', label: 'Bank savings', valuePkr: 2_500_000 },
    { id: 'a-land', type: 'land', label: 'Agricultural land (Punjab)', valuePkr: 8_000_000 },
    { id: 'a-society', type: 'society', label: 'Society plot', valuePkr: 6_000_000 }
  ],
  estate: {},
  jurisdiction: 'PUNJAB'
};
