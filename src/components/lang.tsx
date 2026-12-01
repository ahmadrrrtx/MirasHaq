'use client';
// Language context: whole-platform EN/UR switch with RTL + font swap (plan-portal-v2 §6).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DICT, type Dict, type Lang } from '@/lib/i18n';

type Ctx = { lang: Lang; t: Dict; setLang: (l: Lang) => void; chosen: boolean; setChosen: (b: boolean) => void };
const LangCtx = createContext<Ctx | null>(null);

function applyDom(lang: Lang) {
  const el = document.documentElement;
  el.lang = lang;
  el.dir = lang === 'ur' ? 'rtl' : 'ltr';
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  const [chosen, setChosenState] = useState(true); // optimistic; corrected after mount

  useEffect(() => {
    try {
      const saved = localStorage.getItem('mh-lang');
      if (saved === 'ur' || saved === 'en') {
        setLangState(saved);
        setChosenState(true);
        applyDom(saved);
      } else {
        setChosenState(false);
      }
    } catch { /* storage blocked → default en, chooser still shows */ }
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    setChosenState(true);
    applyDom(l);
    try {
      localStorage.setItem('mh-lang', l);
      document.cookie = `mh-lang=${l};path=/;max-age=31536000;samesite=lax`;
    } catch { /* ignore */ }
  }, []);

  const value = useMemo<Ctx>(() => ({ lang, t: DICT[lang], setLang, chosen, setChosen: setChosenState }), [lang, setLang, chosen]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useLang(): Ctx {
  const ctx = useContext(LangCtx);
  if (!ctx) throw new Error('useLang outside LangProvider');
  return ctx;
}
