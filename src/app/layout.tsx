import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import './globals.css';
import Splash from '@/components/splash';
import LangChooser from '@/components/lang-chooser';
import { LangProvider } from '@/components/lang';

export const metadata: Metadata = {
  title: 'MirasHaq — sourced inheritance & succession guide',
  description:
    'Voice-first, source-cited journey from marhum to hisse to papers — for Pakistani families. Educational tool, not legal advice.',
  icons: { icon: '/favicon.ico', apple: '/apple-icon.png' },
  robots: { index: true, follow: true }
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // First-paint language from cookie → no English→Urdu blink on reload (user fix request).
  const store = await cookies();
  const rawLang = store.get('mh-lang')?.value;
  const lang = rawLang === 'ur' || rawLang === 'roman' ? rawLang : 'en';
  const chosen = lang === 'ur' || lang === 'en' || lang === 'roman';

  return (
    <html lang={lang} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
      <head>
        <link rel="stylesheet" href="/fonts/noto.css" />
      </head>
      <body className="antialiased">
        <LangProvider initialLang={lang} initialChosen={chosen}>
          {children}
          <Splash />
          <LangChooser />
        </LangProvider>
      </body>
    </html>
  );
}
