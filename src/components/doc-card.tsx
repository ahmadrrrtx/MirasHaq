// Ready-to-send application document card — plan-agent-application §3.
// Extracted from the agent page so /hisse-agent can reuse it (sprint 4 §5).
'use client';

import { useState } from 'react';

export type DocLabels = { badge: string; copy: string; copied: string; download: string; slots: (n: number) => string };

export function DocCard({ text, title, processNote, disclaimer, missingCount, streaming, labels }: {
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
