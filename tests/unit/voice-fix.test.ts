// Phase 2 (voice fix) gates — push-to-talk recorder is primary, Web Speech is an
// optional enhancement, transcript lands editable (never auto-send), 60s cap, trilingual notices.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { MAX_AUDIO_BYTES, MAX_RECORD_MS, formatVoiceTime, pickRecorderMime } from '@/lib/voice';

const read = (p: string) => readFileSync(p, 'utf8');

describe('voice helpers', () => {
  it('60s hard cap + 5MB mirror constant', () => {
    expect(MAX_RECORD_MS).toBe(60_000);
    expect(MAX_AUDIO_BYTES).toBe(5_000_000);
  });

  it('formatVoiceTime renders 0:07 / 1:00', () => {
    expect(formatVoiceTime(0)).toBe('0:00');
    expect(formatVoiceTime(7_400)).toBe('0:07');
    expect(formatVoiceTime(60_000)).toBe('1:00');
  });

  it('pickRecorderMime prefers opus/webm and returns undefined when unsupported', () => {
    expect(pickRecorderMime((m) => m === 'audio/webm;codecs=opus')).toBe('audio/webm;codecs=opus');
    expect(pickRecorderMime((m) => m === 'audio/webm')).toBe('audio/webm');
    expect(pickRecorderMime(() => false)).toBeUndefined();
  });
});

describe('VoiceMic component contract', () => {
  const src = read('src/components/voice-mic.tsx');

  it('primary path: getUserMedia → MediaRecorder → POST /api/transcribe', () => {
    expect(src).toContain('navigator.mediaDevices.getUserMedia');
    expect(src).toContain('new MediaRecorder');
    expect(src).toContain("fetch('/api/transcribe'");
    expect(src).toContain("fd.append('lang', langHint)");
    // Web Speech must NOT live in the primary component
    expect(src).not.toMatch(/SpeechRecognition|webkitSpeechRecognition/);
  });

  it('transcript lands via onTranscript only — no auto-send, no agent call', () => {
    expect(src).toContain('onTranscript(text)');
    expect(src).not.toContain('/api/agent');
    expect(src).not.toMatch(/\bsend\s*\(/);
  });

  it('states: idle → listening (timer) → processing (spinner) → idle', () => {
    expect(src).toContain("type VoiceState = 'idle' | 'listening' | 'processing'");
    expect(src).toContain('data-testid="voice-timer"');
    expect(src).toContain('animate-spin');
  });

  it('60s cap enforced client-side', () => {
    expect(src).toContain('MAX_RECORD_MS');
    expect(src).toMatch(/elapsed >= MAX_RECORD_MS\s*\)\s*stop\(\)/);
  });

  it('every failure path shows a human notice (no silent-fail)', () => {
    // offline / unsupported / permission / no device / empty / too large / timeout / http error
    for (const key of [
      'voiceOffline', 'voiceNoRecorder', 'voicePerm', 'voiceNoMic',
      'voiceEmpty', 'voiceTooLarge', 'voiceTimeout', 'voiceFail', 'voiceGeneric'
    ]) {
      expect(src, `missing notice for ${key}`).toContain(key);
    }
  });

  it('413 and AbortSignal.timeout handled explicitly', () => {
    expect(src).toContain('res.status === 413');
    expect(src).toContain('AbortSignal.timeout(30_000)');
    expect(src).toContain("name === 'TimeoutError'");
  });
});

describe('agent page wiring', () => {
  const src = read('src/app/agent/page.tsx');

  it('VoiceMic is the primary composer mic; Web Speech is secondary + feature-detected', () => {
    expect(src).toContain('<VoiceMic');
    expect(src).toContain('data-testid="webspeech-mic"');
    expect(src).toContain('{micOk && ('); // enhancement rendered only when supported
    // primary VoiceMic appears BEFORE the optional Web Speech button
    expect(src.indexOf('<VoiceMic')).toBeLessThan(src.indexOf('data-testid="webspeech-mic"'));
  });

  it('onTranscript appends into the composer (editable), never sends', () => {
    expect(src).toMatch(/onTranscript=\{\(text\) => setInput\(/);
  });

  it('language hint selector offers ur / roman / en / auto', () => {
    expect(src).toContain('data-testid="voice-lang"');
    expect(src).toContain('<option value="auto">');
    expect(src).toContain('<option value="ur">');
    expect(src).toContain('<option value="roman">');
    expect(src).toContain('<option value="en">');
    expect(src).toContain('langHint={voiceLang}');
  });
});

describe('transcribe route language hint', () => {
  const src = read('src/app/api/transcribe/route.ts');

  it('auto hint added; unknown lang falls back to auto', () => {
    expect(src).toContain("auto: 'Undetermined");
    expect(src).toContain('LANG_HINT[lang] ?? LANG_HINT.auto');
    expect(src).toContain('MAX_BYTES = 5_000_000');
    expect(src).toContain('createRateLimit(5, 60_000)');
  });
});

describe('trilingual notices (en / roman / ur)', () => {
  const en = read('src/lib/dict-en.ts');
  const i18n = read('src/lib/i18n.ts');
  const keys = ['voiceStart', 'voiceStop', 'voiceReady', 'voiceOffline', 'voiceNoRecorder',
    'voiceNoMic', 'voicePerm', 'voiceEmpty', 'voiceTooLarge', 'voiceTimeout', 'voiceFail',
    'voiceGeneric', 'voiceLang', 'voiceAuto', 'voiceWebSpeech'];

  it('all 15 voice keys exist in English', () => {
    for (const k of keys) expect(en, `en missing ${k}`).toContain(`${k}:`);
  });

  it('all 15 voice keys exist in Roman Urdu and Urdu (i18n.ts has both locales)', () => {
    // i18n.ts holds `roman` and `ur` dicts — each key must appear exactly twice.
    for (const k of keys) {
      const hits = i18n.split(`${k}:`).length - 1;
      expect(hits, `${k} appears ${hits}x in i18n.ts (want 2)`).toBe(2);
    }
  });

  it('every failure notice offers a typing fallback ("type instead" / "type karein" / "ٹائپ")', () => {
    const failKeys = ['voiceOffline', 'voiceNoRecorder', 'voiceNoMic', 'voicePerm',
      'voiceEmpty', 'voiceTooLarge', 'voiceTimeout', 'voiceFail', 'voiceGeneric'];
    for (const k of failKeys) {
      const line = en.split(`${k}:`)[1]?.split('\n')[0] ?? '';
      expect(line.toLowerCase(), `${k} lacks typing fallback: ${line}`).toMatch(/type instead/);
    }
  });
});
