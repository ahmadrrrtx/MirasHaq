'use client';
// MirasHaq Home — voice-first entry (Web Speech + whisper proxy), guided flow, demo, saved cases.
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { HeirGraph } from '@/engine/types';

type SavedCase = { id: string; name: string; savedAt: string; graph: HeirGraph };

type SR = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: unknown) => void) | null;
  onend: (() => void) | null;
};

export default function Home() {
  const router = useRouter();
  const [transcript, setTranscript] = useState('');
  const [locale, setLocale] = useState<'ur' | 'roman' | 'en'>('roman');
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [cases, setCases] = useState<SavedCase[]>([]);
  const recRef = useRef<SR | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('mirashaq:cases');
      if (raw) setCases(JSON.parse(raw) as SavedCase[]);
    } catch { /* corrupted */ }
  }, []);

  function startMic() {
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setMsg('Is browser me mic support nahi — audio file upload karein ya type karein.');
      return;
    }
    const rec = new Ctor();
    rec.lang = locale === 'ur' ? 'ur-PK' : 'en-PK';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const t = e.results[0]?.[0]?.transcript ?? '';
      if (t) setTranscript((prev) => (prev ? `${prev} ${t}` : t));
    };
    rec.onerror = () => {
      setListening(false);
      setMsg('Mic se sunai nahi diya — file upload ya typing try karein.');
    };
    rec.onend = () => setListening(false);
    rec.start();
    setListening(true);
    setMsg(null);
    recRef.current = rec;
  }

  function stopMic() {
    recRef.current?.stop();
    setListening(false);
  }

  async function uploadAudio(f: File) {
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', f);
      const r = await fetch('/api/transcribe', { method: 'POST', body: fd });
      const d = (await r.json()) as { text?: string; error?: string };
      const got = d.text ?? '';
      if (got) setTranscript((prev) => (prev ? `${prev} ${got}` : got));
      else setMsg('STT unavailable — Web Speech ya type karein (guided flow bhi chalega).');
    } catch {
      setMsg('Upload fail — Web Speech ya type karein.');
    } finally {
      setBusy(false);
    }
  }

  async function parseAndGo() {
    const text = transcript.trim();
    if (text.length < 3) {
      setMsg('Kam az kam 3 likhein ya bolen.');
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawTranscript: text, locale })
      });
      const data = (await res.json()) as { graph?: HeirGraph | null };
      if (data.graph) {
        sessionStorage.setItem('mirashaq:pending', JSON.stringify(data.graph));
        setMsg('Samjha gaya! Confirm karein →');
      } else {
        setMsg('AI abhi available nahi — guided flow se ap 2 min me bharein.');
      }
    } catch {
      setMsg('Network issue — guided flow se aage barhein.');
    } finally {
      setBusy(false);
      setTimeout(() => router.push('/flow'), 400);
    }
  }

  function loadCase(c: SavedCase) {
    sessionStorage.setItem('mirashaq:pending', JSON.stringify(c.graph));
    router.push('/flow');
  }

  function deleteCase(id: string) {
    const next = cases.filter((c) => c.id !== id);
    setCases(next);
    localStorage.setItem('mirashaq:cases', JSON.stringify(next));
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <div className="flex items-center gap-4">
        <Image src="/icon-192.png" alt="MirasHaq" width={72} height={72} priority />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">MirasHaq</h1>
          <p className="text-lg text-[#0f766e]">میراث حق</p>
          <p className="mt-1 text-sm text-gray-500">
            Pakistan ka faraid + succession guide — hissa, rasta, kaghazat — har daave ke saath source.
          </p>
        </div>
      </div>

      {/* VOICE */}
      <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm no-print">
        <h2 className="font-semibold">Bol kar entry karein <span className="font-normal text-[#0f766e]">بول کر لکھیں</span></h2>
        <p className="mt-1 text-sm text-gray-500">
          Example: &quot;Marhum ke baad ek biwi, do bete aur ek beti hai, walid walida zinda hain, Punjab se.&quot;
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(['ur', 'roman', 'en'] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLocale(l)}
              className={`rounded-full border px-3 py-1 text-xs ${locale === l ? 'border-[#0f766e] bg-teal-50 font-medium text-teal-800' : 'border-gray-200 text-gray-600'}`}
            >
              {l === 'ur' ? 'اردو' : l === 'roman' ? 'Roman Urdu' : 'English'}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={listening ? stopMic : startMic}
            disabled={busy}
            className={`rounded-xl px-4 py-2.5 text-sm font-medium ${listening ? 'bg-red-600 text-white' : 'bg-[#0f766e] text-white hover:opacity-90'} disabled:opacity-50`}
          >
            {listening ? '■ Rokein' : '🎤 Bolen (mic)'}
          </button>
          <label className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium hover:border-teal-400">
            📁 Audio file
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadAudio(f);
              }}
            />
          </label>
        </div>
        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={3}
          placeholder="Yahan type bhi kar sakte hain…"
          className="mt-3 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
        />
        <button
          onClick={parseAndGo}
          disabled={busy}
          className="mt-3 w-full rounded-xl bg-[#0f766e] px-5 py-3 font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {busy ? 'Soch raha hai…' : 'Aage barhein → confirm gate'}
        </button>
        {msg && (
          <p role="status" aria-live="polite" className="mt-2 text-sm text-amber-800">
            {msg}
          </p>
        )}
      </section>

      {/* CTAs */}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/flow"
          className="rounded-xl bg-[var(--mh-accent)] px-6 py-3 font-semibold text-white transition hover:opacity-90"
        >
          Shuru karein → 5 steps, 60 seconds
        </Link>
        <Link
          href="/report"
          className="rounded-xl border border-[var(--mh-border)] px-5 py-3 text-sm font-medium text-[#1a1a1a] transition hover:border-[var(--mh-accent)]"
        >
          Demo dekhein (fictional family)
        </Link>
      </div>

      {/* SAVED CASES */}
      {cases.length > 0 && (
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 no-print">
          <h2 className="font-semibold">Saved cases <span className="font-normal text-[#0f766e]">محفوظ کیسز</span></h2>
          <p className="text-xs text-gray-500">Sirf is device par — kahin upload nahi.</p>
          <ul className="mt-2 divide-y divide-gray-100">
            {cases.map((c) => (
              <li key={c.id} className="flex items-center gap-2 py-2 text-sm">
                <button onClick={() => loadCase(c)} className="flex-1 text-left font-medium text-[#0f766e] hover:underline">
                  {c.name}
                </button>
                <span className="text-xs text-gray-400">{new Date(c.savedAt).toLocaleDateString()}</span>
                <button onClick={() => deleteCase(c.id)} className="text-red-500 hover:text-red-600" aria-label={`delete ${c.name}`}>✕</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <strong>Educational guidance only — not legal advice.</strong> Har claim ke saath source aur date.
        Official confirmation se pehle amal na karein.
      </div>

      <footer className="mt-8 pb-10 text-center text-xs text-gray-400">
        No CNIC, no documents, no uploads stored · engine v0.1.0 · <Link href="/report" className="underline">demo report</Link>
      </footer>
    </main>
  );
}
