import type { Metadata } from 'next';
import './globals.css';
import Splash from '@/components/splash';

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
      <body className="antialiased">
        {children}
        <Splash />
      </body>
    </html>
  );
}
