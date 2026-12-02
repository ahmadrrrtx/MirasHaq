#!/usr/bin/env python3
"""Generate knowledge/laws-trilingual.json — plain-language headings+summaries for the
core statute set, in English / Roman Urdu / Urdu. One-shot, temp 0, from the D1 index text.
Resumable: re-running skips keys already present and LC-passed.

LC rules enforced here AND in tests/unit/laws-trilingual.test.ts:
  * every key must exist in knowledge/statutes-index.json
  * no "498" anywhere (D1 PPC lacks it — press figures unverified)
  * every number appearing in a summary must also appear in the source English text
  * summaries <= 420 chars, three languages present, disclaimers in _meta
Run: python3 scripts/build-laws-trilingual.py
"""
import json, os, re, sys, time, subprocess, pathlib

REPO = pathlib.Path(__file__).resolve().parent.parent
INDEX = json.loads((REPO / 'knowledge/statutes-index.json').read_text())
OUT = REPO / 'knowledge/laws-trilingual.json'

PICKS = {
    'Muslim Family Laws Ordinance': None,  # all 11
    'Transfer of Property Act': ['1', '2', '3', '4', '5', '17', '18', '52', '53', '54', '59', '60'],
    'Limitation Act': ['4', '5', '6', '7', '12', '13', '15', '16'],
    'Pakistan Penal Code': ['349', '354', '406', '420', '447', '448', '454', '493', '494', '495', '496', '509'],
}

SYSTEM = (
    "You produce plain-language study notes for MirasHaq, a Pakistani legal EDUCATION app. "
    "For each statute section you receive (key, act, section, English heading, English text). "
    "Return ONLY a JSON object {\"entries\":[…]} where each entry has exactly: "
    "key, heading_roman, heading_ur, summary_en, summary_roman, summary_ur. "
    "RULES (hard):\n"
    "- summary_en: <= 40 words, plain English, describes what the section does.\n"
    "- summary_roman: same meaning in simple Roman Urdu (latin script).\n"
    "- summary_ur: same meaning in simple Urdu (nastaliq script).\n"
    "- heading_roman / heading_ur: short translations of the heading (<= 10 words).\n"
    "- Use ONLY facts from the provided English text. NEVER add a number, amount, year, "
    "fine or imprisonment term that is not literally in that text.\n"
    "- NEVER mention section 498 or any of its clauses.\n"
    "- These are study notes, not official translations and not legal advice. No advice, no morality.\n"
    "- If the text is fragmentary, keep the summary conservative and general."
)

def act_slug(act: str) -> str:
    if act.startswith('Muslim'): return 'mflo'
    if act.startswith('Transfer'): return 'tpa'
    if act.startswith('Limitation'): return 'lim'
    return 'ppc'

def collect():
    rows = []
    for s in INDEX['sections']:
        for act, secs in PICKS.items():
            if s['act'].startswith(act) and (secs is None or s['section'] in secs):
                rows.append(s)
                break
    def ordkey(r):
        for i, a in enumerate(PICKS):
            if r['act'].startswith(a):
                return (i, int(r['section']) if r['section'].isdigit() else 999)
        return (99, 999)
    rows.sort(key=ordkey)
    return rows

def call_groq(entries_in, api_key, model='qwen/qwen3.8-27b'):
    user = 'SECTIONS:\n' + json.dumps(entries_in, ensure_ascii=False)
    body = json.dumps({
        'model': model,
        'temperature': 0,
        'max_tokens': 4000,
        'response_format': {'type': 'json_object'},
        'messages': [
            {'role': 'system', 'content': SYSTEM},
            {'role': 'user', 'content': user},
        ],
    })
    proc = subprocess.run(
        ['curl', '-sS', '--max-time', '170', '-X', 'POST',
         'https://api.groq.com/openai/v1/chat/completions',
         '-H', 'Content-Type: application/json',
         '-H', f'Authorization: Bearer {api_key}',
         '-d', body],
        capture_output=True, text=True, timeout=180)
    if proc.returncode != 0:
        raise RuntimeError(f'curl failed: {proc.stderr[:200]}')
    data = json.loads(proc.stdout)
    if 'error' in data:
        raise RuntimeError(f"api error: {json.dumps(data['error'])[:300]}")
    content = data['choices'][0]['message']['content']
    return json.loads(content)

def load_key():
    if os.environ.get('GROQ_API_KEY'):
        return os.environ['GROQ_API_KEY']
    envf = pathlib.Path('/home/user/.secrets/mirashaq.env')
    for line in envf.read_text().splitlines():
        if line.startswith('GROQ_API_KEY='):
            return line.split('=', 1)[1].strip()
    raise SystemExit('GROQ_API_KEY not found')

NUM_RE = re.compile(r'\b\d[\d,\.]*\b')
_WORD = {'one':1,'two':2,'three':3,'four':4,'five':5,'six':6,'seven':7,'eight':8,'nine':9,'ten':10,
         'eleven':11,'twelve':12,'thirteen':13,'fourteen':14,'fifteen':15,'sixteen':16,'seventeen':17,
         'eighteen':18,'nineteen':19,'twenty':20,'thirty':30,'forty':40,'fifty':50,'sixty':60,
         'seventy':70,'eighty':80,'ninety':90,'hundred':100,'thousand':1000,
         'first':1,'second':2,'third':3,'fourth':4,'fifth':5}
_TENS = {'twenty':20,'thirty':30,'forty':40,'fifty':50,'sixty':60,'seventy':70,'eighty':80,'ninety':90}

def source_numbers(text):
    """Digits in source + number-words spelled out in source (ninety == 90)."""
    nums = set(NUM_RE.findall(text))
    low = text.lower()
    for w, d in _WORD.items():
        if re.search(rf'\b{w}\b', low):
            nums.add(str(d))
    for t, td in _TENS.items():
        for u, ud in _WORD.items():
            if ud < 20 and re.search(rf'\b{t}[- ]{u}s?\b', low):
                nums.add(str(td + ud))
    return nums

def lc_check(entry, source):
    problems = []
    blob = json.dumps(entry, ensure_ascii=False)
    if '498' in blob:
        problems.append('498 mention')
    for field in ('summary_en', 'summary_roman', 'summary_ur', 'heading_roman', 'heading_ur'):
        v = entry.get(field) or ''
        if not v or len(v) > 420:
            problems.append(f'{field} missing/too long ({len(v)})')
    allowed = source_numbers(source['text'] + ' ' + source['heading'])
    for field in ('summary_en', 'summary_roman', 'summary_ur'):
        for n in NUM_RE.findall(entry.get(field) or ''):
            if n not in allowed:
                problems.append(f'{field} invented number {n!r}')
    return problems

def build_doc(by_key, rows):
    src_by_key = {f"{act_slug(r['act'])}|{r['section']}": r for r in rows}
    final, rejected = [], []
    for k, src in src_by_key.items():
        e = by_key.get(k)
        if not e:
            continue
        e['key'] = k
        probs = lc_check(e, src)
        if probs:
            rejected.append((k, probs))
            continue
        final.append(e)
    doc = {
        '_meta': {
            'builtAt': time.strftime('%Y-%m-%d'),
            'generatedBy': 'groq qwen/qwen3.8-27b, temperature 0 (one-shot, LC-checked)',
            'sourceId': 'src-dataset-paklaw',
            'basedOn': 'knowledge/statutes-index.json',
            'note': 'Plain-language study notes — NOT an official translation and NOT legal advice. Original English statute text is authoritative.',
            'disclaimer': 'Educational guidance only — not legal advice. Confirm officially before acting.',
            'count': len(final),
        },
        'entries': sorted(final, key=lambda e: e['key']),
        '_rejected': rejected,
    }
    return doc

def main():
    rows = collect()
    print('target rows:', len(rows), flush=True)
    key = load_key()
    by_key = {}
    if OUT.exists():
        try:
            by_key = {e['key']: e for e in json.loads(OUT.read_text()).get('entries', [])}
            print('resumed with', len(by_key), 'existing entries', flush=True)
        except Exception:
            pass

    for i in range(0, len(rows), 5):
        batch = [r for r in rows[i:i + 5] if f"{act_slug(r['act'])}|{r['section']}" not in by_key]
        if not batch:
            continue
        payload = [{
            'key': f"{act_slug(r['act'])}|{r['section']}",
            'act': r['act'], 'section': r['section'],
            'heading': r['heading'], 'text': r['text'][:700],
        } for r in batch]
        entries = None
        for attempt in range(5):
            try:
                out = call_groq(payload, key)
                entries = out.get('entries', []) if isinstance(out, dict) else out
                break
            except Exception as e:
                msg = str(e)
                wait = 70 if ('Rate limit' in msg or 'too large' in msg) else 5
                print(f'batch {i} attempt {attempt} failed ({msg[:130]}), sleep {wait}s', flush=True)
                time.sleep(wait)
        if entries is None:
            sys.exit(f'batch {i} failed after retries')
        by_key.update({e['key']: e for e in entries})
        doc = build_doc(by_key, rows)
        OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=1))
        print(f'batch {i}: +{len(entries)} entries, saved {doc["_meta"]["count"]}', flush=True)
        time.sleep(8)

    doc = build_doc(by_key, rows)
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=1))
    print(f'final: {OUT} with {doc["_meta"]["count"]} entries; rejected={doc["_rejected"]}', flush=True)

if __name__ == '__main__':
    main()
