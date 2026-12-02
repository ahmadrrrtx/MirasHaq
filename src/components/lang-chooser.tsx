'use client';
// First-open language chooser (user requirement): full-screen, no default, must choose.
// Appears after the splash finishes (listens for mh:splash-end, with a timeout fallback).
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useLang } from '@/components/lang';

export default function LangChooser() {
  const { chosen, setLang } = useLang();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (chosen) return;
    let done = false;
    const open = () => { if (!done) { done = true; setShow(true); } };
    // Splash may already be done (late mount / warm reload) — open instantly.
    if ((window as Window & { __mhSplashDone?: boolean }).__mhSplashDone) { open(); return; }
    window.addEventListener('mh:splash-end', open);
    const fallback = window.setTimeout(open, 1500);
    return () => {
      window.removeEventListener('mh:splash-end', open);
      window.clearTimeout(fallback);
    };
  }, [chosen]);

  if (chosen || !show) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose language / زبان منتخب کریں"
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#faf7f2] px-6"
    >
      <Image src="/icon-192.png" alt="" width={72} height={72} priority className="h-16 w-16 rounded-xl shadow-sm" />
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#0f766e]">MirasHaq · میراث حق</p>

      <h1 className="mt-3 text-center text-2xl font-semibold text-[#1a1a1a] sm:text-3xl">
        Apni zaban muntakhib karein
      </h1>
      <p className="mt-1 text-center text-lg text-[#0f766e] nastaliq">اپنی زبان منتخب کریں</p>
      <p className="mt-3 max-w-md text-center text-sm leading-relaxed text-gray-600">
        Poora platform isi zaban mein khulega. <span className="nastaliq">پورا پلیٹ فارم اسی زبان میں کھلے گا۔</span>
        <br />Baad mein top bar se tabdeel kar sakte hain — اوپر والی بار سے تبدیل کر سکتے ہیں۔
      </p>

      <div className="mt-8 grid w-full max-w-lg gap-4 sm:grid-cols-2">
        <button
          onClick={() => setLang('ur')}
          className="group rounded-2xl border-2 border-gray-200 bg-white p-6 text-center transition hover:border-[#0f766e] hover:shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-teal-300"
        >
          <span className="nastaliq block text-3xl font-semibold text-[#0f4c46]">اردو</span>
          <span className="nastaliq mt-2 block text-sm text-[#0f766e]">اردو میں پڑھیں اور جواب دیں</span>
          <span className="mt-3 block text-xs text-gray-500">نستعلیق فونٹ · مکمل دائیں سے بائیں</span>
          <span className="mt-3 inline-block rounded-full bg-[#0f4c46] px-4 py-1.5 text-sm font-medium text-white opacity-0 transition group-hover:opacity-100">منتخب کریں →</span>
        </button>
        <button
          onClick={() => setLang('en')}
          className="group rounded-2xl border-2 border-gray-200 bg-white p-6 text-center transition hover:border-[#0f766e] hover:shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-teal-300"
        >
          <span className="block text-3xl font-semibold text-[#0f4c46]">English</span>
          <span className="mt-2 block text-sm text-[#0f766e]">Read and answer in English</span>
          <span className="mt-3 block text-xs text-gray-500">Simple English · easy to follow</span>
          <span className="mt-3 inline-block rounded-full bg-[#0f4c46] px-4 py-1.5 text-sm font-medium text-white opacity-0 transition group-hover:opacity-100">Choose →</span>
        </button>
      </div>

      <p className="mt-6 text-center text-xs text-gray-400">غور سے منتخب کریں — یہ سب کچھ کی زبان طے کرے گی۔ · Choose carefully — this sets the language for everything.</p>
    </div>
  );
}
