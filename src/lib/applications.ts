// Ready-to-send application drafts (plan-agent-application §3).
// Deterministic template fill + intent detection — LLM polish happens in /api/agent.
import appsPkg from '@k/applications.json';

export type AppKind = (typeof appsPkg.kinds)[number];

const KINDS = (appsPkg as { kinds: AppKind[] }).kinds;
const DISCLAIMER = (appsPkg as { _meta: { disclaimer: string } })._meta.disclaimer;

export function getApplication(id: string): AppKind | null {
  return KINDS.find((k) => k.id === id) ?? null;
}

export function listApplications(): { id: string; title: AppKind['title']; when: AppKind['when'] }[] {
  return KINDS.map((k) => ({ id: k.id, title: k.title, when: k.when }));
}

const ACTION_WORDS = [
  'draft', 'likho', 'likh do', 'banao', 'tayar', 'tiyar', 'apply', 'application',
  'darkhwast', 'درخواست', 'لکھو', 'لکھ دو', 'بناؤ', 'تیار', 'notice bhej', 'نوٹس بھیج'
];

/** Draft intent only when BOTH an application kind AND an action word appear. */
export function detectApplication(q: string): AppKind | null {
  const t = q.toLowerCase();
  const action = ACTION_WORDS.some((w) => t.includes(w));
  if (!action) return null;
  if (/succession|schedule.?i|letter of authorization|janshini|جاویدانی|جانشینی/.test(t)) return getApplication('nadra_schedule1_authorization');
  if (/partition|hissa.*(notice|demand)|تقسیم/.test(t)) return getApplication('partition_demand_notice');
  if (/legal notice|قانونی نوٹس|notice/.test(t)) return getApplication('legal_notice');
  if (/ombudsperson|ombudsman|شکایت|complaint/.test(t)) return getApplication('ombudsperson_complaint');
  if (/application|darkhwast|درخواست|dc |deputy commissioner|secretary|sadar/.test(t)) return getApplication('plain_application');
  return null;
}

const AID_WORDS = [
  'ngo', 'helpline', 'help line', 'free lawyer', 'legal aid', 'madad', 'مدد', 'ہیلپ',
  '1043', '1099', '0800', 'where to go', 'kahan jaoon', 'کہاں جاؤں', 'police', 'پولیس',
  'aagh', 'aghc', 'hrcp', 'bar council'
];

export function detectLegalAid(q: string): boolean {
  const t = q.toLowerCase();
  return AID_WORDS.some((w) => t.includes(w));
}

export type Draft = {
  kindId: string;
  title: string;
  when: string;
  processNote: string;
  body: string;
  missing: string[];
  disclaimer: string;
};

/**
 * Deterministic fallback draft: full official structure with [___] slots kept —
 * the user (or the LLM fill in /api/agent) completes them. Never invents facts.
 */
export function buildFallbackDraft(kind: AppKind, locale: 'en' | 'ur', knownFacts: string[] = []): Draft {
  const L = locale === 'ur' ? 'ur' : 'en';
  const lines: string[] = [];
  lines.push(kind.to[L]);
  lines.push('');
  lines.push(kind.subject[L]);
  lines.push('');
  for (const s of kind.sections) {
    lines.push(s.heading[L]);
    lines.push(s.body[L]);
    lines.push('');
  }
  if (knownFacts.length > 0) {
    lines.push(locale === 'ur' ? 'گفتگو سے معلوم حقائق:' : 'Facts from our conversation:');
    for (const f of knownFacts.slice(0, 8)) lines.push(`• ${f}`);
    lines.push('');
  }
  const body = lines.join('\n').trim();
  const missing = Array.from(new Set((body.match(/\[___\]/g) ?? []).map(() => '[___]')));
  return {
    kindId: kind.id,
    title: kind.title[L],
    when: kind.when[L],
    processNote: kind.processNote[L],
    body,
    missing: Array.from({ length: missing.length }, (_, i) => `#${i + 1}`),
    disclaimer: DISCLAIMER
  };
}
