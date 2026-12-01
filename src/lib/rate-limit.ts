// Shared fixed-window rate limiter (docs/TRD: 10/min/IP on parse+report, 5/min on transcribe).
// Pure module — unit-testable (Phase 3 chaos: burst 30 → 429).

export function createRateLimit(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now: number = Date.now()): boolean => {
    const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (list.length >= max) {
      hits.set(key, list);
      return false;
    }
    list.push(now);
    hits.set(key, list);
    return true;
  };
}
