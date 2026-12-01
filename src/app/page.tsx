'use client';
// Portal home (plan-portal-v2 M0): hero · 4 service cards · voice entry · trust row · notices.
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { HeirGraph } from '@/engine/types';
import { Shell, NoticeBar } from '@/components/shell';
import { SourceChip, ALL_SOURCES } from '@/components/source-chip';

type SavedCase = { id: string; name: string; savedAt: string; graph: HeirGraph };
type SR = {
  lang: string; interimResults: boolean; continuous: boolean;
  start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: unknown) => void) | null;
  onend: (() => void) | null;
};

const SERVICES = [
  { n: '01', title: 'Hisse — hissa nikalein', ur: 'ہسّہ', desc: 'Deterministic faraid engine: exact fractions with rule names. Wife, children, parents — aul, radd, hijab all tested.', cta: 'Calculator kholein', href: '/flow' },
  { n: '02', title: 'Raasta — har asset ka rasta', ur: 'راستہ', desc: 'Bank → succession certificate · land → intiqal · society → transfer · overseas → embassy PoA. Every route sourced.', cta: 'Guides dekhein', href: '/guides' },
  { n: '03', title: 'Papers — kaghazat ki list', ur: 'کاغذات', desc: 'Step-by-step checklists with fees, helplines and authorities — date-stamped, re-verifiable.', cta: 'Fee schedule', href: '/guides/fees' },
  { n: '04', title: 'Haqooq — aapke huqooq', ur: 'حقوق', desc: 'Ombudsperson routes, women’s property acts, SC timing orders — know what the law already gives you.', cta: 'Rights dekhein', href: '/rights' }
];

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
    if (!Ctor) { setMsg('Is browser me mic support nahi — audio file upload karein ya type karein.'); return; }
    const rec = new Ctor();
    rec.lang = locale === 'ur' ? 'ur-PK' : 'en-PK';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const t = e.results[0]?.[0]?.transcript ?? '';
      if (t) setTranscript((prev) => (prev ? `${prev} ${t}` : t));
    };
    rec.onerror = () => { setListening(false); setMsg('Mic se sunai nahi diya — file upload ya typing try karein.'); };
    rec.onend = () => setListening(false);
    rec.start();
    setListening(true);
    setMsg(null);
    recRef.current = rec;
  }
  const stopMic = () => { recRef.current?.stop(); setListening(false); };

  async function uploadAudio(f: File) {
    setBusy(true); setMsg(null);
    try {
      const fd = new FormData(); fd.append('file', f);
      const r = await fetch('/api/transcribe', { method: 'POST', body: fd });
      const d = (await r.json()) as { text?: string; error?: string };
      const got = d.text ?? '';
      if (got) setTranscript((prev) => (prev ? `${prev} ${got}` : got));
      else setMsg('STT unavailable — Web Speech ya type karein (guided flow bhi chalega).');
    } catch { setMsg('Upload fail — Web Speech ya type karein.'); }
    finally { setBusy(false); }
  }

  async function parseAndGo() {
    const text = transcript.trim();
    if (text.length < 3) { setMsg('Kam az kam 3 likhein ya bolen.'); return; }
    setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/parse', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawTranscript: text, locale })
      });
      const data = (await res.json()) as { graph?: HeirGraph | null };
      if (data.graph) { sessionStorage.setItem('mirashaq:pending', JSON.stringify(data.graph)); setMsg('Samjha gaya! Confirm karein →'); }
      else setMsg('AI abhi available nahi — guided flow se ap 2 min me bharein.');
    } catch { setMsg('Network issue — guided flow se aage barhein.'); }
    finally { setBusy(false); setTimeout(() => router.push('/flow'), 400); }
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
    <Shell crumbs={[{ label: 'Home' }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        {/* Hero */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start gap-5">
            <Image src="/icon-192.png" alt="" width={88} height={88} priority className="h-20 w-20" />
            <div className="min-w-0 flex-1">
              <h1 className="text-3xl font-semibold tracking-tight text-[#1a1a1a] sm:text-4xl">
                Hissa bhi, rasta bhi — <span className="text-[#0f766e]">sab source ke saath</span>
              </h1>
              <p className="mt-2 max-w-2xl text-gray-600">
                Marhum ke baad warison ka hissa (faraid) — phir har asset ka asli rasta: bank, zameen, society, gari,
                bahar walay waris. Har daave ke saath source aur tareekh. <strong>Educational guidance only — not legal advice.</strong>
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/flow" className="rounded-xl bg-[#0f4c46] px-6 py-3 font-semibold text-white transition hover:bg-[#0b3b36]">
                  Shuru karein → 5 steps, 60 seconds
                </Link>
                <Link href="/report" className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-medium text-[#1a1a1a] transition hover:border-[#0f766e]">
                  Demo dekhein (fictional family)
                </Link>
              </div>
            </div>
          </div>
          {/* trust row */}
          <ul className="mt-6 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
            {['src-dawn-sc-2026', 'src-plra-punjab', 'src-act2020-nadra', 'src-punjab-women-property-2021'].map((id) => (
              <li key={id}><SourceChip sourceId={id} /></li>
            ))}
            <li className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs text-teal-800">+ {ALL_SOURCES.length - 4} more sources indexed</li>
          </ul>
        </section>

        {/* 4 service cards */}
        <section aria-label="Services" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <Link key={s.n} href={s.href} className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-[#0f766e] hover:shadow">
              <span className="inline-block rounded-md bg-[#0f4c46] px-2 py-0.5 text-xs font-bold text-white tabular">{s.n}</span>
              <h2 className="mt-3 font-semibold text-[#1a1a1a] group-hover:text-[#0f766e]">{s.title}</h2>
              <p className="text-sm font-medium text-[#0f766e]">{s.ur}</p>
              <p className="mt-2 text-sm text-gray-600">{s.desc}</p>
              <span className="mt-3 inline-block text-sm font-medium text-[#0f4c46] underline-offset-2 group-hover:underline">{s.cta} →</span>
            </Link>
          ))}
        </section>

        {/* Voice entry */}
        <section aria-label="Voice entry" className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Bol kar entry karein <span className="font-normal text-[#0f766e]">بول کر لکھیں</span></h2>
            <span className="text-xs text-gray-500">ur-PK / Roman / EN · confirm gate se pehle kuch nahi nikalta</span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Example: &quot;Marhum ke baad ek biwi, do bete aur ek beti hai, walid walida zinda hain, Punjab se.&quot;
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(['ur', 'roman', 'en'] as const).map((l) => (
              <button key={l} onClick={() => setLocale(l)}
                className={`rounded-full border px-3 py-1 text-xs ${locale === l ? 'border-[#0f766e] bg-teal-50 font-medium text-teal-800' : 'border-gray-200 text-gray-600'}`}>
                {l === 'ur' ? 'اردو' : l === 'roman' ? 'Roman Urdu' : 'English'}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={listening ? stopMic : startMic} disabled={busy}
              className={`rounded-xl px-4 py-2.5 text-sm font-medium ${listening ? 'bg-red-600 text-white' : 'bg-[#0f4c46] text-white hover:bg-[#0b3b36]'} disabled:opacity-50`}>
              {listening ? '■ Rokein' : '🎤 Bolen (mic)'}
            </button>
            <label className="cursor-pointer rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium hover:border-teal-400">
              📁 Audio file
              <input type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadAudio(f); }} />
            </label>
          </div>
          <textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={3}
            placeholder="Yahan type bhi kar sakte hain…" aria-label="Transcript"
            className="mt-3 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm" />
          <button onClick={parseAndGo} disabled={busy}
            className="mt-3 w-full rounded-xl bg-[#0f766e] px-5 py-3 font-medium text-white hover:opacity-90 disabled:opacity-50">
            {busy ? 'Soch raha hai…' : 'Aage barhein → confirm gate'}
          </button>
          {msg && (
            <p role="status" aria-live="polite" className="mt-2 text-sm text-amber-800">{msg}</p>
          )}
        </section>

        {/* Saved cases */}
        {cases.length > 0 && (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">Saved cases <span className="font-normal text-[#0f766e]">محفوظ کیسز</span></h2>
            <p className="text-xs text-gray-500">Sirf is device par — kahin upload nahi.</p>
            <ul className="mt-2 divide-y divide-gray-100">
              {cases.map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-2 text-sm">
                  <button onClick={() => loadCase(c)} className="flex-1 text-left font-medium text-[#0f766e] hover:underline">{c.name}</button>
                  <span className="text-xs text-gray-400">{new Date(c.savedAt).toLocaleDateString()}</span>
                  <button onClick={() => deleteCase(c.id)} className="text-red-500 hover:text-red-600" aria-label={`delete ${c.name}`}>✕</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-6">
          <NoticeBar>
            <strong>Educational guidance only — not legal advice.</strong> Har claim ke saath source aur date.
            Official confirmation se pehle amal na karein. Yeh mustaqil (independent) platform hai — kisi sarkari idaray se wabasta nahi.
          </NoticeBar>
        </div>

        <footer className="mt-8 pb-4 text-center text-xs text-gray-400">
          No CNIC, no documents, no uploads stored · engine v0.1.0 · <Link href="/report" className="underline">demo report</Link>
        </footer>
      </div>
    </Shell>
  );
}
