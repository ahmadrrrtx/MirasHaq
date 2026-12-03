'use client';

// Push-to-talk voice input (Phase 2 primary path):
//   getUserMedia → MediaRecorder (audio/webm;codecs=opus) → POST /api/transcribe
//   → transcript lands EDITABLE in the composer via onTranscript (NEVER auto-send).
// States: idle → listening (pulsing waveform + timer, 60s hard cap) → processing → idle.
// Every failure calls onNotice with a human message that includes a "type instead" path.
// Web Speech is intentionally absent here — kept as an optional enhancement in the page.

import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/components/lang';
import { MAX_AUDIO_BYTES, MAX_RECORD_MS, formatVoiceTime, pickRecorderMime } from '@/lib/voice';

type VoiceState = 'idle' | 'listening' | 'processing';

type Props = {
  langHint: string; // 'auto' | 'ur' | 'roman' | 'en' — posted as form field `lang`
  onTranscript: (text: string) => void; // append-only; composer stays editable
  onNotice: (msg: string) => void; // human error/status line ("" clears)
  disabled?: boolean;
};

export function VoiceMic({ langHint, onTranscript, onNotice, disabled }: Props) {
  const { t } = useLang();
  const [state, setState] = useState<VoiceState>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef(0);

  const supported =
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined';

  function cleanup() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    streamRef.current?.getTracks().forEach((tr) => { try { tr.stop(); } catch { /* already stopped */ } });
    streamRef.current = null;
    recRef.current = null;
  }

  useEffect(() => cleanup, []);

  async function finish(blob: Blob) {
    setState('processing');
    if (!navigator.onLine) { onNotice(t.agent.voiceOffline); setState('idle'); return; }
    if (blob.size === 0) { onNotice(t.agent.voiceEmpty); setState('idle'); return; }
    if (blob.size > MAX_AUDIO_BYTES) { onNotice(t.agent.voiceTooLarge); setState('idle'); return; }

    const fd = new FormData();
    fd.append('file', blob, 'recording.webm');
    fd.append('lang', langHint);
    try {
      const res = await fetch('/api/transcribe', { method: 'POST', body: fd, signal: AbortSignal.timeout(30_000) });
      if (res.status === 413) { onNotice(t.agent.voiceTooLarge); return; }
      if (!res.ok) { onNotice(t.agent.voiceFail); return; }
      const data = (await res.json()) as { text?: string };
      const text = (data.text ?? '').trim();
      if (!text) { onNotice(t.agent.voiceEmpty); return; }
      onTranscript(text); // lands in composer — user edits & sends (never auto-send)
      onNotice(t.agent.voiceReady);
    } catch (e) {
      const name = (e as Error)?.name;
      if (name === 'TimeoutError' || name === 'AbortError') onNotice(t.agent.voiceTimeout);
      else if (!navigator.onLine) onNotice(t.agent.voiceOffline);
      else onNotice(t.agent.voiceFail);
    } finally {
      setState('idle');
      setElapsedMs(0);
    }
  }

  async function start() {
    if (disabled || state !== 'idle') return;
    onNotice('');
    if (!navigator.onLine) { onNotice(t.agent.voiceOffline); return; }
    if (!supported) { onNotice(t.agent.voiceNoRecorder); return; }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      const name = (e as Error)?.name;
      onNotice(
        name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError'
          ? t.agent.voicePerm
          : name === 'NotFoundError'
            ? t.agent.voiceNoMic
            : t.agent.voiceGeneric
      );
      return;
    }
    streamRef.current = stream;
    const mime = pickRecorderMime((m) => MediaRecorder.isTypeSupported(m));
    let rec: MediaRecorder;
    try {
      rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch {
      onNotice(t.agent.voiceNoRecorder);
      cleanup();
      return;
    }
    chunksRef.current = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunksRef.current.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mime || 'audio/webm' });
      chunksRef.current = [];
      cleanup();
      void finish(blob);
    };
    recRef.current = rec;
    try { rec.start(250); } catch { onNotice(t.agent.voiceGeneric); cleanup(); return; }

    setState('listening');
    setElapsedMs(0);
    startedAtRef.current = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= MAX_RECORD_MS) stop(); // 60s hard cap
    }, 250);
  }

  function stop() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    try { recRef.current?.stop(); } catch { /* not started */ }
  }

  const listening = state === 'listening';
  const processing = state === 'processing';

  return (
    <span className="relative inline-flex">
      {listening && (
        <span
          className="tabular absolute bottom-full right-0 mb-1.5 whitespace-nowrap rounded-md bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow"
          data-testid="voice-timer"
        >
          {formatVoiceTime(elapsedMs)}
        </span>
      )}
      <button
        type="button"
        onClick={() => { if (listening) stop(); else if (!processing) void start(); }}
        aria-label={listening ? t.agent.voiceStop : t.agent.voiceStart}
        title={listening ? t.agent.voiceStop : t.agent.voiceStart}
        aria-pressed={listening}
        data-testid="voice-mic"
        disabled={disabled || processing}
        className={`rounded-full p-2.5 transition ${
          listening
            ? 'bg-red-50 text-red-600'
            : processing
              ? 'bg-gray-100 text-gray-500'
              : 'text-gray-500 hover:bg-gray-100 hover:text-[#0f4c46]'
        } ${disabled ? 'opacity-40' : ''}`}
      >
        {processing ? (
          <svg className="h-[18px] w-[18px] animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
            <path d="M4 12a8 8 0 0 1 8-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        ) : (
          <span className="flex h-[18px] items-end gap-[2px]" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`w-[3px] rounded-full bg-current ${listening ? 'animate-[mh-wave_.7s_ease-in-out_infinite]' : ''}`}
                style={{ height: listening ? 14 : i === 1 ? 14 : 8, animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
        )}
      </button>
    </span>
  );
}
