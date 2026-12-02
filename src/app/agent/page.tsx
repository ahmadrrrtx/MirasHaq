'use client';

// Miras Agent — ChatGPT-grade chat on our theme:
//   welcome screen · visible streamed THINKING · user-chosen thinking mode ·
//   attachments (deep read) · source chips · follow-up chips · graph confirm → /flow.
// Streaming contract: POST /api/agent {stream:true} → SSE status/thinking/answer/done.

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shell } from '@/components/shell';
import { useLang } from '@/components/lang';
import { REL_LABELS } from '@/lib/labels';
import type { HeirGraph } from '@/engine/types';

type DraftMeta = { kindId: string; title: string; processNote: string; disclaimer: string; missing: string[]; body?: string };
type Msg = {
  role: 'agent' | 'user';
  text: string;
  files?: string[];
  kind?: 'summary' | 'error' | 'reply' | 'draft';
  thinking?: string;
  sources?: { id: string; title: string; url: string }[];
  followUps?: string[];
  draft?: DraftMeta;
};
type PendingFile = { name: string; mime: string; b64: string };
type ThinkMode = 'quick' | 'deep' | 'research';
type Live = { phase: string; found: number; flow: string | null; thinking: string; answer: string };

const CHAT_KEY = 'mirashaq:agent-chat';
const MODE_KEY = 'mirashaq:think-mode';

function relName(rel: string, ur: boolean): string {
  const l = REL_LABELS[rel as keyof typeof REL_LABELS];
  if (!l) return rel;
  return ur ? l.urdu : l.en;
}

/* tiny markdown: paragraphs + **bold** — no deps */
function renderMd(text: string): ReactNode[] {
  return text.split('\n').map((line, i) => {
    if (!line.trim()) return <br key={i} />;
    const parts = line.split(/(\*\*[^*]+\*\*)/g).filter((p) => p !== '');
    return (
      <p key={i} className={/^\s*(\d+\.|[-•])\s/.test(line) ? 'ps-4 -indent-4' : ''}>
        {parts.map((p, j) =>
          p.startsWith('**') && p.endsWith('**') ? (
            <strong key={j}>{p.slice(2, -2)}</strong>
          ) : (
            <span key={j}>{p}</span>
          )
        )}
      </p>
    );
  });
}

type DocLabels = { badge: string; copy: string; copied: string; download: string; slots: (n: number) => string };

/* Ready-to-send application document card — plan-agent-application §3 */
function DocCard({ text, title, processNote, disclaimer, missingCount, streaming, labels }: {
  text: string;
  title: string;
  processNote: string;
  disclaimer: string;
  missingCount: number;
  streaming?: boolean;
  labels: DocLabels;
}) {
  const [copied, setCopied] = useState(false);
  const parts = text.split(/\[___\]/);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard denied */ }
  };
  const download = () => {
    try {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mirashaq-application.txt';
      a.click();
      URL.revokeObjectURL(url);
    } catch { /* ignore */ }
  };
  return (
    <div className="doccard">
      <div className="dc-head">
        <span className="dc-badge">{labels.badge}</span>
        {title && <span className="dc-title">{title}</span>}
        {streaming && <span className="dc-live" aria-hidden>●</span>}
      </div>
      <div className="dc-paper">
        {parts.map((seg, i) => (
          <span key={i}>
            {i > 0 && <span className="mh-slot">[___]</span>}
            {seg}
          </span>
        ))}
      </div>
      {missingCount > 0 && <p className="dc-slots">{labels.slots(missingCount)}</p>}
      {processNote && <p className="dc-note">{processNote}</p>}
      <div className="dc-actions">
        <button type="button" onClick={() => void copy()} className="dc-btn">{copied ? labels.copied : labels.copy}</button>
        <button type="button" onClick={download} className="dc-btn ghost">{labels.download}</button>
      </div>
      {disclaimer && <p className="dc-disc">{disclaimer}</p>}
    </div>
  );
}

export default function AgentPage() {
  const router = useRouter();
  const { t, lang } = useLang();
  const ur = lang === 'ur';

  const [msgs, setMsgs] = useState<Msg[]>(() => [{ role: 'agent', text: t.agent.greeting }]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<Live | null>(null);
  const [mode, setMode] = useState<ThinkMode>('deep');
  const [drag, setDrag] = useState(false);
  const [lastGraph, setLastGraph] = useState<HeirGraph | null>(null);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState('');
  const [draftDoc, setDraftDoc] = useState(false); // server marked this turn as a document draft

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<{ start(): void; stop(): void; onresult: unknown; onerror: unknown; onend: unknown } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const showWelcome = msgs.length <= 1 && !busy && !live;

  /* restore conversation + think mode */
  useEffect(() => {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === 'quick' || saved === 'deep' || saved === 'research') setMode(saved);
    } catch { /* default deep */ }
    // Fresh chat every open (plan-agent-application §3): greet anew, no thread restore.
    setMsgs([{ role: 'agent', text: t.agent.greeting }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(CHAT_KEY, JSON.stringify(msgs.slice(-20))); } catch { /* quota */ }
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, busy, live]);

  const addMsg = useCallback((m: Msg) => setMsgs((prev) => [...prev, m]), []);

  function pickMode(m: ThinkMode) {
    setMode(m);
    try { localStorage.setItem(MODE_KEY, m); } catch { /* private mode */ }
  }

  /* ————— files ————— */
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
        const fr = new FileReader();
        fr.onload = () => resolve({ name: f.name, mime: 'text/inlined', b64: String(fr.result) });
        fr.onerror = () => resolve(null);
        fr.readAsText(f);
      } else resolve(null);
    });
  }

  async function addFiles(list: FileList | File[]) {
    const out: PendingFile[] = [];
    for (const f of Array.from(list).slice(0, 3)) {
      const p = await fileToPending(f);
      if (p) out.push(p);
    }
    if (!out.length) { setNotice(ur ? 'Sirf image/PDF/txt (≤2MB) chalein.' : 'Only image/PDF/txt up to 2MB.'); return; }
    setNotice('');
    setPending((prev) => [...prev, ...out].slice(0, 3));
  }

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files) void addFiles(e.target.files);
    e.target.value = '';
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    if (e.dataTransfer.files?.length) void addFiles(e.dataTransfer.files);
  }

  /* ————— mic ————— */
  function toggleMic() {
    if (typeof window === 'undefined') return;
    const w = window as unknown as { SpeechRecognition?: new () => never; webkitSpeechRecognition?: new () => never };
    const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
      | (new () => { lang: string; interimResults: boolean; continuous: boolean; onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void; onerror: () => void; onend: () => void; start(): void; stop(): void })
      | undefined;
    if (!Ctor) { setNotice(t.home.micHear); return; }
    if (listening) { recRef.current?.stop(); return; }
    const rec = new Ctor();
    rec.lang = ur ? 'ur-PK' : 'en-PK';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const x = e.results?.[0]?.[0]?.transcript ?? '';
      if (x) setInput((prev) => (prev ? `${prev} ${x}` : x));
    };
    rec.onerror = () => { setListening(false); setNotice(t.home.micHear); };
    rec.onend = () => setListening(false);
    rec.start();
    setListening(true);
    recRef.current = rec;
  }

  /* ————— graph summary card ————— */
  function summaryFor(g: HeirGraph): string {
    const heirLine = g.heirs
      .filter((h) => h.alive)
      .map((h) => `${relName(h.rel, ur)}${h.count > 1 ? ` ×${h.count}` : ''}`)
      .join(', ');
    const genderLine = ur
      ? (g.marhum.gender === 'M' ? 'مرحوم (مرد)' : 'مرحومہ (عورت)')
      : (g.marhum.gender === 'M' ? 'Marhum (male)' : 'Marhuma (female)');
    return `${t.agent.summaryHead}\n• ${genderLine}\n• ${ur ? 'ورثہ' : 'Heirs'}: ${heirLine || '—'}\n• ${ur ? 'علاقہ' : 'Area'}: ${g.jurisdiction}`;
  }

  function confirmGraph() {
    if (!lastGraph) return;
    sessionStorage.setItem('mirashaq:pending', JSON.stringify(lastGraph));
    router.push('/flow');
  }

  function newChat() {
    abortRef.current?.abort();
    setMsgs([{ role: 'agent', text: t.agent.greeting }]);
    setLastGraph(null);
    setLive(null);
    setBusy(false);
    setDraftDoc(false);
    setPending([]);
    setNotice('');
    try { sessionStorage.removeItem(CHAT_KEY); } catch { /* ignore */ }
  }

  /* ————— send (streaming) ————— */
  async function send(custom?: string) {
    const text = (custom ?? input).trim();
    const inlined = pending.filter((p) => p.mime === 'text/inlined').map((p) => p.b64).join('\n---\n');
    const files = pending.filter((p) => p.mime !== 'text/inlined');
    if (!text && !inlined && files.length === 0) return;

    const display = [text, inlined ? `[${pending.find((p) => p.mime === 'text/inlined')?.name ?? 'file'}]` : '']
      .filter(Boolean).join('\n');
    addMsg({ role: 'user', text: display, files: files.length || inlined ? pending.map((p) => p.name) : undefined });
    setInput('');
    setPending([]);
    setNotice('');
    setBusy(true);
    setDraftDoc(false);
    setLive({ phase: 'retrieving', found: 0, flow: null, thinking: '', answer: '' });

    const history = [...msgs, { role: 'user' as const, text: display }]
      .filter((m) => m.role === 'user')
      .slice(-12)
      .map((m) => ({ role: m.role, text: m.text }));

    let payload: PendingFile[] = [];
    if (files.length) {
      try {
        payload = await Promise.all(files.slice(0, 3).map(async (f) => ({
          name: f.name, mime: f.mime, b64: f.b64
        })));
      } catch { /* continue as text */ }
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const finish = () => {
      setBusy(false);
      setLive(null);
      abortRef.current = null;
    };

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, locale: ur ? 'ur' : 'en', mode, files: payload, stream: true }),
        signal: ctrl.signal
      });

      if (res.status === 429) {
        addMsg({ role: 'agent', kind: 'error', text: ur ? 'Bohat sawal — 1 minute ruk kar dobara bhejein.' : 'Too many messages — wait a minute and send again.' });
        finish();
        return;
      }
      if (!res.ok || !res.body) {
        addMsg({ role: 'agent', kind: 'error', text: t.agent.fallbackGuided });
        finish();
        return;
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      let finalMsg: Msg | null = null;
      let sawError = false;

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop() ?? '';
        for (const part of parts) {
          const line = part.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          let ev: Record<string, unknown>;
          try { ev = JSON.parse(line.slice(6)) as Record<string, unknown>; } catch { continue; }

          if (ev.type === 'status') {
            if (ev.kind === 'draft') setDraftDoc(true);
            setLive((L) => L && {
              ...L,
              phase: String(ev.phase ?? L.phase),
              found: typeof ev.found === 'number' ? ev.found : L.found,
              flow: (ev.flow as string | null) ?? L.flow
            });
          } else if (ev.type === 'thinking') {
            setLive((L) => L && { ...L, thinking: L.thinking + String(ev.delta ?? '') });
          } else if (ev.type === 'answer') {
            setLive((L) => L && { ...L, answer: L.answer + String(ev.delta ?? '') });
          } else if (ev.type === 'error') {
            sawError = true;
          } else if (ev.type === 'done') {
            const kind = String(ev.kind ?? 'reply');
            const fileRead = ev.fileRead as 'none' | 'ok' | 'failed' | undefined;
            const extracted = ev.extracted as string | undefined;
            if (fileRead === 'failed') addMsg({ role: 'agent', kind: 'error', text: t.agent.fileFail });
            else if (fileRead === 'ok' && extracted) addMsg({ role: 'agent', text: `${t.agent.fileOk}\n\n${extracted.slice(0, 600)}` });

            if (kind === 'graph' && ev.graph) {
              const g = ev.graph as HeirGraph;
              setLastGraph(g);
              finalMsg = { role: 'agent', kind: 'summary', text: summaryFor(g) };
            } else if (kind === 'draft' && ev.draft) {
              const d = ev.draft as DraftMeta;
              finalMsg = {
                role: 'agent',
                kind: 'draft',
                text: d.body ?? '',
                draft: d,
                followUps: ev.followUps as string[] | undefined
              };
            } else {
              setLive((L) => {
                const answer = (L?.answer || '').trim();
                finalMsg = {
                  role: 'agent',
                  kind: 'reply',
                  text: answer || (ev.reply as string) || t.agent.fallbackGuided,
                  thinking: (L?.thinking || '').trim() || undefined,
                  sources: ev.sources as Msg['sources'],
                  followUps: ev.followUps as string[] | undefined
                };
                return L;
              });
            }
          }
        }
      }

      if (finalMsg) addMsg(finalMsg);
      else if (sawError) addMsg({ role: 'agent', kind: 'error', text: t.agent.fallbackGuided });
      else {
        // stream ended without done — keep whatever streamed
        setLive((L) => {
          if (L?.answer?.trim()) {
            addMsg({ role: 'agent', kind: 'reply', text: L.answer, thinking: L.thinking || undefined });
          } else {
            addMsg({ role: 'agent', kind: 'error', text: t.agent.fallbackGuided });
          }
          return L;
        });
      }
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') {
        setLive((L) => {
          if (L?.answer?.trim()) addMsg({ role: 'agent', kind: 'reply', text: L.answer, thinking: L.thinking || undefined });
          return L;
        });
      } else {
        addMsg({ role: 'agent', kind: 'error', text: t.agent.fallbackGuided });
      }
    } finally {
      finish();
    }
  }

  const modeBtn = (m: ThinkMode, label: string, tip: string) => (
    <button
      key={m}
      type="button"
      onClick={() => pickMode(m)}
      title={tip}
      aria-pressed={mode === m}
      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
        mode === m
          ? 'bg-[#0f4c46] text-white'
          : 'border border-[color:var(--line)] bg-white text-[color:var(--brand-navy)] hover:border-[#0f4c46]'
      }`}
    >
      {label}
    </button>
  );

  const modeLabel = mode === 'quick' ? t.agent.modeQuick : mode === 'research' ? t.agent.modeResearch : t.agent.modeDeep;
  const modeTip = mode === 'quick' ? t.agent.modeQuickTip : mode === 'research' ? t.agent.modeResearchTip : t.agent.modeDeepTip;

  return (
    <Shell>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className="relative mx-auto flex h-[calc(100dvh-7.5rem)] max-w-3xl flex-col"
      >
        {drag && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-2xl border-2 border-dashed border-[#0f4c46] bg-[#0f4c46]/10 backdrop-blur-[1px]">
            <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold shadow">{t.agent.dropHint}</span>
          </div>
        )}

        {/* header */}
        <header className="flex items-center justify-between gap-3 border-b border-[color:var(--line)] bg-white/80 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Image src="/icon-192.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg shadow-sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[color:var(--brand-navy)]">{t.agent.title}</p>
              <p className="truncate text-[11px] text-[color:var(--ink-3)]">
                <span className="me-1 inline-flex items-center gap-1 rounded-full bg-[#0f4c46]/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#0f766e]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#14b8a6]" aria-hidden />
                  {modeLabel}
                </span>
                {t.agent.kicker}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={newChat}
            className="shrink-0 rounded-full border border-[color:var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-[color:var(--brand-navy)] transition hover:border-[#0f4c46]"
          >
            ↻ {t.agent.newChat}
          </button>
        </header>

        {/* messages / welcome */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {showWelcome ? (
            <div className="mx-auto flex max-w-xl flex-col items-center pt-6 text-center sm:pt-12">
              <Image src="/icon-192.png" alt="" width={72} height={72} className="h-16 w-16 rounded-2xl shadow-lg" />
              <h1 className="mt-4 text-2xl font-bold tracking-tight text-[color:var(--brand-navy)] sm:text-3xl">{t.agent.title}</h1>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--ink-2)]">{t.agent.welcomeTag}</p>

              <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
                {t.agent.examples.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => { if (!busy) void send(ex); }}
                    className="rounded-2xl border border-[color:var(--line)] bg-white px-3.5 py-3 text-start text-[13px] leading-snug text-[color:var(--ink)] shadow-sm transition hover:border-[#0f4c46] hover:shadow"
                  >
                    {ex}
                  </button>
                ))}
              </div>

              <Link
                href="/laws"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0f4c46] px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-[#0b3b36]"
              >
                📚 {t.agent.browseLaws}
              </Link>

              <p className="mt-6 text-[11px] text-[color:var(--ink-3)]">
                {t.agent.localeNote} · {t.agent.disclaimer}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {msgs.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`flex max-w-[92%] items-start gap-2 sm:max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    {m.role === 'agent' && (
                      <Image src="/icon-192.png" alt="" width={28} height={28} className="mt-1 h-7 w-7 shrink-0 rounded-lg" />
                    )}
                    <div
                      className={`w-fit whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'rounded-es-sm bg-[#0f4c46] text-white'
                          : m.kind === 'error'
                            ? 'rounded-ss-sm border border-amber-200 bg-amber-50 text-amber-900'
                            : m.kind === 'summary'
                              ? 'rounded-ss-sm border-2 border-[#0f4c46]/30 bg-teal-50 text-gray-900'
                              : 'rounded-ss-sm border border-[color:var(--line)] bg-white text-gray-800'
                      }`}
                    >
                      {m.files && m.files.length > 0 && (
                        <p className="mb-1 text-xs opacity-70">📎 {m.files.join(', ')}</p>
                      )}

                      {m.kind === 'draft' && m.draft ? (
                        <DocCard
                          text={m.text}
                          title={m.draft.title}
                          processNote={m.draft.processNote}
                          disclaimer={m.draft.disclaimer}
                          missingCount={m.draft.missing?.length ?? 0}
                          labels={{ badge: t.agent.draftBadge, copy: t.agent.copy, copied: t.agent.copied, download: t.agent.download, slots: t.agent.draftSlots }}
                        />
                      ) : null}

                      {m.thinking && (
                        <details className="mb-2 rounded-lg border border-[color:var(--line)] bg-[color:var(--brand-paper)] px-2.5 py-1.5 text-[12px] text-[color:var(--ink-2)]">
                          <summary className="cursor-pointer select-none text-[11px] font-semibold text-[#0f766e]">
                            ✦ {t.agent.thinking}
                          </summary>
                          <p className="mt-1 leading-relaxed">{m.thinking}</p>
                        </details>
                      )}

                      {m.kind === 'reply' ? <div className="space-y-1">{renderMd(m.text)}</div> : m.text}

                      {m.role === 'agent' && !!m.sources?.length && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {m.sources.map((s) => (
                            <a
                              key={s.id}
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`${s.title} — ${s.url}`}
                              className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#0f4c46]/25 bg-[#0f4c46]/5 px-2 py-0.5 text-[10px] font-medium text-[#0f4c46] hover:border-[#0f4c46]"
                            >
                              <span className="truncate">{s.title.slice(0, 46)}{s.title.length > 46 ? '…' : ''}</span>
                              <span aria-hidden>↗</span>
                            </a>
                          ))}
                        </div>
                      )}

                      {m.role === 'agent' && !!m.followUps?.length && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {m.followUps.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => setInput(q)}
                              className="rounded-full border border-[#0f4c46]/40 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-[#0f4c46] transition hover:bg-teal-100"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}

                      {m.kind === 'summary' && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={confirmGraph}
                            className="rounded-lg bg-[#0f4c46] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0b3b36]"
                          >
                            {t.agent.confirmCta}
                          </button>
                          <Link
                            href="/flow"
                            className="rounded-lg border border-[#0f4c46]/40 px-3 py-2 text-xs font-medium text-[#0f4c46] hover:bg-white"
                          >
                            {t.agent.editCta}
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* live streaming bubble */}
              {live && (
                <div className="flex justify-start">
                  <div className="flex max-w-[92%] items-start gap-2 sm:max-w-[85%]">
                    <Image src="/icon-192.png" alt="" width={28} height={28} className="mt-1 h-7 w-7 shrink-0 rounded-lg" />
                    <div className="w-fit rounded-2xl rounded-ss-sm border border-[color:var(--line)] bg-white px-4 py-3 text-sm leading-relaxed text-gray-800 shadow-sm">
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#0f766e]">
                        <span className="inline-flex items-center gap-1">
                          <span className="inline-block h-2 w-2 animate-ping rounded-full bg-[#14b8a6]" aria-hidden />
                          {t.agent.thinking}…
                        </span>
                        {live.found > 0 && (
                          <span className="rounded-full bg-[#0f4c46]/10 px-2 py-0.5 text-[10px] text-[#0f4c46]">
                            {t.agent.lawsChecked.replace('{n}', String(live.found))}
                          </span>
                        )}
                        {live.flow && (
                          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] text-[#0f4c46]">
                            {live.flow.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                      {live.thinking && (
                        <p className="mb-2 rounded-lg bg-[color:var(--brand-paper)] px-2 py-1.5 text-[12px] italic text-[color:var(--ink-2)]">
                          {live.thinking}
                        </p>
                      )}
                      {live.answer && draftDoc ? (
                        <DocCard
                          text={live.answer}
                          title=""
                          processNote=""
                          disclaimer=""
                          missingCount={0}
                          streaming
                          labels={{ badge: t.agent.draftBadge, copy: t.agent.copy, copied: t.agent.copied, download: t.agent.download, slots: t.agent.draftSlots }}
                        />
                      ) : live.answer ? (
                        <div className="space-y-1">
                          {renderMd(live.answer)}
                          <span className="mh-caret" aria-hidden>\u258d</span>
                        </div>
                      ) : (
                        <div className="flex gap-1 py-1" aria-hidden>
                          {[0, 1, 2].map((d) => (
                            <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#14b8a6]" style={{ animationDelay: `${d * 0.15}s` }} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {notice && (
          <div className="mx-4 mb-1.5 rounded-lg border border-[color:var(--line)] bg-[color:var(--brand-paper)] px-3 py-1.5 text-xs text-[color:var(--ink-2)] sm:mx-6">
            {notice}
          </div>
        )}

        {/* composer */}
        <div className="border-t border-[color:var(--line)] bg-[color:var(--brand-paper)]/95 px-4 py-3 backdrop-blur sm:px-6">
          {/* thinking mode + pending files */}
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="me-1 text-[10px] font-bold uppercase tracking-wide text-[color:var(--ink-3)]">
              {ur ? 'سوچ' : 'Think'}
            </span>
            {modeBtn('quick', `⚡ ${t.agent.modeQuick}`, t.agent.modeQuickTip)}
            {modeBtn('deep', `🔍 ${t.agent.modeDeep}`, t.agent.modeDeepTip)}
            {modeBtn('research', `📚 ${t.agent.modeResearch}`, t.agent.modeResearchTip)}
            <span className="hidden text-[10px] text-[color:var(--ink-3)] sm:inline">— {modeTip}</span>
            {pending.map((p, i) => (
              <span key={`${p.name}-${i}`} className="ms-auto inline-flex items-center gap-1 rounded-full border border-[color:var(--line)] bg-white px-2 py-0.5 text-[11px]">
                📎 {p.name.slice(0, 22)}
                <button
                  type="button"
                  onClick={() => setPending((prev) => prev.filter((_, j) => j !== i))}
                  className="text-red-500 hover:text-red-600"
                  aria-label={`${t.agent.remove} ${p.name}`}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-end gap-2 rounded-3xl border border-[color:var(--line)] bg-white px-2.5 py-2 shadow-sm focus-within:border-[#0f4c46] focus-within:shadow">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.md"
              onChange={onFile}
              className="sr-only"
              aria-label={t.agent.attach}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label={t.agent.attach}
              title={t.agent.attach}
              className="rounded-full p-2.5 text-lg text-gray-500 transition hover:bg-gray-100 hover:text-[#0f4c46]"
            >
              📎
            </button>
            <label className="sr-only" htmlFor="agent-input">{t.agent.placeholder}</label>
            <textarea
              id="agent-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!busy) void send(); }
              }}
              rows={1}
              placeholder={t.agent.placeholder}
              className="max-h-40 min-h-[2.5rem] flex-1 resize-none bg-transparent px-1 py-2 text-sm text-[color:var(--ink)] placeholder:text-[color:var(--ink-3)] focus:outline-none"
            />
            <button
              type="button"
              onClick={toggleMic}
              aria-label={listening ? (ur ? 'Mic band karein' : 'Stop mic') : t.agent.attach}
              aria-pressed={listening}
              className={`rounded-full p-2.5 transition ${listening ? 'bg-red-50 text-red-600' : 'text-gray-500 hover:bg-gray-100 hover:text-[#0f4c46]'}`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </button>
            {busy ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                aria-label={t.agent.stopGen}
                title={t.agent.stopGen}
                className="rounded-full bg-red-500 p-2.5 text-white transition hover:bg-red-600"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void send()}
                aria-label={t.agent.send}
                title={t.agent.send}
                className="rounded-full bg-[#0f4c46] p-2.5 text-white transition hover:bg-[#0b3b36]"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            )}
          </div>

          <p className="mt-1.5 text-center text-[10px] text-[color:var(--ink-3)]">{t.agent.disclaimer}</p>
        </div>
      </div>
      <style jsx global>{`
        .doccard { display: flex; flex-direction: column; gap: 0.5rem; min-width: min(34rem, 62vw); max-width: 100%; }
        .dc-head { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
        .dc-badge { font-size: 10px; font-weight: 800; letter-spacing: 0.08em; background: #0f4c46; color: #fff; padding: 0.15rem 0.55rem; border-radius: 999px; }
        .dc-title { font-size: 12.5px; font-weight: 700; color: #0f4c46; }
        .dc-live { color: #14b8a6; animation: mhblink 1s steps(1) infinite; }
        .dc-paper { background: #fffef9; border: 1px solid #e5ded0; border-radius: 10px; padding: 0.85rem 1rem; font-family: Georgia, 'Times New Roman', serif; font-size: 13px; line-height: 1.65; color: #1f2937; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 22rem; overflow: auto; }
        .mh-slot { background: rgba(245, 158, 11, 0.28); border-radius: 4px; padding: 0 3px; font-weight: 700; color: #92400e; }
        .mh-caret { display: inline-block; margin-left: 1px; animation: mhblink 1s steps(1) infinite; color: #0f4c46; font-weight: 700; }
        @keyframes mhblink { 50% { opacity: 0; } }
        .dc-slots { font-size: 11.5px; font-weight: 700; color: #b45309; background: #fef3c7; border-radius: 8px; padding: 0.3rem 0.55rem; }
        .dc-note { font-size: 11.5px; color: #4b5563; font-style: italic; }
        .dc-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        .dc-btn { font-size: 12px; font-weight: 700; background: #0f4c46; color: #fff; border-radius: 8px; padding: 0.4rem 0.85rem; transition: background 0.15s; }
        .dc-btn:hover { background: #0b3b36; }
        .dc-btn.ghost { background: #fff; color: #0f4c46; border: 1px solid rgba(15, 76, 70, 0.35); }
        .dc-disc { font-size: 10.5px; color: #9ca3af; }
      `}</style>
    </Shell>
  );
}
