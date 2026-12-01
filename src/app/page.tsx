// Scaffold landing — DL/FE replace with design-spec §2 Home (impeccable shape pass first).
import Image from 'next/image';
import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <div className="flex items-center gap-4">
        <Image src="/icon-192.png" alt="MirasHaq logo" width={64} height={64} priority />
        <p className="text-sm uppercase tracking-widest text-[var(--mh-accent)]">MirasHaq · میراث حق</p>
      </div>
      <h1 className="mt-3 text-3xl font-semibold leading-tight">
        Your inheritance journey, sourced end to end.
      </h1>
      <p className="mt-4 text-lg opacity-80">
        Answer in Roman Urdu or English — get your shares, the route for every asset, the papers
        you need, and the source for every claim.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/flow"
          className="rounded-xl bg-[var(--mh-accent)] px-6 py-3 font-semibold text-white transition hover:opacity-90"
        >
          Shuru karein → 5 steps, 60 seconds
        </Link>
        <Link
          href="/report"
          className="rounded-xl border border-[var(--mh-border)] px-5 py-3 text-sm font-medium text-[#1a1a1a] transition hover:border-[var(--mh-accent)]"
        >
          Demo dekhein (fictional family)
        </Link>
      </div>
      <div className="mt-6 rounded-lg border border-[var(--mh-border)] bg-white p-4 text-sm">
        <strong>Phase 2 build.</strong> Deterministic faraid engine + sourced report live; guided 5-step
        intake and voice arriving next — see <code>IMPLEMENTATION_PLAN.md</code>.
      </div>
      <footer className="mt-10 border-t pt-4 text-xs opacity-70">
        Educational tool — not legal advice · Sources shown on every claim · No CNICs, no documents,
        no audio stored.
      </footer>
    </main>
  );
}
