// 404 — institutional, with way home (NITB: single-click home from anywhere).
import Link from 'next/link';
import { Shell } from '@/components/shell';

export default function NotFound() {
  return (
    <Shell crumbs={[{ label: 'Home', href: '/' }, { label: 'Not found' }]}>
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-5xl font-semibold text-[#0f4c46]">404</p>
        <h1 className="mt-3 text-xl font-semibold">Yeh page mojood nahi</h1>
        <p className="mt-1 text-sm text-gray-600">The page you asked for isn’t here — link purana ho sakta hai.</p>
        <Link href="/" className="mt-6 inline-block rounded-xl bg-[#0f4c46] px-6 py-3 font-medium text-white hover:bg-[#0b3b36]">
          Home par wapas jayein
        </Link>
      </div>
    </Shell>
  );
}
