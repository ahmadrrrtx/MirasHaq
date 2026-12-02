// THINK/JSON streaming transform for /api/agent (unit-tested).
// Model contract (stream mode):
//   THINK: <one short sentence>\nJSON: {"reply":"…","followUps":[…],"citations":[…]}
// We stream THINK text as thinking deltas, then un-escape the "reply" string as answer
// deltas, and parse the complete JSON on finish() for followUps/citations.

export type PushResult = { thinking?: string; answer?: string };
export type ParsedFinish = {
  reply: string;
  followUps: string[];
  citations: { ref: string; sourceId?: string }[];
  streamedReply: string;
  streamedThinking: string;
};

const MARKER = 'JSON:';

/** Un-escape a JSON string body from `src`. Returns emitted text + how many source
 * chars were fully consumed (stops before an incomplete escape or the closing quote). */
function unescapeString(src: string): { out: string; consumed: number; closed: boolean } {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '\\') {
      const n = src[i + 1];
      if (n === undefined) break;
      if (n === 'n') out += '\n';
      else if (n === 't') out += '\t';
      else if (n === 'r') out += '\r';
      else if (n === '"') out += '"';
      else if (n === '\\') out += '\\';
      else if (n === 'u') {
        const hex = src.slice(i + 2, i + 6);
        if (hex.length < 4) break;
        out += String.fromCharCode(parseInt(hex, 16));
        i += 6;
        continue;
      } else out += n;
      i += 2;
      continue;
    }
    if (c === '"') return { out, consumed: i, closed: true };
    out += c;
    i += 1;
  }
  return { out, consumed: i, closed: false };
}

export function createAgentStreamParser() {
  let raw = '';
  let phase: 'think' | 'preReply' | 'inReply' | 'done' = 'think';
  let thinkPos = 0; // raw index up to which thinking was emitted
  let scanPos = 0; // search cursor for "reply"
  let replyKeyPos = -1; // remembered index of the "reply" key
  let replyPos = 0; // raw index inside reply string body
  let replyOut = '';
  let thinkOut = '';

  return {
    push(chunk: string): PushResult {
      raw += chunk;
      const res: PushResult = {};

      if (phase === 'think') {
        const mi = raw.indexOf(MARKER);
        if (mi >= 0) {
          const part = raw.slice(thinkPos, mi).replace(/^THINK:\s*/i, '');
          if (part) {
            thinkOut += part;
            res.thinking = part;
          }
          thinkPos = mi + MARKER.length;
          scanPos = thinkPos;
          phase = 'preReply';
        } else {
          let part = raw.slice(thinkPos);
          const stripped = part.replace(/^THINK:\s*/i, '');
          thinkPos += part.length - stripped.length; // consume THINK: prefix once
          part = stripped;
          if (part.length > 12) {
            const emit = part.slice(0, part.length - 12);
            thinkOut += emit;
            res.thinking = emit;
            thinkPos += emit.length;
          } else if (part.startsWith('{')) {
            phase = 'preReply';
            scanPos = thinkPos;
          }
          return res;
        }
      }

      if (phase === 'preReply') {
        const key = '"reply"';
        // stable position: once we spot the key, never lose it across chunk boundaries
        if (replyKeyPos < 0) replyKeyPos = raw.indexOf(key, scanPos);
        const ki = replyKeyPos;
        if (ki >= 0) {
          const colon = raw.indexOf(':', ki + key.length);
          if (colon >= 0) {
            const quote = raw.indexOf('"', colon + 1);
            if (quote >= 0) {
              replyPos = quote + 1;
              phase = 'inReply';
            } else {
              return res; // wait for the opening quote
            }
          } else {
            return res; // wait for the colon
          }
        } else {
          scanPos = Math.max(thinkPos, raw.length - key.length - 1);
          return res;
        }
      }

      if (phase === 'inReply') {
        const { out, consumed, closed } = unescapeString(raw.slice(replyPos));
        if (out) {
          replyOut += out;
          res.answer = out;
        }
        replyPos += consumed + (closed ? 1 : 0);
        if (closed) phase = 'done';
        return res;
      }

      return res;
    },

    finish(): ParsedFinish {
      const mi = raw.indexOf(MARKER);
      const all = mi >= 0 ? raw.slice(mi + MARKER.length) : raw;
      const start = all.indexOf('{');
      const end = all.lastIndexOf('}');
      if (start >= 0 && end > start) {
        try {
          const parsed = JSON.parse(all.slice(start, end + 1)) as Partial<{
            reply: string;
            followUps: string[];
            citations: { ref: string; sourceId?: string }[];
          }>;
          if (typeof parsed.reply === 'string' && parsed.reply.trim()) {
            return {
              reply: parsed.reply,
              followUps: (parsed.followUps ?? []).filter((x) => typeof x === 'string').slice(0, 3),
              citations: (parsed.citations ?? []).filter((c) => c && typeof c.ref === 'string').slice(0, 8),
              streamedReply: replyOut,
              streamedThinking: thinkOut
            };
          }
        } catch {
          /* fall through */
        }
      }
      return {
        reply: replyOut || raw.replace(/^THINK:[\s\S]*?(JSON:|$)/i, '').trim(),
        followUps: [],
        citations: [],
        streamedReply: replyOut,
        streamedThinking: thinkOut
      };
    },

    get thinkingText() {
      return thinkOut;
    },
    get answerText() {
      return replyOut;
    }
  };
}
