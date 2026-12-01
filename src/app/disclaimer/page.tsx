'use client';
// Full disclaimer + not-a-government notice + privacy (bilingual, permanent red lines).
import { Shell, NoticeBar } from '@/components/shell';
import { useLang } from '@/components/lang';

export default function DisclaimerPage() {
  const { t, lang } = useLang();
  const ur = lang === 'ur';
  const d = t.disclaimer;
  return (
    <Shell crumbs={[{ label: t.shell.home, href: '/' }, { label: d.crumb }]}>
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className={`text-2xl font-semibold ${ur ? 'nastaliq' : ''}`}>{d.title}</h1>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-gray-800">
          <NoticeBar>{ur ? d.d1Ur : d.d1En}</NoticeBar>
          <NoticeBar tone="gray">{ur ? d.d2Ur : d.d2En}</NoticeBar>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">{d.s1}</h2>
            <p className="mt-1">{ur ? d.s1bUr : d.s1b}</p>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">{d.s2}</h2>
            <p className="mt-1">{ur ? d.s2bUr : d.s2b}</p>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">{d.s3}</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {(ur ? d.s3listUr : d.s3list).map((x, i) => <li key={i}>{x}</li>)}
            </ul>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-semibold">{d.s4}</h2>
            <p className="mt-1">{ur ? d.s4bUr : d.s4b}</p>
          </section>
        </div>
      </div>
    </Shell>
  );
}
