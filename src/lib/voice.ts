// Voice input constants + pure helpers (Phase 2 · push-to-talk recorder path).
// Web Speech is NOT here on purpose — it stays an optional enhancement in the UI.

/** Hard client-side recording cap (acceptance: 60s enforced). */
export const MAX_RECORD_MS = 60_000;
/** Mirror of the server /api/transcribe 5 MB guard. */
export const MAX_AUDIO_BYTES = 5_000_000;

const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

/** Pick the first MediaRecorder mime the browser supports (opus/webm preferred). */
export function pickRecorderMime(isSupported: (m: string) => boolean): string | undefined {
  return MIME_CANDIDATES.find(isSupported);
}

/** 0:07 / 1:00 style timer for the listening state. */
export function formatVoiceTime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
