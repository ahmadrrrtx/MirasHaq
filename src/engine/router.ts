// router.ts — asset → procedure routing (verified matrix; per-district detail = amber, Phase 2)
import type { Asset, HeirGraph } from './types';

export type Route = {
  assetId: string;
  procedure: string;
  authority: string;
  confidence: 'high' | 'medium' | 'low';
  sourceId: string;
  caveat?: string;
};

export function routeAssets(graph: HeirGraph): Route[] {
  // Phase 2: join graph.assets with knowledge/asset-routing.json (bundle at build time)
  return graph.assets.map((a: Asset) => ({
    assetId: a.id,
    procedure: 'TODO: Phase 2 — load knowledge/asset-routing.json',
    authority: 'TODO',
    confidence: 'low' as const,
    sourceId: 'src-nadra-chatbot',
    caveat: 'Scaffold placeholder — not a claim'
  }));
}
