'use client';
// Miras Agent — centered mature-chat UI: bubbles, attachments (deep file read), mic,
// follow-up questions (slot-filling), suggested chips, confirm → guided gate.
// Patterns researched: composer+attachments nearby, bot-left/user-right bubbles,
// typing state, follow-up chips (fill, don't auto-send), multimodal drop zone.
import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shell, NoticeBar } from '@/components/shell';
import { useLang } from '@/components/lang';
import type { HeirGraph } from '@/engine/types';
import { REL_LABELS } from '@/lib/labels';

type Msg = {
  role: 'agent' | 'user';
  text: string;
  files?: string[];
  kind?: 'summary' | 'error' | 'reply';
  sources?: { id: string; title: string; url: string }[];
  followUps?: string[];
};
type PendingFile = { name: string; mime: string; b64: string };

const CHAT_KEY = 'mirashaq:agent-chat';

/* ————— slot-filling follow-ups (research: natural questions, not forms) ————— */
type ProbeKey = 'gender' | 'spouse' | 'children' | 'parents' | 'siblings';
const PROBE_ORDER: ProbeKey[] = ['gender', 'spouse', 'children', 'parents', 'siblings'];

function nextProbe(text: string): ProbeKey | null {
  const t = text.toLowerCase();
  const has = (kws: string[]) => kws.some((k) => t.includes(k));
  if (!has(['مرحوم', 'marhum', 'marhuma', 'wafat', 'فوت', 'died', 'deceased', 'passed'])) return 'gender';
  if (!has(['بیوی', 'biwi', 'wife', 'شہر', 'husband', 'shohar'])) return 'spouse';
  if (!has(['بیٹا', 'beta', 'son', 'بیٹی', 'beti', 'daughter', 'بچے', 'bachay', 'children', 'kids'])) return 'children';
  if (!has(['والد', 'walid', 'father', 'والدہ', 'walida', 'mother'])) return 'parents';
  if (!has(['بھائی', 'bhai', 'brother', 'بہن', 'behen', 'sister'])) return 'siblings';
  return null;
}

const PROBES: Record<ProbeKey, { en: string; ur: string }> = {
  gender: {
    en: 'One more thing — was the marhum male or female? And were the parents alive?',
    ur: 'ایک اور بات — مرحوم مرد تھے یا عورت؟ اور والد والدہ زندہ تھے یا نہیں؟'
  },
  spouse: {
    en: 'Was there a wife or husband? (biwi / shohar)',
    ur: 'کیا بیوی یا شہر تھا/تھی؟'
  },
  children: {
    en: 'How many sons and daughters? (kitne betay, kitni betiyan)',
    ur: 'کتنے بیٹے اور کتنی بیٹیاں تھیں؟'
  },
  parents: {
    en: 'Were the father and mother alive at the time?',
    ur: 'والد اور والدہ اس وقت زندہ تھے؟'
  },
  siblings: {
    en: 'Any brothers or sisters too? (bhai / behen)',
    ur: 'کوئی بھائی یا بہن بھی تھے؟'
  }
};

function relName(rel: string, ur: boolean): string {
  const l = REL_LABELS[rel];
  if (!l) return rel;
  return ur ? l.urdu : l.en;
}

export default function AgentPage() {
  const router = useRouter();
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  const [msgs, setMsgs] = useState<Msg[]>(() => [{ role: 'agent', text: t.agent.greeting }]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [busy, setBusy] = useState<null | 'thinking' | 'reading'>(null);
  const [drag, setDrag] = useState(false);
  const [lastGraph, setLastGraph] = useState<HeirGraph | null>(null);
  const probesAsked = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<{ start(): void; stop(): void; onresult: unknown; onerror: unknown; onend: unknown } | null>(null);
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // restore conversation
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(CHAT_KEY);
      if (raw) {
        const data = JSON.parse(raw) as { msgs: Msg[]; probes: number };
        if (Array.isArray(data.msgs) && data.msgs.length) {
          setMsgs(data.msgs);
          probesAsked.current = data.probes ?? 0;
          return;
        }
      }
    } catch { /* fresh */ }
    setMsgs([{ role: 'agent', text: t.agent.greeting }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(CHAT_KEY, JSON.stringify({ msgs, probes: probesAsked.current })); } catch { /* ignore */ }
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, busy]);

  const addMsg = useCallback((m: Msg) => setMsgs((prev) => [...prev, m]), []);

  /* ————— file helpers ————— */
  function fileToPending(f: File): Promise<PendingFile | null> {
    return new Promise((resolve) => {
      const okTypes = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
      if (okTypes.includes(f.type) && f.size <= 2_000_000) {
        const fr = new FileReader();
        fr.onload = () => {
          const dataUrl = String(fr.result);
          resolve({ name: f.name, mime: f.type, b64: dataUrl.slice(dataUrl.indexOf(',') + 1) });
        };
        fr.onerror = () => resolve(null);
        fr.readAsDataURL(f);
      } else if (['text/plain', 'text/csv', 'text/markdown'].includes(f.type)) {
        // plain text → read inline, becomes part of the message
        const fr = new FileReader();
        fr.onload = () => { resolve({ name: f.name, mime: 'text/inlined', b64: String(fr.result) }); };
        fr.onerror = () => resolve(null);
        fr.readAsText(f);
      } else {
        resolve(null); // too big / unsupported — caller shows hint
      }
    });
  }

  async function addFiles(list: FileList | File[]) {
    const out: PendingFile[] = [];
    for (const f of Array.from(list).slice(0, 3)) {
      const p = await fileToPending(f);
      if (p) out.push(p);
    }
    if (out.length) setPending((prev) => [...prev, ...out].slice(0, 3));
  }

  /* ————— mic ————— */
  function toggleMic() {
    if (listening) { recRef.current?.stop(); setListening(false); return; }
    const w = window as unknown as { SpeechRecognition?: new () => never; webkitSpeechRecognition?: new () => never };
    const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
      | (new () => {
          lang: string; interimResults: boolean; continuous: boolean;
          start(): void; stop(): void;
          onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
          onerror: (() => void) | null; onend: (() => void) | null;
        })
      | undefined;
    if (!Ctor) { addMsg({ role: 'agent', text: t.home.micFail, kind: 'error' }); return; }
    const rec = new Ctor();
    rec.lang = ur ? 'ur-PK' : 'en-PK';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const x = e.results[0]?.[0]?.transcript ?? '';
      if (x) setInput((prev) => (prev ? `${prev} ${x}` : x));
    };
    rec.onerror = () => { setListening(false); addMsg({ role: 'agent', text: t.home.micHear, kind: 'error' }); };
    rec.onend = () => setListening(false);
    rec.start();
    setListening(true);
    recRef.current = rec;
  }

  /* ————— send → parse → follow-up / summary ————— */
  async function send() {
    const text = input.trim();
    const inlined = pending.filter((p) => p.mime === 'text/inlined').map((p) => p.b64).join('\n---\n');
    const files = pending.filter((p) => p.mime !== 'text/inlined');
    if (!text && !inlined && files.length === 0) return;

    const display = [text, inlined ? `[${pending.find((p) => p.mime === 'text/inlined')?.name ?? 'file'}]` : '']
      .filter(Boolean).join('\n');
    const fileNames = pending.map((p) => p.name);
    addMsg({ role: 'user', text: display, files: fileNames.length ? fileNames : undefined });
    setInput('');
    setPending([]);
    setBusy(files.length > 0 ? 'reading' : 'thinking');

    // conversation text = all user turns (context retention — research pattern)
    const convo = [...msgs.filter((m) => m.role === 'user').map((m) => m.text), display].join('\n').slice(0, 3500);

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...msgs.filter((m) => m.role === 'user').map((m) => ({ role: m.role, text: m.text })),
            { role: 'user', text: display }
          ],
          locale: ur ? 'ur' : 'en',
          files: files.map((f) => ({ mime: f.mime, name: f.name, b64: f.b64 }))
        })
      });
      const data = (await res.json()) as {
        kind?: string;
        reply?: string;
        followUps?: string[];
        sources?: { id: string; title: string; url: string }[];
        graph?: HeirGraph | null; fileRead?: 'none' | 'ok' | 'failed'; extracted?: string;
      };
      setBusy(null);

      if (data.fileRead === 'failed') {
        addMsg({ role: 'agent', text: t.agent.fileFail, kind: 'error' });
      } else if (data.fileRead === 'ok' && data.extracted) {
        addMsg({ role: 'agent', text: `${t.agent.fileOk}\n\n${data.extracted.slice(0, 600)}` });
      }

      if (data.kind === 'reply' && typeof data.reply === 'string' && data.reply) {
        addMsg({
          role: 'agent',
          kind: 'reply',
          text: data.reply,
          sources: data.sources,
          followUps: data.followUps
        });
        return;
      }

      const g = data.graph;
      if (g && Array.isArray(g.heirs) && g.heirs.filter((h) => h.alive).length > 0) {
        setLastGraph(g);
        const heirLine = g.heirs
          .filter((h) => h.alive)
          .map((h) => `${relName(h.rel, ur)}${h.count > 1 ? ` ×${h.count}` : ''}`)
          .join(', ');
        const genderLine = ur
          ? (g.marhum.gender === 'M' ? 'مرحوم (مرد)' : 'مرحومہ (عورت)')
          : (g.marhum.gender === 'M' ? 'Marhum (male)' : 'Marhuma (female)');
        addMsg({
          role: 'agent',
          kind: 'summary',
          text: `${t.agent.summaryHead}\n• ${genderLine}\n• ${ur ? 'ورثہ' : 'Heirs'}: ${heirLine || '—'}\n• ${ur ? 'علاقہ' : 'Area'}: ${g.jurisdiction}`
        });
        probesAsked.current = 0;
      } else {
        // follow-up loop (slot filling)
        const probe = nextProbe(convo);
        probesAsked.current += 1;
        if (probe && probesAsked.current <= 4) {
          addMsg({ role: 'agent', text: PROBES[probe][ur ? 'ur' : 'en'] });
        } else {
          addMsg({ role: 'agent', text: t.agent.fallbackGuided, kind: 'error' });
        }
      }
    } catch {
      setBusy(null);
      addMsg({ role: 'agent', text: t.agent.fallbackGuided, kind: 'error' });
    }
  }

  function confirmGraph() {
    if (!lastGraph) return;
    sessionStorage.setItem('mirashaq:pending', JSON.stringify(lastGraph));
    router.push('/flow');
  }

  function newChat() {
    setMsgs([{ role: 'agent', text: t.agent.greeting }]);
    setLastGraph(null);
    probesAsked.current = 0;
    try { sessionStorage.removeItem(CHAT_KEY); } catch { /* ignore */ }
  }

  return (
    <Shell crumbs={[{ label: t.shell.home, href: '/' }, { label: t.shell.agent }]}>
      <div
        className="relative mx-auto flex h-[calc(100vh-13rem)] max-w-2xl flex-col px-4 pt-4"
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files?.length) void addFiles(e.dataTransfer.files); }}
      >
        {drag && (
          <div className="pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed border-[#0f766e] bg-teal-50/90 text-sm font-medium text-[#0f4c46]">
            📎 {t.agent.dropHint}
          </div>
        )}

        {/* header */}
        <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
          <span className="relative">
            <Image src="/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 rounded-xl" />
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-green-500" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#0f766e]">{t.agent.kicker}</p>
            <h1 className="text-sm font-semibold leading-tight">{t.agent.title}</h1>
          </div>
          <button onClick={newChat} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-teal-400 hover:text-teal-700">
            ↻ {t.agent.newChat}
          </button>
        </div>

        {/* messages */}
        <div ref={scrollRef} className="mt-3 flex-1 space-y-3 overflow-y-auto pb-2">
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex max-w-[85%] items-start gap-2 sm:max-w-[75%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                {m.role === 'agent' && (
                  <Image src="/icon-192.png" alt="" width={28} height={28} className="mt-0.5 h-7 w-7 shrink-0 rounded-lg" />
                )}
                <div
                  className={`whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-es-sm bg-[#0f4c46] text-white'
                      : m.kind === 'error'
                        ? 'rounded-ss-sm border border-amber-200 bg-amber-50 text-amber-900'
                        : m.kind === 'summary'
                          ? 'rounded-ss-sm border-2 border-[#0f4c46]/30 bg-teal-50 text-gray-900'
                          : 'rounded-ss-sm bg-gray-100 text-gray-800'
                  }`}
                >
                  {m.files && m.files.length > 0 && (
                    <p className="mb-1 text-xs opacity-80">📎 {m.files.join(', ')}</p>
                  )}
                  {m.text}
                  {m.role === 'agent' && !!m.sources?.length && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.sources.map((s) => (
                        <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer"
                          title={`${s.title} — ${s.url}`}
                          className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#0f4c46]/25 bg-white px-2 py-0.5 text-[10px] font-medium text-[#0f4c46] hover:border-[#0f4c46]">
                          <span className="truncate">{s.title.slice(0, 46)}{s.title.length > 46 ? '…' : ''}</span>
                          <span aria-hidden>↗</span>
                        </a>
                      ))}
                    </div>
                  )}
                  {m.role === 'agent' && !!m.followUps?.length && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.followUps.map((q) => (
                        <button key={q} type="button" onClick={() => setInput(q)}
                          className="rounded-full border border-[#0f4c46]/40 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-[#0f4c46] hover:bg-teal-100">
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                  {m.kind === 'summary' && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button onClick={confirmGraph} className="rounded-lg bg-[#0f4c46] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0b3b36]">
                        {t.agent.confirmCta}
                      </button>
                      <Link href="/flow" className="rounded-lg border border-[#0f4c46]/40 px-3 py-2 text-xs font-medium text-[#0f4c46] hover:bg-white">
                        {t.agent.editCta}
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {busy && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl rounded-ss-sm bg-gray-100 px-4 py-3">
                <Image src="/icon-192.png" alt="" width={24} height={24} className="h-6 w-6 rounded-md" />
                <span className="text-xs text-gray-500">{busy === 'reading' ? t.agent.reading : t.agent.thinking}</span>
                <span className="flex gap-1">
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-1.5 w-1.5 animate-pulse rounded-full bg-gray-400" style={{ animationDelay: `${d * 0.2}s` }} />
                  ))}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* suggested follow-ups (fill composer — never auto-send) */}
        {msgs.length <= 2 && !busy && (
          <div className="mb-2 flex flex-wrap gap-2">
            {t.agent.chips.map((c) => (
              <button key={c} onClick={() => setInput(c)}
                className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:border-teal-400">
                {c}
              </button>
            ))}
          </div>
        )}

        {/* composer */}
        <div className="rounded-2xl border border-gray-200 bg-white p-2 shadow-sm focus-within:border-[#0f766e]">
          {pending.length > 0 && (
            <div className="mb-1.5 flex flex-wrap gap-1.5 px-1">
              {pending.map((p, i) => (
                <span key={`${p.name}-${i}`} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-xs text-gray-700">
                  📎 {p.name.length > 22 ? `${p.name.slice(0, 20)}…` : p.name}
                  <button onClick={() => setPending((prev) => prev.filter((_, j) => j !== i))} className="text-red-500 hover:text-red-600" aria-label={`${t.agent.remove} ${p.name}`}>✕</button>
                </span>
              ))}
            </div>
          )}
          <div className="flex items-end gap-1.5">
            <button onClick={() => fileInputRef.current?.click()} aria-label={t.agent.attach}
              className="rounded-lg p-2.5 text-lg text-gray-500 hover:bg-gray-100 hover:text-[#0f4c46]" title={t.agent.attach}>
              📎
            </button>
            <input ref={fileInputRef} type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf,text/plain,text/csv,text/markdown"
              className="hidden" onChange={(e) => { if (e.target.files?.length) void addFiles(e.target.files); e.target.value = ''; }} />
            <textarea
              value={input} onChange={(e) => setInput(e.target.value)} rows={1}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }}
              placeholder={t.agent.placeholder} aria-label={t.agent.placeholder}
              className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-1 py-2.5 text-sm text-gray-800 outline-none"
            />
            <button onClick={toggleMic} aria-label={t.agent.attach}
              className={`rounded-lg p-2.5 text-lg ${listening ? 'bg-red-100 text-red-600' : 'text-gray-500 hover:bg-gray-100'}`}>
              {listening ? '⏹' : '🎤'}
            </button>
            <button onClick={() => void send()} disabled={busy !== null}
              className="rounded-xl bg-[#0f4c46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b3b36] disabled:opacity-50">
              → {t.agent.send}
            </button>
          </div>
        </div>
        <p className="mt-2 pb-3 text-center text-[11px] leading-relaxed text-gray-400">
          {t.agent.localeNote} · {t.agent.disclaimer}
        </p>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-6">
        <NoticeBar tone="gray">
          {ur ? 'Agent فائلیں (تصویر/PDF) پڑھ کر وہیں سے حقائق نکالتا ہے — آپ کی فائلیں سرور پر محفوظ نہیں ہوتیں۔'
              : 'The agent reads attached files (photo/PDF) and extracts facts from them — your files are never stored on a server.'}
        </NoticeBar>
        <p className="mt-2 text-center text-xs text-gray-400">
          <Link href="/flow" className="underline">{t.flow.title}</Link>
        </p>
      </div>
    </Shell>
  );
}
