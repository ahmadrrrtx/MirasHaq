// Server/client-safe lookup over knowledge/sources.json.
// Guides use it to stamp every claim with source + fetch date without shipping the
// whole registry to the client (the file is small, but the index stays one place).
import sourcesData from '@k/sources.json';

export type SourceKind = 'legal' | 'commentary' | 'observed' | 'dataset' | 'engineering';

export type SourceRecord = {
  id: string;
  publisher: string;
  title: string;
  url: string;
  fetchedAt: string;
  relevance?: string;
  kind?: SourceKind;
  note?: string;
};

export const ALL: SourceRecord[] = (sourcesData as { sources: SourceRecord[] }).sources;

const INDEX = new Map(ALL.map((s) => [s.id, s]));

export function sourceById(id: string): SourceRecord | undefined {
  return INDEX.get(id);
}

export function hasSource(id: string): boolean {
  return INDEX.has(id);
}

export const KIND_ORDER: SourceKind[] = ['legal', 'commentary', 'dataset', 'observed', 'engineering'];

export function byKind(kind: SourceKind): SourceRecord[] {
  return ALL.filter((s) => (s.kind ?? 'commentary') === kind);
}

/** A source older than this many days at render time is displayed with an amber badge. */
export const STALE_DAYS = 90;

export function isStale(fetchedAt: string, now = new Date('2026-12-01')): boolean {
  const d = new Date(fetchedAt);
  if (Number.isNaN(d.getTime())) return true;
  return (now.getTime() - d.getTime()) / 86_400_000 > STALE_DAYS;
}
