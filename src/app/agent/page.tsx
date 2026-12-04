'use client';

// Miras Agent — ChatGPT-grade chat on our theme:
//   welcome screen · visible streamed THINKING · user-chosen thinking mode ·
//   attachments (deep read) · source chips · follow-up chips · graph confirm → /flow.
// Streaming contract: POST /api/agent {stream:true} → SSE status/thinking/answer/done.

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AgentShell } from '@/components/app-shell';
import { Workspace, type WsTab } from '@/components/workspace';
import { ToolCard, type ToolCall } from '@/components/tool-card';
import { StepTracker, DEEP_STEPS, RESEARCH_STEPS } from '@/components/step-tracker';
import { GuidedIntake } from '@/components/guided-intake';
import { CaseRail } from '@/components/case-rail';
import { AGENT_UI } from '@/lib/agent-copy';
import { GuideDraftPanel } from '@/components/guide-draft';
import { useLang } from '@/components/lang';
import { IconBolt, IconLens, IconBook, IconClip, IconRefresh, IconSpark, IconDown, IconMenu, IconWarn, IconEngine, IconClose, IconDraft, IconCase, IconShares } from '@/components/icons';
import { DocCard } from '@/components/doc-card';
import { VoiceMic } from '@/components/voice-mic';
import { loadArtifacts, addArtifact, removeArtifact, loadThreads, pushThread, type Artifact, type Thread } from '@/lib/artifacts';
import { saveCase, loadCase } from '@/lib/case-store';
import { REL_LABELS } from '@/lib/labels';
import type { HeirGraph, ReportOutput } from '@/engine/types';
import { computeShares, ENGINE_VERSION } from '@/engine/faraid';
import { computeSlots, EMPTY_FACTS, type CaseFacts } from '@/lib/case-facts';
import { DEMO_GRAPH, DEMO_FACTS, DEMO_TITLE } from '@/lib/demo-case';
import { detectApplication } from '@/lib/applications';
import sourcesData from '@k/sources.json';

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
  tools?: ToolCall[];
};
type PendingFile = { name: string; mime: string; b64: string };
type ThinkMode = 'quick' | 'deep' | 'research';
type Live = { phase: string; found: number; flow: string | null; thinking: string; answer: string };
/** What /api/agent actually read from this turn — whitelisted fields only (F1/F4/F5/F8). */
type AgentAnalysis = {
  register?: 'en' | 'ur' | 'roman';
  place?: string | null;
  province?: string | null;
  respondent?: string | null;
  intent?: string;
  deaths?: string;
  assetKinds?: string[];
  docs?: string[];
  heirClassGaps?: string[];
  missingQuestion?: { text: string; chips: string[] } | null;
};

const CHAT_KEY = 'mirashaq:agent-chat';
const MODE_KEY = 'mirashaq:think-mode';


/**
 * Client-side pre-read of the user's turn (F1 only). The server does the real
 * analysis; this is used to decide whether the message belongs to the case on
 * screen — never to compute anything. Grammar: district + who is holding it.
 */
const PLACE_WORDS = [
  'faisalabad', 'fsd', 'lahore', 'multan', 'gujranwala', 'sialkot', 'rawalpindi', 'islamabad',
  'peshawar', 'karachi', 'hyderabad', 'quetta', 'bahawalpur', 'sargodha', 'jhang', 'khanewal',
  'okara', 'sahiwal', 'sheikhupura', 'kasur', 'jhelum', 'gujrat', 'mardan', 'swat', 'abbottabad',
  'sukkur', 'larkana', 'nawabshah', 'dera ghazi khan', 'dg khan', 'chakwal', 'attock', 'vehari',
  'toba tek singh', 'chiniot', 'mianwali', 'bhakkar', 'layyah', 'muzaffargarh', 'rahim yar khan'
];
const REL_WORDS: [RegExp, string][] = [
  [/\b(uncle|chacha|taya|mamu|phupha|khaloo)\b/i, 'uncle'],
  [/\b(brother|bhai)\b/i, 'brother'],
  [/\b(cousin|chachera|tayara)\b/i, 'cousin'],
  [/\bhusband|shohar\b/i, 'husband'],
  [/\bwife|biwi\b/i, 'wife']
];
function analyseTurn(text: string): AgentAnalysis {
  const t = text.toLowerCase();
  const place = PLACE_WORDS.find((p) => new RegExp(`\\b${p}\\b`).test(t)) ?? null;
  const respondent = REL_WORDS.find(([re]) => re.test(t))?.[1] ?? null;
  return { place, respondent };
}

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

export default function AgentPage() {
  const router = useRouter();
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  // Phase 6.5B helper: pick the copy for the current language.
  const isUr = lang === 'ur';
  const cA = (x: { en: string; ur: string; roman: string }) =>
    (lang === 'ur' ? x.ur : lang === 'roman' ? x.roman : x.en);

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
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [drawer, setDrawer] = useState<Artifact | null>(null);
  const [sideOpen, setSideOpen] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [micOk, setMicOk] = useState(true);
  const [voiceLang, setVoiceLang] = useState<'auto' | 'ur' | 'roman' | 'en'>('auto');
  // Phase 6.5B — first-run choices, guided intake, advanced-mode disclosure.
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [railCurrent, setRailCurrent] = useState<'facts' | 'shares' | 'process' | 'papers' | undefined>(undefined);
  // Process/Papers light up only when the corresponding pane was really opened (R4).
  const [routeSeen, setRouteSeen] = useState(false);
  // Phase-3 workspace state (plan-agent-workspace §2/§5)
  const [wsOpen, setWsOpen] = useState(false);       // mobile bottom sheet
  const [wsTab, setWsTab] = useState<WsTab>('case');
  const [factsState, setFactsState] = useState<CaseFacts>(EMPTY_FACTS);
  // Phase-4: the case travels to /drafts through localStorage (on-device only).
  // Skip the empty initial state so opening /agent never wipes an existing case.
  useEffect(() => {
    if (factsState.heirs.length > 0 || lastGraph) saveCase(factsState, lastGraph, demoLoaded);
  }, [factsState, lastGraph]);
  // Phase-5: hydrate the case handed over by /hisse (Send to Agent). Runs once
  // on mount AFTER the guarded save above, so an empty open never wipes a case.
  useEffect(() => {
    const stored = loadCase();
    if (stored?.graph && stored.graph.heirs.length > 0) {
      setLastGraph(stored.graph);
      setFactsState((prev) => (prev.heirs.length > 0 ? prev : stored.facts));
    }
    const pendingGraph = sessionStorage.getItem('mirashaq:graph');
    if (pendingGraph && !stored?.graph) {
      try {
        const g = JSON.parse(pendingGraph) as HeirGraph;
        if (g?.heirs?.length) setLastGraph(g);
      } catch { /* corrupt */ }
      sessionStorage.removeItem('mirashaq:graph');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [confirmed, setConfirmed] = useState(false);
  const [sharesOut, setSharesOut] = useState<ReportOutput | null>(null);
  const [engineTool, setEngineTool] = useState<ToolCall | null>(null);
  const [highlightSourceId, setHighlightSourceId] = useState<string | null>(null);
  const [demoLoaded, setDemoLoaded] = useState(false);
  // Phase 6.5C (F1): every case carries its own id; a demo case is marked as such and
  // is never written over a real case without the user saying so.
  const [caseId, setCaseId] = useState<string>('c0');
  const [lastAnalysis, setLastAnalysis] = useState<AgentAnalysis | null>(null);
  const [serverStep, setServerStep] = useState<{ label: string; tab: WsTab; id: string } | null>(null);
  // F1: a turn that belongs to another situation — the user decides, we do not guess.
  const [conflict, setConflict] = useState<{ text: string; analysis: AgentAnalysis } | null>(null);
  // F8: every missing-question we have shown, so the next turn asks a different one.
  const askedRef = useRef<string[]>([]);
  const [draftSeen, setDraftSeen] = useState(false);
  const [lawSeen, setLawSeen] = useState(false);
  const [verifySeen, setVerifySeen] = useState(false);
  const atBottomRef = useRef(true);
  const firstUserRef = useRef('');
  // One Workspace instance only: desktop pane OR mobile sheet (never both in DOM).
  const [isDesktop, setIsDesktop] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setIsDesktop(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<{ start(): void; stop(): void; onresult: unknown; onerror: unknown; onend: unknown } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Phase 6.5B: the first-run screen is a genuine first run — once a case exists or
  // the intake produced a message, the chat (and its next-step button) takes over.
  const showWelcome = msgs.length <= 1 && !busy && !live && !lastGraph && !intakeOpen;

  /* restore conversation + think mode */
  useEffect(() => {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === 'quick' || saved === 'deep' || saved === 'research') setMode(saved);
    } catch { /* default deep */ }
    // Fresh chat every open (plan-agent-application §3): greet anew, no thread restore.
    setMsgs([{ role: 'agent', text: t.agent.greeting }]);
    setArtifacts(loadArtifacts());
    setThreads(loadThreads());
    try {
      const w = window as unknown as Record<string, unknown>;
      setMicOk('SpeechRecognition' in w || 'webkitSpeechRecognition' in w);
    } catch { setMicOk(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(CHAT_KEY, JSON.stringify(msgs.slice(-20))); } catch { /* quota */ }
    // Programmatic auto-scroll (plan-agent-product §3): instant, but never yank
    // the view when the user has scrolled up reading history.
    if (atBottomRef.current) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'auto' });
  }, [msgs, busy, live]);

  function onMsgScroll(e: React.UIEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    const at = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    atBottomRef.current = at;
    setAtBottom(at);
  }

  function jumpLatest() {
    atBottomRef.current = true;
    setAtBottom(true);
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'auto' }));
  }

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
    if (!out.length) { setNotice(lang === 'en' ? 'Only image/PDF/txt up to 2MB.' : lang === 'ur' ? 'صرف image/PDF/txt (≤2MB) چلیں۔' : 'Sirf image/PDF/txt (≤2MB) chalein.'); return; }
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
  function langChain(): string[] {
    // Explicit BCP-47 chain with fallbacks (MDN: language-not-supported is common
    // for ur-PK / en-PK — step down instead of dying).
    if (lang === 'ur') return ['ur-PK', 'ur-IN', 'ur'];
    if (lang === 'roman') return ['ur-PK', 'ur-IN', 'ur', 'en-PK', 'en-GB', 'en-US', 'en'];
    return ['en-PK', 'en-GB', 'en-US', 'en'];
  }

  function toggleMic() {
    if (!micOk) { setNotice(t.agent.micUnsupported); return; }
    if (listening) { try { recRef.current?.stop(); } catch { /* noop */ } return; }
    startMic(langChain());
  }

  function startMic(chain: string[]) {
    type SR = {
      lang: string; interimResults: boolean; maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
      onerror: ((e: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start(): void; stop(): void;
    };
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor || chain.length === 0) {
      setNotice(chain.length === 0 ? t.agent.micGeneric : t.agent.micUnsupported);
      setListening(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = chain[0];
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const r = e.results?.[0]?.[0];
      if (r?.transcript) setInput((v) => (v ? v + ' ' : '') + r.transcript);
      setNotice('');
    };
    rec.onerror = (e) => {
      const code = e?.error ?? '';
      if (code === 'language-not-supported' || code === 'language-unavailable') {
        const rest = chain.slice(1);
        if (rest.length > 0) { try { rec.stop(); } catch { /* noop */ } startMic(rest); return; }
        setNotice(t.agent.micGeneric);
        return;
      }
      setNotice(
        code === 'not-allowed' || code === 'service-not-allowed' ? t.agent.micPermission
        : code === 'no-speech' ? t.agent.micNoSpeech
        : code === 'network' ? t.agent.micNetwork
        : t.agent.micGeneric
      );
    };
    rec.onend = () => setListening(false);
    try {
      rec.start();
      setListening(true);
      recRef.current = rec;
    } catch {
      setNotice(t.agent.micGeneric);
      setListening(false);
    }
  }

  /* ————— graph summary card ————— */
  function summaryFor(g: HeirGraph): string {
    const heirLine = g.heirs
      .filter((h) => h.alive)
      .map((h) => `${relName(h.rel, ur)}${h.count > 1 ? ` ×${h.count}` : ''}`)
      .join(', ');
    const genderLine = lang === 'ur'
      ? (g.marhum.gender === 'M' ? 'مرحوم (مرد)' : 'مرحومہ (عورت)')
      : lang === 'roman'
        ? (g.marhum.gender === 'M' ? 'Marhum (mard)' : 'Marhuma (aurat)')
        : (g.marhum.gender === 'M' ? 'Marhum (male)' : 'Marhuma (female)');
    const heirsLabel = lang === 'ur' ? 'ورثہ' : lang === 'roman' ? 'Waris' : 'Heirs';
    const areaLabel = lang === 'ur' ? 'علاقہ' : lang === 'roman' ? 'Ilaqa' : 'Area';
    return `${t.agent.summaryHead}\n• ${genderLine}\n• ${heirsLabel}: ${heirLine || '—'}\n• ${areaLabel}: ${g.jurisdiction}`;
  }

  function confirmGraph() {
    if (!lastGraph) return;
    sessionStorage.setItem('mirashaq:pending', JSON.stringify(lastGraph));
    router.push('/hisse');
  }

  /* ————— Phase-3 workspace wiring ————— */
  // Facts edits (dates/province/claims/heirs/asset values) re-lock the confirm gate.
  const setFacts = useCallback((patch: Partial<CaseFacts>) => {
    setFactsState((prev) => ({ ...prev, ...patch }));
    setConfirmed(false);
    const prov = patch.deceased?.province;
    if (prov === 'ICT' || prov === 'PUNJAB' || prov === 'SINDH' || prov === 'KPK') {
      setLastGraph((g) => (g && g.jurisdiction !== prov ? { ...g, jurisdiction: prov } : g));
    }
  }, []);

  const updateGraph = useCallback((g: HeirGraph) => {
    setLastGraph(g);
    setConfirmed(false);
  }, []);

  // Real engine run whenever the graph changes (R4 — same computeShares the flow page uses).
  useEffect(() => {
    if (!lastGraph) {
      setSharesOut(null);
      setEngineTool(null);
      return;
    }
    try {
      const out = computeShares(lastGraph);
      setSharesOut(out);
      const sum = out.shares
        .filter((s) => !s.blocked && s.fraction)
        .reduce((a, s) => a + (s.fraction ? s.fraction.n / s.fraction.d : 0), 0);
      const sumLabel = Math.abs(sum - 1) < 1e-9 ? '1' : sum.toFixed(3);
      setEngineTool({ name: 'faraid_engine.compute', detail: `${lastGraph.heirs.length} heirs, Σ=${sumLabel}`, ok: true });
      setVerifySeen(Math.abs(sum - 1) < 1e-9);
    } catch {
      setSharesOut(null);
      setEngineTool(null);
    }
  }, [lastGraph]);

  // Derived case facts: editable fields + graph-driven heirs/assets (what slots count).
  const facts: CaseFacts = useMemo(() => ({
    ...factsState,
    heirs: lastGraph
      ? lastGraph.heirs.map((h) => ({ rel: h.rel, count: h.count, alive: h.alive }))
      : factsState.heirs,
    assets: lastGraph
      ? lastGraph.assets.map((a) => ({ type: a.type, value: a.valuePkr, location: a.note }))
      : factsState.assets
  }), [factsState, lastGraph]);
  const slots = useMemo(() => computeSlots(facts), [facts]);
  const caseTitle = demoLoaded
    ? `${cA(AGENT_UI.demoBadge)} · ${DEMO_TITLE[lang === 'ur' ? 'ur' : lang === 'roman' ? 'roman' : 'en']}`
    : facts.deceased.name || titleFromAnalysis(lastAnalysis) || t.ws.caseNew;

  /** F8: fold the server's whitelisted analysis into the case slots (fill-only). */
  const applyAnalysisToFacts = useCallback((a: AgentAnalysis) => {
    setFactsState((prev) => {
      const next: CaseFacts = { ...prev, deceased: { ...prev.deceased } };
      if (a.place && !next.deceased.name) next.deceased.name = titleFromAnalysis(a) || next.deceased.name;
      if (a.province && !next.deceased.province) next.deceased.province = a.province;
      if (a.respondent && !next.dispute) {
        next.dispute = `${a.respondent} holding the property`;
      }
      if ((a.assetKinds?.length ?? 0) > 0 && next.assets.length === 0) {
        next.assets = (a.assetKinds ?? []).slice(0, 4).map((type) => ({ type }));
      }
      if ((a.docs?.length ?? 0) > 0 && (next.documents_held?.length ?? 0) === 0) {
        next.documents_held = (a.docs ?? []).filter((d) => d !== 'unspecified_proof').slice(0, 4);
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** F1: a fresh case object — everything case-scoped starts empty, never inherited. */
  function freshCase(id: string) {
    setCaseId(id);
    setLastGraph(null);
    setSharesOut(null);
    setEngineTool(null);
    setFactsState(EMPTY_FACTS);
    setConfirmed(false);
    setDraftSeen(false);
    setLawSeen(false);
    setVerifySeen(false);
    setRouteSeen(false);
    setDraftDoc(false);
    setLastAnalysis(null);
    setServerStep(null);
    setRailCurrent(undefined);
    setDemoLoaded(false);
  }

  /** Case title from what the user actually said (place + relation), else the neutral label. */
  function titleFromAnalysis(a: AgentAnalysis | null): string {
    if (!a) return '';
    const place = a.place ? a.place.replace(/\b\w/g, (m) => m.toUpperCase()) : '';
    const rel = a.respondent ?? '';
    if (place && rel) return `${place} — ${rel}`;
    if (place) return place;
    return '';
  }

  /**
   * F1 — case isolation on every turn.
   *  · demo case loaded → a real message starts a NEW case, the demo is dropped, toast shown
   *  · a real case exists and this message is a different situation (other district / other
   *    respondent) → ask: start a new case, or add to the current one
   */
  function isolateTurn(text: string): 'ok' | 'ok-new' | 'asked-new' {
    const a = analyseTurn(text);
    if (demoLoaded) {
      freshCase(`c${Date.now().toString(36)}`);
      return 'ok-new';
    }
    const cur = factsState.deceased.province ?? lastGraph?.jurisdiction ?? null;
    const curPlace = (factsState.deceased as { place?: string }).place ?? null;
    const curRel = (factsState.dispute ?? null) as string | null;
    const different =
      (!!a.place && !!curPlace && a.place !== curPlace) ||
      (!!a.respondent && !!curRel && a.respondent !== curRel);
    if (different && (lastGraph || factsState.heirs.length > 0)) {
      setConflict({ text, analysis: a });
      return 'asked-new';
    }
    return 'ok';
  }

  /** "Load demo case" — instant, fully offline (R5). */
  function loadDemo() {
    const out = computeShares(DEMO_GRAPH);
    const sum = out.shares
      .filter((s) => !s.blocked && s.fraction)
      .reduce((a, s) => a + (s.fraction ? s.fraction.n / s.fraction.d : 0), 0);
    const sumLabel = Math.abs(sum - 1) < 1e-9 ? '1' : sum.toFixed(3);
    const tool: ToolCall = { name: 'faraid_engine.compute', detail: `${DEMO_GRAPH.heirs.length} heirs, Σ=${sumLabel}`, ok: true };
    setLastGraph(DEMO_GRAPH);
    setFactsState(DEMO_FACTS);
    setSharesOut(out);
    setEngineTool(tool);
    setVerifySeen(Math.abs(sum - 1) < 1e-9);
    setConfirmed(false);
    setDraftSeen(false);
    setDemoLoaded(true);
    setWsTab('shares');
    setWsOpen(true);
    addMsg({ role: 'agent', text: t.ws.demoLoaded, tools: [tool] });
  }

  /* ————— Phase 6.5B: guided intake + intents ————— */
  // The intake hands over a graph the user assembled by tapping; shares come from
  // the same computeShares the calculator uses (never from the model).
  function onIntakeComplete({ graph }: { graph: HeirGraph }) {
    setIntakeOpen(false);
    let out: ReportOutput | null = null;
    try { out = computeShares(graph); } catch { out = null; }
    setLastGraph(graph);
    setSharesOut(out);
    setConfirmed(false);
    setDemoLoaded(false);
    setRailCurrent('shares');
    setWsTab('shares');
    setWsOpen(true);
    const heirs = graph.heirs.reduce((a, h) => a + h.count, 0);
    const sum = out
      ? out.shares.filter((r) => !r.blocked && r.fraction).reduce((a, r) => a + (r.fraction ? r.fraction.n / r.fraction.d : 0), 0)
      : 0;
    const tool: ToolCall = {
      name: 'faraid_engine.compute',
      detail: `${graph.heirs.length} heirs, Σ=${Math.abs(sum - 1) < 1e-9 ? '1' : sum.toFixed(3)}`,
      ok: Math.abs(sum - 1) < 1e-9
    };
    setEngineTool(tool);
    addMsg({
      role: 'agent',
      kind: 'summary',
      text: summaryFor(graph),
      tools: [tool]
    });
    setNotice(lang === 'en'
      ? `Noted: ${heirs} heir${heirs === 1 ? '' : 's'} across ${graph.assets.length} asset${graph.assets.length === 1 ? '' : 's'}. Shares below.`
      : lang === 'ur'
        ? `${heirs} وارث، ${graph.assets.length} جائیداد — حصے نیچے ہیں۔`
        : `${heirs} waris, ${graph.assets.length} jaidad — hisse neeche hain.`);
  }

  function startIntake() {
    setIntakeOpen(true);
    setRailCurrent('facts');
    setMsgs([]);
  }

  // /agent?intent=… deep links from the homepage situation cards.
  useEffect(() => {
    const intent = new URLSearchParams(window.location.search).get('intent');
    if (!intent) return;
    if (intent === 'guided') { setIntakeOpen(true); setRailCurrent('facts'); setMsgs([]); return; }
    if (intent === 'get_share' || intent === 'challenge_transfer' || intent === 'papers') {
      const ask: Record<string, Record<'en' | 'ur' | 'roman', string>> = {
        get_share: {
          en: 'A relative is holding the whole estate and will not divide it. What are my first steps to claim my share?',
          ur: 'ایک رشتہ دار پوری جائیداد روکے بیٹھا ہے اور تقسیم نہیں کرتا۔ اپنا حصہ لینے کے لیے پہلے قدم کیا ہیں؟',
          roman: 'Aik rishtedar poori jaidad rokay baitha hai aur taqseem nahi karta. Apna hissa lene ke liye pehle qadam kya hain?'
        },
        challenge_transfer: {
          en: 'Property was sold or gifted without all the heirs agreeing. Can that transfer be challenged, and how?',
          ur: 'جائیداد سب وارثوں کی رضامندی کے بغیر بیچی یا ہبہ کی گئی۔ کیا یہ منتقلی چیلنج ہو سکتی ہے اور کیسے؟',
          roman: 'Jaidad sab warison ki razamandi ke baghair bechi ya hiba ki gayi. Kya yeh muntaqili challenge ho sakti hai aur kaise?'
        },
        papers: {
          en: 'Which papers do I need to claim my share, and which office do I go to first?',
          ur: 'اپنا حصہ لینے کے لیے کون سے کاغذات چاہیے، اور سب سے پہلے کس دفتر جانا ہے؟',
          roman: 'Apna hissa lene ke liye kaun se kaghazat chahiye, aur sab se pehle kis daftar jana hai?'
        }
      };
      const q = ask[intent]?.[lang as 'en' | 'ur' | 'roman'] ?? ask[intent]?.en;
      if (q) { setInput(q); setRailCurrent('facts'); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openSource(id: string) {
    setHighlightSourceId(id);
    setWsTab('sources');
    setWsOpen(true);
  }

  function srcIndex(id: string): number {
    return (sourcesData as { sources: { id: string }[] }).sources.findIndex((s) => s.id === id) + 1;
  }

  /** Draft CTA in the gate — sends a real draft request (only reachable when confirmed). */
  function generateDraft() {
    if (!confirmed) { setNotice(t.ws.gateBlock); return; }
    const dispute = (facts.dispute ?? '').toLowerCase();
    const msg = /partition|تقسیم/.test(dispute)
      ? 'Draft a partition demand notice for my case'
      : 'Draft a legal notice for my case';
    void send(msg);
  }

  function newChat() {
    abortRef.current?.abort();
    if (firstUserRef.current) setThreads((prev) => pushThread(prev, firstUserRef.current, msgs));
    firstUserRef.current = '';
    setMsgs([{ role: 'agent', text: t.agent.greeting }]);
    setLastGraph(null);
    setLive(null);
    setBusy(false);
    setDraftDoc(false);
    setPending([]);
    setNotice('');
    setFactsState(EMPTY_FACTS);
    setConfirmed(false);
    setSharesOut(null);
    setEngineTool(null);
    setDemoLoaded(false);
    setDraftSeen(false);
    setLawSeen(false);
    setVerifySeen(false);
    setWsTab('case');
    setRouteSeen(false);
    setRailCurrent(undefined);
    try { sessionStorage.removeItem(CHAT_KEY); } catch { /* ignore */ }
  }

  /* ————— send (streaming) ————— */
  async function send(custom?: string) {
    const text = (custom ?? input).trim();
    // F1: never let an answer land on somebody else's case (demo or a different dispute).
    const iso = text ? isolateTurn(text) : 'ok';
    if (iso === 'asked-new') return;
    if (!firstUserRef.current && text) firstUserRef.current = text.slice(0, 60);
    const inlined = pending.filter((p) => p.mime === 'text/inlined').map((p) => p.b64).join('\n---\n');
    const files = pending.filter((p) => p.mime !== 'text/inlined');
    if (!text && !inlined && files.length === 0) return;

    // Phase-3 confirm gate: no draft leaves the client until facts are ticked (R4/§5).
    if (!confirmed && detectApplication(text)) {
      setWsTab('drafts');
      setWsOpen(true);
      setNotice(t.ws.gateBlock);
      return;
    }

    const display = [text, inlined ? `[${pending.find((p) => p.mime === 'text/inlined')?.name ?? 'file'}]` : '']
      .filter(Boolean).join('\n');
    addMsg({ role: 'user', text: display, files: files.length || inlined ? pending.map((p) => p.name) : undefined });
    setThreads((prev) => pushThread(prev, firstUserRef.current, [...msgs, { role: 'user', text: display }]));
    setInput('');
    setPending([]);
    setNotice('');
    // F1: the case panel must never show the PREVIOUS case's graph while this turn runs
    // (or after it, when this turn is a question and not a new graph).
    setLastGraph(null);
    setSharesOut(null);
    setEngineTool(null);
    // the toast about leaving the demo case must survive the per-turn notice reset
    if (iso === 'ok-new') setNotice(cA(AGENT_UI.newCaseStarted));
    setBusy(true);
    setDraftDoc(false);
    setServerStep(null);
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

    // Streamed text tracked in closure locals — React updaters may run later
    // than the `finalMsg` check (R4: citations/tools must never be lost).
    let streamedAnswer = '';
    let streamedThinking = '';

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // slot intake: real known/missing counts so the agent asks only for gaps (§5)
        body: JSON.stringify({
          messages: history, locale: lang, mode, files: payload, stream: true,
          slots: { known: slots.known, missing: slots.missing },
          // F8: relatives we already know, so the agent asks only for what is new
          knownRels: factsState.heirs.map((h) => h.rel),
          // F8: questions already asked — the agent must move to the next missing fact
          answeredQuestions: askedRef.current.slice(-8)
        }),
        signal: ctrl.signal
      });

      if (res.status === 429) {
        addMsg({ role: 'agent', kind: 'error', text: lang === 'en' ? 'Too many messages — wait a minute and send again.' : lang === 'ur' ? 'بہت سوال — 1 منٹ رک کر دوبارہ بھیجیں۔' : 'Bohat sawal — 1 minute ruk kar dobara bhejein.' });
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
            streamedThinking += String(ev.delta ?? '');
            setLive((L) => L && { ...L, thinking: L.thinking + String(ev.delta ?? '') });
          } else if (ev.type === 'answer') {
            streamedAnswer += String(ev.delta ?? '');
            setLive((L) => L && { ...L, answer: L.answer + String(ev.delta ?? '') });
          } else if (ev.type === 'error') {
            sawError = true;
          } else if (ev.type === 'done') {
            const kind = String(ev.kind ?? 'reply');
            const fileRead = ev.fileRead as 'none' | 'ok' | 'failed' | undefined;
            const extracted = ev.extracted as string | undefined;
            const tools = Array.isArray(ev.tools) ? (ev.tools as ToolCall[]) : [];
            if (tools.some((tl) => tl.name === 'law_check')) setLawSeen(true);
            if (fileRead === 'failed') addMsg({ role: 'agent', kind: 'error', text: t.agent.fileFail });
            else if (fileRead === 'ok' && extracted) addMsg({ role: 'agent', text: `${t.agent.fileOk}\n\n${extracted.slice(0, 600)}` });

            // F2/F6: the server's single next step + its analysis drive the rail and the button.
            const evAnalysis = (ev.analysis as AgentAnalysis | undefined) ?? null;
            if (evAnalysis) {
              setLastAnalysis(evAnalysis);
              const q = evAnalysis.missingQuestion?.text;
              if (q && !askedRef.current.includes(q)) askedRef.current = [...askedRef.current, q].slice(-8);
              // F8: bank the slots the agent actually read this turn (never overwrite
              // something the user typed, never invent a value that is not in the text).
              applyAnalysisToFacts(evAnalysis);
            }
            const evStep = ev.nextStep as { id: string; label: string; tab: WsTab } | undefined;
            setServerStep(evStep ? { id: evStep.id, label: evStep.label, tab: evStep.tab } : null);

            if (kind === 'graph' && ev.graph) {
              const g = ev.graph as HeirGraph;
              setLastGraph(g);
              // (F2) the answer the server composed comes WITH the graph — the reply is
              // a normal reply bubble (so sources, chips and ONE next step attach to it).
              // The graph itself is shown by the case panel, not instead of the answer.
              // (no toast here — the answer bubble already carries the facts line)
              finalMsg = {
                role: 'agent',
                kind: 'reply',
                text: (streamedAnswer.trim() || (ev.reply as string) || summaryFor(g)),
                tools,
                sources: ev.sources as Msg['sources'],
                followUps: ev.followUps as string[] | undefined
              };
            } else if (kind === 'draft' && ev.draft) {
              const d = ev.draft as DraftMeta;
              setDraftSeen(true);
              finalMsg = {
                role: 'agent',
                kind: 'draft',
                text: d.body ?? '',
                draft: d,
                followUps: ev.followUps as string[] | undefined,
                tools,
                sources: ev.sources as Msg['sources']
              };
            } else {
              const answer = streamedAnswer.trim();
              finalMsg = {
                role: 'agent',
                kind: 'reply',
                text: answer || (ev.reply as string) || t.agent.fallbackGuided,
                thinking: streamedThinking.trim() || undefined,
                sources: ev.sources as Msg['sources'],
                followUps: ev.followUps as string[] | undefined,
                tools
              };
            }
          }
        }
      }

      if (finalMsg) {
        addMsg(finalMsg);
        if (finalMsg.kind === 'draft' && finalMsg.draft) {
          setArtifacts((prev) => addArtifact(prev, { title: finalMsg!.draft!.title, kind: 'draft', body: finalMsg!.text, caseId, demo: demoLoaded }));
          setNotice(t.agent.artifactSaved);
        }
      }
      else if (sawError) addMsg({ role: 'agent', kind: 'error', text: t.agent.fallbackGuided });
      else {
        // stream ended without done — keep whatever streamed
        if (streamedAnswer.trim()) {
          addMsg({ role: 'agent', kind: 'reply', text: streamedAnswer, thinking: streamedThinking || undefined });
        } else {
          addMsg({ role: 'agent', kind: 'error', text: t.agent.fallbackGuided });
        }
      }
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') {
        if (streamedAnswer.trim()) {
          addMsg({ role: 'agent', kind: 'reply', text: streamedAnswer, thinking: streamedThinking || undefined });
        }
      } else {
        addMsg({ role: 'agent', kind: 'error', text: t.agent.fallbackGuided });
      }
    } finally {
      finish();
    }
  }

  /* ————— Phase 6.5B: rail state + one suggested next step per answer ————— */
  // Every flag below comes from real state, never from optimism (R4).
  const railDone = useMemo<Partial<Record<'facts' | 'shares' | 'process' | 'papers', boolean>>>(() => {
    const sharesOk = !!sharesOut && (() => {
      try {
        const sum = sharesOut.shares
          .filter((r) => !r.blocked && r.fraction)
          .reduce((a, r) => a + (r.fraction ? r.fraction.n / r.fraction.d : 0), 0);
        return Math.abs(sum - 1) < 1e-9;
      } catch { return false; }
    })();
    return {
      facts: !!lastGraph,
      shares: sharesOk,
      process: sharesOk && routeSeen,
      papers: draftSeen || artifacts.some((a) => a.kind === 'draft')
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastGraph, sharesOut, routeSeen, draftSeen, artifacts]);

  /** The single next step offered under an agent reply (G3). */
  function nextStep(): { label: string; tab: WsTab; testId: string } | null {
    // The server answered this turn with one step derived from its own analysis of the
    // user's words (F2c) — use it instead of guessing from the rail.
    if (serverStep) return { label: serverStep.label, tab: serverStep.tab, testId: `next-${serverStep.id}` };
    if (!lastGraph) return { label: cA(AGENT_UI.choiceGuided), tab: 'case', testId: 'next-guided' };
    if (!railDone.shares) return { label: cA(AGENT_UI.nextShares), tab: 'shares', testId: 'next-shares' };
    if (!railDone.process) return { label: cA(AGENT_UI.nextProcess), tab: 'route', testId: 'next-process' };
    if (!railDone.papers) return { label: cA(AGENT_UI.nextPapers), tab: 'drafts', testId: 'next-papers' };
    return { label: cA(AGENT_UI.nextDraft), tab: 'drafts', testId: 'next-drafts' };
  }

  const modeBtn = (m: ThinkMode, icon: ReactNode, label: string, tip: string) => (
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
      <span className="inline-flex items-center gap-1">{icon}{label}</span>
    </button>
  );

  // Phase 6.5B: plain words in the UI (Fast answer / Full case / Write a guide).
  // The internal ids stay quick/deep/research so the API contract is untouched.
  const modeLabel = mode === 'quick' ? cA(AGENT_UI.modeFast) : mode === 'research' ? cA(AGENT_UI.modeWrite) : cA(AGENT_UI.modeFull);
  const modeTip = mode === 'quick' ? cA(AGENT_UI.modeFastTip) : mode === 'research' ? cA(AGENT_UI.modeWriteTip) : cA(AGENT_UI.modeFullTip);

  const sidebar = (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-3">
      <button
        type="button"
        onClick={newChat}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0f4c46] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0b3b36]"
      >
        <IconRefresh width={14} height={14} /> {t.agent.newChat}
      </button>

      <section>
        <h2 className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{t.agent.chats}</h2>
        <div className="space-y-0.5">
          {threads.length === 0 && <p className="px-1 text-[11px] text-[color:var(--ink-3)]">—</p>}
          {threads.map((th) => (
            <button
              key={th.id}
              type="button"
              onClick={() => {
                setMsgs(th.msgs as Msg[]);
                firstUserRef.current = th.title;
                setSideOpen(false);
                atBottomRef.current = true;
                setAtBottom(true);
              }}
              className="block w-full truncate rounded-lg px-2 py-1.5 text-start text-xs text-[color:var(--ink-2)] transition hover:bg-[color:var(--brand-paper)]"
            >
              {th.title}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{t.agent.artifacts}</h2>
        {artifacts.length === 0 ? (
          <p className="px-1 text-[11px] leading-relaxed text-[color:var(--ink-3)]">{t.agent.artifactEmpty}</p>
        ) : (
          <div className="space-y-0.5">
            {artifacts.map((a) => (
              <div key={a.id} className="group flex items-center gap-1 rounded-lg px-1 transition hover:bg-[color:var(--brand-paper)]">
                <button
                  type="button"
                  onClick={() => { setDrawer(a); setSideOpen(false); }}
                  className="min-w-0 flex-1 truncate rounded-lg px-1 py-1.5 text-start text-xs text-[color:var(--ink-2)]"
                >
                  <span className="me-1 rounded bg-[#0f4c46]/10 px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#0f766e]">
                    {a.kind === 'draft' ? t.agent.draftBadge : 'DOC'}
                  </span>
                  {a.title}
                </button>
                <button
                  type="button"
                  aria-label={t.agent.artifactDelete}
                  onClick={() => setArtifacts((prev) => removeArtifact(prev, a.id))}
                  className="hidden shrink-0 rounded p-1 text-[color:var(--ink-3)] transition hover:text-red-600 group-hover:block"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-1 px-1 text-[10px] font-bold uppercase tracking-wide text-[color:var(--ink-3)]">{t.agent.resources}</h2>
        <nav className="space-y-0.5">
          {([['/laws', t.shell.laws], ['/sources', t.shell.sources], ['/rights', t.shell.rights], ['/guides', t.shell.guides], ['/disclaimer', t.shell.c1]] as const).map(([href, label]) => (
            <Link key={href} href={href} className="block rounded-lg px-2 py-1.5 text-xs text-[color:var(--ink-2)] transition hover:bg-[color:var(--brand-paper)]">
              {label}
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );

  return (
    <AgentShell
      caseTitle={caseTitle}
      engineVersion={ENGINE_VERSION}
      onToggleWorkspace={() => setWsOpen((v) => !v)}
      workspaceOpen={wsOpen}
    >
      <div className="flex h-full w-full">
        <aside className="hidden w-60 shrink-0 border-e border-[color:var(--line)] bg-white lg:block">
          {sidebar}
        </aside>
        {sideOpen && (
          <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setSideOpen(false)} aria-hidden />
        )}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 border-e border-[color:var(--line)] bg-white shadow-xl transition-transform lg:hidden ${sideOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          {sidebar}
        </aside>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className="relative flex min-w-0 flex-1 flex-col"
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
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSideOpen((v) => !v)}
              aria-label={t.agent.chats}
              className="rounded-full border border-[color:var(--line)] bg-white p-2 text-[color:var(--brand-navy)] transition hover:border-[#0f4c46] lg:hidden"
            >
              <IconMenu />
            </button>
            <button
              type="button"
              onClick={newChat}
              className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-[color:var(--brand-navy)] transition hover:border-[#0f4c46]"
            >
              <IconRefresh width={14} height={14} /> {t.agent.newChat}
            </button>
          </div>
        </header>

        {/* Phase 6.5B — persistent case rail: Facts → Shares → Process → Papers */}
        <CaseRail
          done={railDone}
          current={railCurrent}
          onOpen={(tab) => {
            setWsTab(tab);
            setWsOpen(true);
            if (tab === 'route') setRouteSeen(true);
          }}
        />

        {/* messages / welcome */}
        <div ref={scrollRef} onScroll={onMsgScroll} className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {intakeOpen && (
            <div className="mx-auto mb-4 max-w-xl">
              <GuidedIntake onComplete={onIntakeComplete} onCancel={() => setIntakeOpen(false)} />
            </div>
          )}
          {showWelcome ? (
            <div className="mx-auto flex max-w-xl flex-col items-center pt-4 text-center sm:pt-8">
              <Image src="/icon-192.png" alt="" width={60} height={60} className="h-14 w-14 rounded-2xl shadow-lg" />
              <h1 className="mt-3 text-xl font-bold tracking-tight text-[color:var(--brand-navy)] sm:text-2xl">{cA(AGENT_UI.firstRunTitle)}</h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[color:var(--ink-2)]">{cA(AGENT_UI.firstRunSub)}</p>

              {/* Phase 6.5B first run: three big choices, never a blank chat. */}
              <div className="mt-5 grid w-full gap-2" data-testid="first-run-choices">
                <button
                  type="button"
                  data-testid="first-run-guided"
                  onClick={() => startIntake()}
                  className="flex items-center gap-3 rounded-2xl border-2 border-[#0f4c46] bg-[#0f4c46] px-4 py-3.5 text-start text-white shadow-sm transition hover:bg-[#0b3b36]"
                >
                  <IconCase width={20} height={20} />
                  <span className="min-w-0">
                    <span className={`block text-[15px] font-bold ${isUr ? 'nastaliq' : ''}`}>{cA(AGENT_UI.choiceGuided)}</span>
                    <span className={`block text-[11.5px] text-white/80 ${isUr ? 'nastaliq' : ''}`}>{cA(AGENT_UI.choiceGuidedSub)}</span>
                  </span>
                </button>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    data-testid="first-run-calc"
                    onClick={() => router.push('/hisse')}
                    className="flex items-center gap-2.5 rounded-2xl border border-[color:var(--line)] bg-white px-4 py-3 text-start shadow-sm transition hover:border-[#0f4c46]"
                  >
                    <IconShares width={18} height={18} />
                    <span className="min-w-0">
                      <span className={`block text-[14px] font-bold text-[color:var(--brand-navy)] ${isUr ? 'nastaliq' : ''}`}>{cA(AGENT_UI.choiceCalc)}</span>
                      <span className={`block text-[11px] text-[color:var(--ink-3)] ${isUr ? 'nastaliq' : ''}`}>{cA(AGENT_UI.choiceCalcSub)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="demo-btn-welcome"
                    onClick={() => { if (!busy) { loadDemo(); setRailCurrent('shares'); } }}
                    className="flex items-center gap-2.5 rounded-2xl border border-[color:var(--line)] bg-white px-4 py-3 text-start shadow-sm transition hover:border-[#0f4c46]"
                  >
                    <IconEngine width={18} height={18} />
                    <span className="min-w-0">
                      <span className={`block text-[14px] font-bold text-[color:var(--brand-navy)] ${isUr ? 'nastaliq' : ''}`}>{cA(AGENT_UI.choiceDemo)}</span>
                      <span className={`block text-[11px] text-[color:var(--ink-3)] ${isUr ? 'nastaliq' : ''}`}>{cA(AGENT_UI.choiceDemoSub)}</span>
                    </span>
                  </button>
                </div>
              </div>

              <p className={`mt-5 w-full text-start text-[11px] font-bold uppercase tracking-wide text-[color:var(--ink-3)] ${isUr ? 'nastaliq' : ''}`}>
                {cA(AGENT_UI.examplesTitle)}
              </p>
              <div className="mt-2 grid w-full gap-2 sm:grid-cols-2">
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

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px]">
                <button
                  type="button"
                  data-testid="ask-draft"
                  onClick={() => router.push('/drafts')}
                  className="font-semibold text-[#0f4c46] underline underline-offset-2"
                >
                  {t.drafts.askAgent}
                </button>
                <Link href="/laws" className="font-semibold text-[#0f4c46] underline underline-offset-2">
                  {t.agent.browseLaws}
                </Link>
              </div>

              <p className="mt-4 text-[11px] text-[color:var(--ink-3)]">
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
                        <p className="mb-1 inline-flex items-center gap-1 text-xs opacity-70"><IconClip width={12} height={12} /> {m.files.join(', ')}</p>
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
                            <IconSpark width={11} height={11} /> {t.agent.thinking}
                          </summary>
                          <p className="mt-1 leading-relaxed">{m.thinking}</p>
                        </details>
                      )}

                      {/* Phase-3 tool cards — real engine/law/draft calls only (R4) */}
                      {m.role === 'agent' && !!m.tools?.length && (
                        <div className="mb-2 flex flex-col gap-1.5" data-testid="tool-cards">
                          {m.tools.map((tl, ti) => <ToolCard key={`${tl.name}-${ti}`} tool={tl} />)}
                        </div>
                      )}

                      {m.kind === 'reply' ? <div className="space-y-1">{renderMd(m.text)}</div> : m.text}

                      {/* Unsourced answers carry an amber UNVERIFIED badge (§4) */}
                      {m.role === 'agent' && m.kind === 'reply' && !m.sources?.length && (
                        <span
                          data-testid="unverified-badge"
                          className="mt-2 inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800"
                        >
                          <IconWarn width={10} height={10} />
                          {t.ws.unverified}
                        </span>
                      )}

                      {m.role === 'agent' && !!m.sources?.length && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {m.sources.map((s) => {
                            const n = srcIndex(s.id);
                            return (
                              <button
                                key={s.id}
                                type="button"
                                data-testid={`cite-${s.id}`}
                                onClick={() => openSource(s.id)}
                                title={`${s.title} — ${s.url}`}
                                className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#0f4c46]/25 bg-[#0f4c46]/5 px-2 py-0.5 text-[10px] font-medium text-[#0f4c46] hover:border-[#0f4c46]"
                              >
                                {n > 0 && <span className="font-mono font-bold">[S{n}]</span>}
                                <span className="truncate">{s.title.slice(0, 40)}{s.title.length > 40 ? '…' : ''}</span>
                              </button>
                            );
                          })}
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
                          <Link
                            href="/hisse"
                            className="rounded-lg border border-[#0f4c46]/40 px-3 py-2 text-xs font-medium text-[#0f4c46] hover:bg-white"
                          >
                            {t.agent.editCta}
                          </Link>
                        </div>
                      )}

                      {/* F8: the single most important missing fact, with tap chips. */}
                      {m.role === 'agent' && i === msgs.length - 1 && !busy && !live
                        && lastAnalysis?.missingQuestion?.chips?.length ? (
                        <div className="mt-2.5" data-testid="missing-chips">
                          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#0f766e]">
                            {cA(AGENT_UI.askThis)}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {lastAnalysis.missingQuestion.chips.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                data-testid="missing-chip"
                                onClick={() => send(chip)}
                                className="rounded-full border border-[#0f4c46]/40 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0f4c46] transition hover:bg-[#e6f2f1]"
                              >
                                {chip}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {/* G3: every agent reply ends with exactly ONE suggested next step.
                          It walks the rail: facts → shares → process → papers. */}
                      {m.role === 'agent' && i === msgs.length - 1 && !busy && !live && nextStep() && (
                        <div className="mt-2.5" data-testid="reply-next">
                          <button
                            type="button"
                            data-testid={nextStep()!.testId}
                            onClick={() => {
                              const n = nextStep();
                              if (!n) return;
                              if (n.tab === 'case' && !lastGraph) { startIntake(); return; }
                              setWsTab(n.tab);
                              setWsOpen(true);
                              if (n.tab === 'route') setRouteSeen(true);
                              setRailCurrent(n.tab === 'case' ? 'facts' : n.tab === 'shares' ? 'shares' : n.tab === 'route' ? 'process' : 'papers');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0f4c46] bg-[#e6f2f1] px-3 py-1.5 text-[12px] font-bold text-[#0f4c46] transition hover:bg-[#d3e8e5]"
                          >
                            {nextStep()!.label} <span aria-hidden="true">→</span>
                          </button>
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

        {!atBottom && !showWelcome && (
          <button
            type="button"
            onClick={jumpLatest}
            className="absolute bottom-36 right-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-[#0f4c46]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#0f4c46] shadow-lg transition hover:bg-teal-50"
          >
            <IconDown width={14} height={14} /> {t.agent.latestPill}
          </button>
        )}

        {/* F1 — the user decides whether this is a new case; we never silently merge. */}
        {conflict && (
          <div
            data-testid="case-conflict"
            className="mx-4 mb-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 sm:mx-6"
          >
            <p className="mb-2 font-semibold">{cA(AGENT_UI.conflictAsk)}</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                data-testid="conflict-new"
                onClick={() => {
                  const t0 = conflict.text;
                  freshCase(`c${Date.now().toString(36)}`);
                  setConflict(null);
                  setNotice(cA(AGENT_UI.newCaseStarted));
                  void send(t0);
                }}
                className="rounded-lg bg-[#0f4c46] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0b3b36]"
              >
                {cA(AGENT_UI.conflictNew)}
              </button>
              <button
                type="button"
                data-testid="conflict-add"
                onClick={() => {
                  const t0 = conflict.text;
                  setConflict(null);
                  void send(t0);
                }}
                className="rounded-lg border border-amber-400 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
              >
                {cA(AGENT_UI.conflictAdd)}
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div className="mx-4 mb-1.5 rounded-lg border border-[color:var(--line)] bg-[color:var(--brand-paper)] px-3 py-1.5 text-xs text-[color:var(--ink-2)] sm:mx-6">
            {notice}
          </div>
        )}

        {/* Phase-6 Research mode — guide drafting (outline → retrieve → draft → cite → review).
            Never publishes: export is a local file and needs the human-review tick. */}
        {mode === 'research' && (
          <div className="border-t border-[color:var(--line)] bg-[color:var(--brand-paper)]/60 px-4 pt-3 sm:px-6">
            <GuideDraftPanel />
          </div>
        )}

        {/* F8/F5: what the agent still needs, and whether the shares shown are provisional. */}
        {lastAnalysis && (lastAnalysis.heirClassGaps?.length ?? 0) > 0 && (
          <div className="border-t border-[color:var(--line)] bg-amber-50/70 px-4 py-1.5 text-[11px] text-amber-900 sm:px-6">
            <span className="font-semibold">{cA(AGENT_UI.provisional)}</span>
            {lastAnalysis.place ? <span className="ms-1 text-amber-800">· {lastAnalysis.place}</span> : null}
          </div>
        )}

        {/* Phase-3 step tracker — lights only on real completion (§6) */}
        {mode !== 'quick' && (
          <div className="border-t border-[color:var(--line)] bg-white">
            <StepTracker
              steps={mode === 'research' ? RESEARCH_STEPS : DEEP_STEPS}
              done={
                mode === 'research'
                  ? {
                      outline: msgs.some((m) => m.role === 'user'),
                      retrieve: lawSeen,
                      cite: msgs.some((m) => m.role === 'agent' && !!m.sources?.length),
                      review: msgs.filter((m) => m.role === 'agent' && m.kind === 'reply').length >= 1 && msgs.some((m) => m.role === 'user')
                    }
                  : {
                      intake: slots.known > 0,
                      family: !!lastGraph,
                      shares: !!sharesOut,
                      law: lawSeen,
                      confirm: confirmed,
                      draft: draftSeen,
                      verify: verifySeen
                    }
              }
            />
          </div>
        )}
        {/* composer */}
        <div className="border-t border-[color:var(--line)] bg-[color:var(--brand-paper)]/95 px-4 py-3 backdrop-blur sm:px-6">
          {/* thinking mode + pending files */}
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {/* Phase 6.5B: two plain-word modes; "Write a guide" lives under Advanced. */}
            <span className="me-1 text-[10px] font-bold uppercase tracking-wide text-[color:var(--ink-3)]">
              {ur ? 'جواب کی قسم' : lang === 'roman' ? 'Jawab ki qism' : 'Answer type'}
            </span>
            {modeBtn('quick', <IconBolt width={13} height={13} />, cA(AGENT_UI.modeFast), cA(AGENT_UI.modeFastTip))}
            {modeBtn('deep', <IconLens width={13} height={13} />, cA(AGENT_UI.modeFull), cA(AGENT_UI.modeFullTip))}
            <button
              type="button"
              onClick={() => setAdvanced((v) => !v)}
              aria-expanded={advanced}
              data-testid="mode-advanced"
              className="rounded-full border border-[color:var(--line)] bg-white px-2 py-0.5 text-[10px] font-semibold text-[color:var(--ink-3)] hover:border-[#0f4c46]"
            >
              {cA(AGENT_UI.modeAdvanced)} {advanced ? '−' : '+'}
            </button>
            {advanced && modeBtn('research', <IconBook width={13} height={13} />, cA(AGENT_UI.modeWrite), cA(AGENT_UI.modeWriteTip))}
            <span className="hidden text-[10px] text-[color:var(--ink-3)] sm:inline">— {modeTip}</span>
            <select
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value as 'auto' | 'ur' | 'roman' | 'en')}
              aria-label={t.agent.voiceLang}
              title={t.agent.voiceLang}
              data-testid="voice-lang"
              className="ms-auto rounded-md border border-[color:var(--line)] bg-white px-1.5 py-1 text-[10px] text-[color:var(--ink-2)]"
            >
              <option value="auto">{t.agent.voiceAuto}</option>
              <option value="ur">اردو</option>
              <option value="roman">Roman</option>
              <option value="en">English</option>
            </select>
            {pending.map((p, i) => (
              <span key={`${p.name}-${i}`} className="ms-auto inline-flex items-center gap-1 rounded-full border border-[color:var(--line)] bg-white px-2 py-0.5 text-[11px]">
                <IconClip width={11} height={11} /> {p.name.slice(0, 22)}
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
              className="rounded-full p-2.5 text-gray-500 transition hover:bg-gray-100 hover:text-[#0f4c46]"
            >
              <IconClip width={18} height={18} />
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
            {/* Phase 2 primary: push-to-talk recorder → /api/transcribe (transcript lands editable) */}
            <VoiceMic
              langHint={voiceLang}
              onTranscript={(text) => setInput((v) => (v ? `${v} ${text}` : text))}
              onNotice={setNotice}
            />
            {/* Optional enhancement only: Web Speech live dictation, feature-detected */}
            {micOk && (
              <button
                type="button"
                onClick={toggleMic}
                aria-label={listening ? t.agent.stopGen : t.agent.voiceWebSpeech}
                title={t.agent.voiceWebSpeech}
                aria-pressed={listening}
                data-testid="webspeech-mic"
                className={`rounded-full p-2 transition ${listening ? 'bg-red-50 text-red-600' : 'text-gray-400 hover:bg-gray-100 hover:text-[#0f4c46]'}`}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              </button>
            )}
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

      {/* Phase-3 workspace — desktop right pane */}
      {isDesktop && (
      <aside className="hidden w-[420px] shrink-0 border-s border-[color:var(--line)] bg-white lg:block xl:w-[460px]">
        <Workspace
          tab={wsTab}
          setTab={setWsTab}
          graph={lastGraph}
          setGraph={updateGraph}
          shares={sharesOut?.shares ?? null}
          facts={facts}
          setFacts={setFacts}
          confirmed={confirmed}
          setConfirmed={setConfirmed}
          onDemo={loadDemo}
          onGenerateDraft={generateDraft}
          caseTitle={caseTitle}
          highlightSourceId={highlightSourceId}
          engineTool={engineTool}
          busy={busy}
        />
      </aside>
      )}

      {/* Phase-3 workspace — mobile bottom sheet */}
      {wsOpen && !isDesktop && (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={t.ws.open}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setWsOpen(false)} aria-hidden />
          <div className="absolute inset-x-0 bottom-0 top-14 flex flex-col overflow-hidden rounded-t-2xl border-t border-[color:var(--line)] bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-[color:var(--line)] px-3 py-2">
              <span className="text-xs font-bold text-[color:var(--brand-navy)]">{caseTitle}</span>
              <button
                type="button"
                onClick={() => setWsOpen(false)}
                aria-label={t.agent.close}
                className="rounded-full border border-[color:var(--line)] p-1.5 text-[color:var(--ink-2)]"
              >
                <IconClose width={13} height={13} />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <Workspace
                tab={wsTab}
                setTab={setWsTab}
                graph={lastGraph}
                setGraph={updateGraph}
                shares={sharesOut?.shares ?? null}
                facts={facts}
                setFacts={setFacts}
                confirmed={confirmed}
                setConfirmed={setConfirmed}
                onDemo={loadDemo}
                onGenerateDraft={generateDraft}
                caseTitle={caseTitle}
                highlightSourceId={highlightSourceId}
                engineTool={engineTool}
                busy={busy}
              />
            </div>
          </div>
        </div>
      )}
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" role="dialog" aria-modal="true" onClick={() => setDrawer(null)}>
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2 border-b border-[color:var(--line)] px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[color:var(--brand-navy)]">{drawer.title}</p>
                <p className="text-[10px] font-bold uppercase tracking-wide text-[color:var(--ink-3)]">
                  {drawer.kind === 'draft' ? t.agent.draftBadge : 'ACTION DOC'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                aria-label={t.agent.close}
                className="rounded-full border border-[color:var(--line)] px-2.5 py-1 text-xs text-[color:var(--ink-2)] hover:border-[#0f4c46]"
              >
                ✕
              </button>
            </div>
            <pre
              className="flex-1 overflow-auto whitespace-pre-wrap px-4 py-3 text-xs leading-relaxed text-[color:var(--ink)]"
              style={{ fontFamily: 'Georgia, serif' }}
            >
              {drawer.body}
            </pre>
            <div className="flex flex-wrap gap-2 border-t border-[color:var(--line)] px-4 py-3">
              <button
                type="button"
                onClick={() => { void navigator.clipboard?.writeText(drawer.body).then(() => setNotice(t.agent.copied)).catch(() => setNotice('')); }}
                className="rounded-lg bg-[#0f4c46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0b3b36]"
              >
                {t.agent.copy}
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    const blob = new Blob([drawer.body], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${drawer.title.replace(/[^\w\s-]/g, '').slice(0, 40) || 'mirashaq-doc'}.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch { /* ignore */ }
                }}
                className="rounded-lg border border-[#0f4c46]/40 px-3 py-1.5 text-xs font-medium text-[#0f4c46] hover:bg-teal-50"
              >
                {t.agent.download}
              </button>
              <button
                type="button"
                onClick={() => { setArtifacts((prev) => removeArtifact(prev, drawer.id)); setDrawer(null); }}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                {t.agent.artifactDelete}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .mh-caret { display: inline-block; margin-left: 1px; animation: mhblink 1s steps(1) infinite; color: #0f4c46; font-weight: 700; }
        @keyframes mhblink { 50% { opacity: 0; } }
      `}</style>
    </AgentShell>
  );
}
