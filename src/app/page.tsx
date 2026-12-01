'use client';
// Portal home — simplified for Urdu-native users: hero · 4 services · Miras Agent (AI entry) ·
// saved cases · notices. Legal gate: source must contain literal "not legal advice" (EN notice).
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { HeirGraph } from '@/engine/types';
import { Shell, NoticeBar } from '@/components/shell';
import { SourceChip, ALL_SOURCES } from '@/components/source-chip';
import { useLang } from '@/components/lang';

type SavedCase = { id: string; name: string; savedAt: string; graph: HeirGraph };
type SR = {
  lang: string; interimResults: boolean; continuous: boolean;
  start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: unknown) => void) | null;
  onend: (() => void) | null;
};

export default function Home() {
  const router = useRouter();
  const { t, lang } = useLang();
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
    if (!Ctor) { setMsg(t.home.micFail); return; }
    const rec = new Ctor();
    rec.lang = locale === 'ur' ? 'ur-PK' : 'en-PK';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const x = e.results[0]?.[0]?.transcript ?? '';
      if (x) setTranscript((prev) => (prev ? `${prev} ${x}` : x));
    };
    rec.onerror = () => { setListening(false); setMsg(t.home.micHear); };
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
      else setMsg(t.home.sttFail);
    } catch { setMsg(t.home.uploadFail); }
    finally { setBusy(false); }
  }

  async function askAgent() {
    const text = transcript.trim();
    if (text.length < 3) { setMsg(t.home.needText); return; }
    setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/parse', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawTranscript: text, locale })
      });
      const data = (await res.json()) as { graph?: HeirGraph | null };
      if (data.graph) { sessionStorage.setItem('mirashaq:pending', JSON.stringify(data.graph)); setMsg(t.home.understood); }
      else setMsg(t.home.parseFail);
    } catch { setMsg(t.home.parseFail); }
    finally { setBusy(false); setTimeout(() => router.push('/flow'), 500); }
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
    <Shell crumbs={[{ label: t.shell.home }]}>
      <div className="mx-auto max-w-4xl px-4 py-8">
        {/* Hero — plain, short */}
        <section className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#0f766e]">{t.home.kicker}</p>
          <h1 className={`mt-3 text-3xl font-semibold tracking-tight text-[#1a1a1a] sm:text-5xl ${lang === 'ur' ? 'nastaliq' : ''}`}>
            {t.home.title1} <span className="text-[#0f766e]">{t.home.titleAccent}</span>
          </h1>
          <p className={`mx-auto mt-3 max-w-2xl text-base leading-relaxed text-gray-600 ${lang === 'ur' ? '' : ''}`}>
            {t.home.sub}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/flow" className="rounded-xl bg-[#0f4c46] px-7 py-3.5 font-semibold text-white shadow-sm transition hover:bg-[#0b3b36]">
              {t.home.ctaFlow}
            </Link>
            <Link href="/report" className="rounded-xl border border-gray-300 bg-white px-5 py-3.5 text-sm font-medium text-[#1a1a1a] transition hover:border-[#0f766e]">
              {t.home.ctaDemo}
            </Link>
          </div>
        </section>

        {/* AGENT — the main entry (user requirement: agent must be visible & working) */}
        <section aria-label="Miras Agent" className="mt-8 rounded-3xl border-2 border-[#0f4c46]/20 bg-white p-5 shadow-md sm:p-6">
          <div className="flex items-center gap-3">
            <span className="relative">
              <Image src="/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 rounded-xl" />
              <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#0f766e]">{t.home.agentKicker}</p>
              <h2 className="text-lg font-semibold text-[#1a1a1a]">{t.home.agentTitle}</h2>
            </div>
            <span className="hidden text-xs text-gray-400 sm:block">{t.home.langNote}</span>
          </div>

          {/* agent greeting bubble */}
          <div className="mt-4 flex gap-2.5">
            <div className="max-w-[85%] rounded-2xl rounded-ss-sm bg-gray-100 px-4 py-3 text-sm leading-relaxed text-gray-800">
              {t.home.agentGreeting}
            </div>
          </div>

          {/* language of voice entry */}
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t.home.langNote}>
            {([['ur', 'اردو'], ['roman', 'Roman'], ['en', 'English']] as const).map(([l, label]) => (
              <button key={l} onClick={() => setLocale(l)}
                className={`rounded-full border px-3 py-1 text-xs ${locale === l ? 'border-[#0f766e] bg-teal-50 font-medium text-teal-800' : 'border-gray-200 text-gray-600'}`}>
                {label}
              </button>
            ))}
          </div>

          {/* user reply bubble = input */}
          <div className="mt-3 flex gap-2.5 sm:flex-row-reverse">
            <div className="flex-1 rounded-2xl rounded-es-sm border-2 border-[#0f4c46]/30 bg-teal-50/40 p-2">
              <textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={3}
                placeholder={t.home.agentPlaceholder} aria-label="Tell the agent"
                className="w-full resize-none bg-transparent px-2 py-1 text-sm text-gray-800 outline-none" />
              <div className="mt-1 flex flex-wrap gap-2 px-1 pb-1">
                <button onClick={listening ? stopMic : startMic} disabled={busy}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${listening ? 'bg-red-600 text-white' : 'bg-[#0f4c46] text-white hover:bg-[#0b3b36]'} disabled:opacity-50`}>
                  {listening ? `■ ${t.home.micStop}` : `🎤 ${t.home.mic}`}
                </button>
                <label className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium hover:border-teal-400">
                  📁 {t.home.file}
                  <input type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadAudio(f); }} />
                </label>
                <button onClick={askAgent} disabled={busy}
                  className="ms-auto rounded-lg bg-[#0f766e] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
                  {busy ? t.home.parsing : `→ ${t.home.send}`}
                </button>
              </div>
            </div>
          </div>

          {msg && <p role="status" aria-live="polite" className="mt-2 text-sm font-medium text-amber-800">{msg}</p>}
        </section>

        {/* 4 services — short cards */}
        <section aria-label={t.home.cardsTitle} className="mt-6 grid gap-3 sm:grid-cols-2">
          {t.home.cards.map((c, i) => (
            <Link key={i} href={['/flow', '/guides', '/guides/fees', '/rights'][i]} className="group rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-[#0f766e] hover:shadow-sm">
              <div className="flex items-baseline gap-2">
                <span className="rounded-md bg-[#0f4c46] px-1.5 py-0.5 text-[10px] font-bold text-white tabular">0{i + 1}</span>
                <h2 className={`font-semibold text-[#1a1a1a] group-hover:text-[#0f766e] ${lang === 'ur' ? 'nastaliq text-base' : ''}`}>{c.title}</h2>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">{c.desc}</p>
              <span className="mt-2 inline-block text-sm font-medium text-[#0f4c46]">{c.cta} →</span>
            </Link>
          ))}
        </section>

        {/* compact sources line */}
        <p className="mt-5 flex flex-wrap items-center justify-center gap-1.5 text-center text-xs text-gray-500">
          <SourceChip sourceId="src-dawn-sc-2026" />
          <SourceChip sourceId="src-plra-punjab" />
          <SourceChip sourceId="src-act2020-nadra" />
          <span className="rounded-full border border-gray-200 px-2 py-0.5">+ {ALL_SOURCES.length - 3} {t.home.sourcesMore}</span>
        </p>

        {/* saved cases */}
        {cases.length > 0 && (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-4">
            <h2 className="font-semibold">{t.home.savedCases}</h2>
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
            {lang === 'ur' ? t.home.noticeUr : 'Educational guidance only — not legal advice. Every claim carries its source and date. Confirm officially before acting. This is an independent platform — not affiliated with any government body.'}
          </NoticeBar>
        </div>

        <footer className="mt-8 pb-4 text-center text-xs text-gray-400">
          {t.home.footerLine} · <Link href="/report" className="underline">{t.home.ctaDemo}</Link>
        </footer>
      </div>
    </Shell>
  );
}
