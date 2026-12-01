'use client';
// About — how it works, FAQ, project (fully bilingual).
import Link from 'next/link';
import { Shell, NoticeBar } from '@/components/shell';
import { useLang } from '@/components/lang';

export default function AboutPage() {
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  return (
    <Shell crumbs={[{ label: t.shell.home, href: '/' }, { label: t.about.crumb }]}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className={`text-2xl font-semibold ${ur ? 'nastaliq' : ''}`}>{t.about.title}</h1>

        <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">{t.about.howHead}</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
            {t.about.how.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </section>

        <section className="mt-4 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">{t.about.faqHead}</h2>
          <dl className="mt-3 space-y-3 text-sm">
            {t.about.faq.map((f, i) => (
              <div key={i}>
                <dt className="font-medium text-gray-900">{f.q}</dt>
                <dd className="mt-0.5 leading-relaxed text-gray-700">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-4 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold">{t.about.projectHead}</h2>
          <p className="mt-1 text-sm leading-relaxed text-gray-700">{t.about.project}</p>
          <p className="mt-2 text-sm">
            <Link href="/disclaimer" className="text-[#0f766e] underline-offset-2 hover:underline">{t.shell.c1} →</Link>
            {' · '}
            <Link href="/sources" className="text-[#0f766e] underline-offset-2 hover:underline">{t.shell.sources} →</Link>
          </p>
        </section>

        <div className="mt-5">
          <NoticeBar tone="teal">{ur ? t.about.noticeUr : t.about.noticeEn}</NoticeBar>
        </div>
      </div>
    </Shell>
  );
}
