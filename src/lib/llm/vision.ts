// Multimodal file extraction (Gemini inline_data) — shared by /api/parse and /api/agent.
export type FilePart = { mime: string; name?: string; b64: string };

export const MAX_FILES = 3;
export const MAX_B64_CHARS = 2_600_000; // ~2MB/file base64 — under serverless body cap

/** Read attached image/PDF with Gemini → plain facts. null on any failure. */
export async function extractFiles(files: FilePart[]): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  try {
    const parts: unknown[] = [
      {
        text:
          'Extract every family and estate fact from these files as short plain sentences (names as roles only: marhum, wife, son…; counts; alive/deceased; assets with amounts; city/province). Roman Urdu or English. No commentary, no advice, max 40 lines.'
      },
      ...files.map((f) => ({ inline_data: { mime_type: f.mime, data: f.b64 } }))
    ];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30_000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ parts }] }),
        signal: ctrl.signal
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('\n').trim();
    return text && text.length > 10 ? text.slice(0, 4000) : null;
  } catch {
    return null;
  }
}
