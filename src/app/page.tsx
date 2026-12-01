// Scaffold landing — DL/FE replace with design-spec §2 Home (impeccable shape pass first).
import Image from 'next/image';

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
      <div className="mt-6 rounded-lg border border-[var(--mh-border)] bg-white p-4 text-sm">
        <strong>Scaffold build.</strong> The 5-step flow (Home → Marhum → Waris → Maal → Report)
        lands in Phase 2 — see <code>IMPLEMENTATION_PLAN.md</code>. Engine version:{' '}
        <code>0.0.1-scaffold</code>.
      </div>
      <footer className="mt-10 border-t pt-4 text-xs opacity-70">
        Educational tool — not legal advice · Sources shown on every claim · No CNICs, no documents,
        no audio stored.
      </footer>
    </main>
  );
}
