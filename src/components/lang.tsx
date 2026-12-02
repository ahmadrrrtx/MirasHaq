'use client';
// Language context: whole-platform EN/UR switch with RTL + font swap.
// Initial state comes from the server (cookie) so first paint matches — no blink.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DICT, type Dict, type Lang } from '@/lib/i18n';

type Ctx = { lang: Lang; t: Dict; setLang: (l: Lang) => void; chosen: boolean };
const LangCtx = createContext<Ctx | null>(null);

function applyDom(lang: Lang) {
  const el = document.documentElement;
  el.lang = lang === 'roman' ? 'ur-Latn' : lang;
  el.dir = lang === 'ur' ? 'rtl' : 'ltr';
}

export function LangProvider({
  children,
  initialLang = 'en',
  initialChosen = true
}: {
  children: ReactNode;
  initialLang?: Lang;
  initialChosen?: boolean;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [chosen, setChosenState] = useState(initialChosen);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('mh-lang');
      if (saved === 'ur' || saved === 'en' || saved === 'roman') {
        if (saved !== initialLang) {
          setLangState(saved);
          applyDom(saved);
        }
        if (!chosen) {
          setChosenState(true);
          document.cookie = `mh-lang=${saved};path=/;max-age=31536000;samesite=lax`;
        }
      } else if (initialChosen) {
        // cookie says chosen but localStorage empty (private window) → trust cookie
        setChosenState(true);
      }
    } catch { /* storage blocked → keep server state */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const value = useMemo<Ctx>(() => ({ lang, t: DICT[lang], setLang, chosen }), [lang, setLang, chosen]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useLang(): Ctx {
  const ctx = useContext(LangCtx);
  if (!ctx) throw new Error('useLang outside LangProvider');
  return ctx;
}
