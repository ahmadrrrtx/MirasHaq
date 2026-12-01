// rights.ts — women/minors guardianship & dowry flag rules (research/04; Phase 2)
export type RightFlag = {
  id: string;
  text: string;
  severity: 'info' | 'caution';
  jurisdiction?: 'PUNJAB' | 'SINDH' | 'KPK' | 'ICT';
  sourceId: string;
};

export function computeFlags(): RightFlag[] {
  // Phase 2: minors' share held by guardian + mother; dowry/walima claims against estate;
  // SC 15 Nov 2026 non-delay principle as user-facing right card.
  return [];
}
