'use client';
// First-open splash: seal logo + wordmark, ~1.4s, then fades into the app.
// Mounts once per hard load (root layout stays mounted across client navigations).
// Respects prefers-reduced-motion; skippable by click/key; never blocks no-JS (render-after-mount).
import { useEffect, useState } from 'react';
import Image from 'next/image';

export default function Splash() {
  const [phase, setPhase] = useState<'hidden' | 'show' | 'out'>('hidden');

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = reduce ? 350 : 1400;
    setPhase('show');
    const t1 = window.setTimeout(() => setPhase('out'), total - 280);
    const t2 = window.setTimeout(() => { setPhase('hidden'); (window as Window & { __mhSplashDone?: boolean }).__mhSplashDone = true; window.dispatchEvent(new Event('mh:splash-end')); }, total);
    const skip = () => { setPhase('out'); (window as Window & { __mhSplashDone?: boolean }).__mhSplashDone = true; window.dispatchEvent(new Event('mh:splash-end')); };
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
    };
  }, []);

  if (phase === 'hidden') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#faf7f2] transition-opacity duration-300 ${
        phase === 'out' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className={phase === 'show' ? 'animate-[mh-pop_.6s_ease-out]' : ''}>
        <Image src="/icon-512.png" alt="" width={120} height={120} priority className="h-28 w-28 rounded-2xl shadow-sm" />
      </div>
      <p className="mt-5 text-3xl font-semibold tracking-tight text-[#1a1a1a]">MirasHaq</p>
      <p className="mt-1 text-lg font-medium text-[#0f766e]">میراث حق</p>
      <div className="mt-6 h-1 w-44 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full w-full origin-left bg-[#0f766e] animate-[mh-bar_1.1s_ease-in-out_forwards]" />
      </div>
      <p className="mt-3 text-xs text-gray-500">sourced inheritance &amp; succession guide</p>
    </div>
  );
}
