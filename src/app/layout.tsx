import type { Metadata } from 'next';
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="/fonts/noto.css" />
      </head>
      <body className="antialiased">
        <LangProvider>
          {children}
          <Splash />
          <LangChooser />
        </LangProvider>
      </body>
    </html>
  );
}
