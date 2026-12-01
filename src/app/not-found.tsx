'use client';
// 404 — bilingual, way home (NITB: single-click home from anywhere).
import Link from 'next/link';
import { Shell } from '@/components/shell';
import { useLang } from '@/components/lang';

export default function NotFound() {
  const { t } = useLang();
  return (
    <Shell crumbs={[{ label: t.shell.home, href: '/' }, { label: '404' }]}>
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-5xl font-semibold text-[#0f4c46]">404</p>
        <h1 className="mt-3 text-xl font-semibold">{t.notfound.title}</h1>
        <p className="mt-1 text-sm text-gray-600">{t.notfound.sub}</p>
        <Link href="/" className="mt-6 inline-block rounded-xl bg-[#0f4c46] px-6 py-3 font-medium text-white hover:bg-[#0b3b36]">
          {t.notfound.cta}
        </Link>
      </div>
    </Shell>
  );
}
