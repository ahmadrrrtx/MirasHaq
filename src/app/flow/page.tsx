import { redirect } from 'next/navigation';

// Phase-5: the calculator moved to /hisse (full-screen, live results).
// The old guided-flow route stays as a permanent redirect so every existing
// link (home, guides, agent, hisse-agent) keeps working.
export default function FlowPage() {
  redirect('/hisse');
}
