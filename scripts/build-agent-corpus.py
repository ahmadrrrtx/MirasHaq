#!/usr/bin/env python3
"""Build agent corpus: knowledge/statutes-index.json + agent-flows.json + doc-anatomy.json
+ register src-dataset-paklaw in sources.json. Run from repo root:
    python3 scripts/build-agent-corpus.py
LC rule: flows may only reference sourceIds that ALREADY exist in knowledge/sources.json
(asserted). PPC 498 family is absent from the D1 PPC CSV — never cite it from this index."""
import csv, json, pathlib, re

DS = pathlib.Path('research/datasets')
SHA = {}
for line in open(DS / 'SHA256SUMS.txt'):
    parts = line.split()
    if len(parts) == 2:
        SHA[parts[1]] = parts[0]

def load(name):
    with open(DS / name, newline='', encoding='utf-8', errors='replace') as f:
        return list(csv.DictReader(f))

# ── 1) statutes-index.json ──────────────────────────────────────────────
sections, seen, files_meta = [], set(), []
for fname, fallback_act in [
    ('Muslim_Family_Laws_Ordinance_1961.csv', 'Muslim Family Laws Ordinance, 1961'),
    ('Transfer_property.csv', 'Transfer of Property Act, 1882'),
    ('2-limitation-act-1908-pdf_extracted.csv', 'Limitation Act, 1908'),
    ('Pakistan_Penal_Code.csv', 'Pakistan Penal Code, 1860'),
]:
    rows = load(fname)
    digest = SHA.get(fname) or SHA.get(fname.replace(' ', '%20'), '')
    files_meta.append({'file': fname, 'rows': len(rows), 'sha256': digest})
    for r in rows:
        sec = (r.get('Section') or '').strip()
        text = (r.get('Defination') or '').strip()
        if not sec or not text:
            continue
        book = (r.get('Book') or fallback_act).strip() or fallback_act
        key = (book, sec, text[:60])
        if key in seen:
            continue
        seen.add(key)
        sections.append({
            'act': book,
            'chapter': (r.get('Chapter Title') or '').strip(),
            'section': sec,
            'heading': (r.get('Heading') or '').strip()[:200],
            'text': text[:1500],
        })

index = {
    '_meta': {
        'builtAt': '2026-12-01',
        'sourceId': 'src-dataset-paklaw',
        'dataset': 'huggingface.co/datasets/heyIamUmair/pakistani-law-family-criminal-property',
        'license': 'CC-BY-4.0',
        'note': 'Section-level statute corpus for agent statute_lookup (server-side only). PPC sections 498 family are ABSENT here — never cite them from this index.',
        'files': files_meta,
    },
    'sections': sections,
}
pathlib.Path('knowledge/statutes-index.json').write_text(
    json.dumps(index, ensure_ascii=False, indent=1))
print('statutes-index:', len(sections), 'sections | MFLO s4:',
      any(s['act'].startswith('Muslim') and s['section'] == '4' for s in sections),
      '| 498-family rows:', sum(1 for s in sections if s['section'].startswith('498')))

# ── shared: real sourceIds pulled from existing knowledge ────────────────
rights = {f['id']: f for f in json.load(open('knowledge/rights-rules.json'))['flags']}
pb = next(j for j in json.load(open('knowledge/ombudsperson.json'))['jurisdictions']
          if j['id'] == 'PUNJAB')
bank = next(r for r in json.load(open('knowledge/plra-intiqal.json'))['procedures']
            if r['id'] == 'bank-sc')
sc = next(r for r in json.load(open('knowledge/nadra-route.json'))['routes']
          if r['id'] == 'nadra-sc-loa')

def step(en, ur, source_id):
    assert re.match(r'^src-[a-z0-9-]+$', source_id), source_id
    return {'en': en, 'ur': ur, 'sourceId': source_id}

# ── 2) agent-flows.json ─────────────────────────────────────────────────
flows = [
    {
        'id': 'woman_property_punjab',
        'title': {'en': 'Woman deprived of her property (Punjab)', 'ur': 'خاتون سے جائیداد محروم (پنجاب)'},
        'triggers': {
            'en': ['property back', 'my property', 'deprived', 'women property', 'ombudsperson', 'took my share', 'not giving share'],
            'ur': ['جائیداد واپس', 'حق محروم', 'خاتون حقوق', 'حصہ نہیں', 'زبردستی'],
            'roman': ['property wapis', 'hak nahi mila', 'share nahi diya', 'jacdaat'],
        },
        'followups': {
            'en': ['Is this property in Punjab, or another province?', 'How was it taken — force, fraud, pressure, or just refusal?'],
            'ur': ['جائیداد پنجاب میں ہے یا کسی اور صوبے میں؟', 'کیسے لی گئی — زور، دھوکہ، دباؤ، یا صرف انکار؟'],
        },
        'steps': [
            step('File a FREE complaint with the provincial Ombudsperson — no lawyer needed. DC inquires within 15 days; order preferably within 60 days; district administration complies within 7 days.',
                 'صوبائی Ombudsperson کے پاس مفت شکایت — وکیل ضرورت نہیں۔ DC 15 دن میں تحقیق؛ ترجیحاً 60 دن میں حکم؛ ضلعی انتظام 7 دن میں پابندی۔', pb['sourceId']),
            step('The ombudsperson can direct police and district administration to RESTORE possession of your property.',
                 'Ombudsperson پولیس اور ضلعی انتظام کو آپ کی ملکیت واپس دلانے کا حکم دے سکتا ہے۔', pb['sourceId']),
            step('Market rent for the period of deprivation can be awarded (Punjab Act X of 2021, s.8).',
                 'محرومی کے دور کا مارکیٹ کرایہ دیا جا سکتا ہے (Punjab Act X of 2021, s.8).', rights['market-rent-deprivation']['sourceId']),
            step('The ombudsperson can act even while a civil court case is pending (Lahore High Court, PLD 2023 Lahore 711).',
                 'جب عدالت میں مقدمہ چل رہا ہو تب بھی Ombudsperson کارروائی کر سکتا ہے (LHC, PLD 2023 Lahore 711).', rights['ombudsperson-despite-suit']['sourceId']),
            step('Despite the office vacancy since May 2025, the law stands — complaints can still be filed.',
                 'مئی 2025 سے خالی پن کے باوجود قانون باقی ہے — شکایات ابھی دائر ہو سکتی ہیں۔', pb['sourceId']),
            step('Parallel track: succession certificate → intiqal/transfer for land and bank accounts.',
                 'ہم-راستہ: جانشینی سرٹیفکیٹ → زمین اور بینک اکاؤنٹس کی منتقلی۔', sc['sourceId']),
        ],
        'next': [
            {'label': {'en': 'Open Haqooq', 'ur': 'حقوق کھولیں'}, 'href': '/rights'},
            {'label': {'en': 'Calculate her share', 'ur': 'اپنا حصّہ نکالیں'}, 'href': '/flow'},
        ],
    },
    {
        'id': 'daughter_denied_share',
        'title': {'en': 'Daughter not given her share', 'ur': 'بیٹی کو اپنا حصّہ نہیں ملا'},
        'triggers': {
            'en': ['daughter share', 'beti share', 'daughter not given', 'gave up share', 'waive'],
            'ur': ['بیٹی کا حصہ', 'حصہ نہیں دیا', 'چھوڑنا پڑا', 'دستخط'],
            'roman': ['beti ka hak', 'hisa nahi mila', 'chhodna pada', 'dastkhat'],
        },
        'followups': {
            'en': ['Did anyone ask you to sign a waiver, or was it simply refused?', 'Is the father alive or has succession opened?'],
            'ur': ['کسی نے دستخط کے لیے کہا یا براہ راست انکار ہوا؟', 'والد زندہ ہیں یا وراثت کھل چکی ہے؟'],
        },
        'steps': [
            step('If someone asks you to give up your share: you have the right to notice and be heard before any waiver is recorded. Do not sign under pressure.',
                 'اگر کوئی حصّہ چھوڑنے کو کہے: وساطت سے پہلے اطلاع اور بات کا حق آپ کو ہے۔ دباؤ میں دستخط نہ کریں۔', rights['share-waiver-notice']['sourceId']),
            step('Women deprived of inheritance can file a FREE complaint with the provincial ombudsperson — no lawyer needed.',
                 'جن خواتین سے وراثت محروم ہو، وہ صوبائی Ombudsperson کے پاس مفت شکایت دائر کر سکتی ہیں۔', rights['women-property-ombudsperson']['sourceId']),
            step('Authorities cannot artificially delay succession processing — Supreme Court, 15 Nov 2026.',
                 'ادارے وراثت کی کارروائی مصنوعی طور پر نہیں روک سکتے — سپریم کورٹ، 15 نومبر 2026۔', rights['sc-non-delay']['sourceId']),
            step('Her exact share is computed by the tested faraid engine — not by any AI.',
                 'اس کا بالکل درست حصّہ ٹیسٹ شدہ فریدی انجن نکالتا ہے — کوئی AI نہیں۔', 'src-act2020-nadra'),
        ],
        'next': [
            {'label': {'en': 'Calculate the share', 'ur': 'حصّہ نکالیں'}, 'href': '/flow'},
            {'label': {'en': 'Open Haqooq', 'ur': 'حقوق کھولیں'}, 'href': '/rights'},
        ],
    },
    {
        'id': 'widow_denied',
        'title': {'en': 'Widow refused her share', 'ur': 'بیوی کو حصّہ نہیں ملا'},
        'triggers': {
            'en': ['widow', 'wife not given', 'biwi ko nahi', 'husband died property'],
            'ur': ['بیوی کا حصہ', 'شوہر کے بعد', 'ودیوہ'],
            'roman': ['biwi ka hak', 'shohar ke baad', 'bewa'],
        },
        'followups': {
            'en': ['Did succession open after your husband’s death — are the children/adults there?', 'Was a waiver taken from you?'],
            'ur': ['شوہر کے وفات کے بعد وراثت کھلی؟ بچے/بزرگ موجود ہیں؟', 'آپ سے کوئی وساطت لی گئی؟'],
        },
        'steps': [
            step('A widow’s share is a fixed faraid share — compute it exactly with the engine.',
                 'بیوی کا حصّہ فرید میں مقرر حصّہ ہے — انجن سے بالکل درست نکالیں۔', 'src-act2020-nadra'),
            step('Free ombudsperson complaint if property is being kept from her (no lawyer needed).',
                 'جائیداد روکی جا رہی ہو تو مفت Ombudsperson شکایت (وکیل ضرورت نہیں)۔', rights['women-property-ombudsperson']['sourceId']),
            step('Notice and hearing are required before any waiver is recorded.',
                 'کسی بھی وساطت درج ہونے سے پہلے اطلاع اور سنوائی ضروری ہے۔', rights['share-waiver-notice']['sourceId']),
        ],
        'next': [{'label': {'en': 'Calculate her share', 'ur': 'اپنا حصّہ نکالیں'}, 'href': '/flow'}],
    },
    {
        'id': 'minor_share_guardian',
        'title': {'en': 'Minor heir’s share', 'ur': 'نابالغ وارث کا حصّہ'},
        'triggers': {
            'en': ['minor', 'child share', 'guardian', 'baccha share'],
            'ur': ['نابالغ', 'بچے کا حصہ', 'سرپرست'],
            'roman': ['nabalig', 'bachay ka hak', 'sarparast'],
        },
        'followups': {
            'en': ['How old is the child, and who is the guardian now?', 'Has the estate been distributed yet?'],
            'ur': ['بچے کی عمر کتنی ہے اور اس وقت سرپرست کون ہے؟', 'اثاثہ تقسیم ہو چکا ہے؟'],
        },
        'steps': [
            step('A minor heir’s share cannot be released without a guardian (Guardians and Wards Act, 1890) — expect a court/guardian step before funds are disbursed.',
                 'نابالغ وارث کا حصّہ سرپرست کے بغیر جاری نہیں ہو سکتا (Guardians and Wards Act, 1890) — رقم سے پہلے عدالت/سرپرست کا مرحلہ۔', rights['minor-guardian']['sourceId']),
            step('Compute the exact share now so nobody can change it later.',
                 'ابھی بالکل درست حصّہ نکالیں تاکہ بعد میں کوئی بدلا نہ سکے۔', 'src-act2020-nadra'),
        ],
        'next': [{'label': {'en': 'Calculate share', 'ur': 'حصّہ نکالیں'}, 'href': '/flow'}],
    },
    {
        'id': 'overseas_heir',
        'title': {'en': 'Heir living abroad', 'ur': 'بیرونِ ملک وارث'},
        'triggers': {
            'en': ['overseas', 'abroad', 'embassy', 'nicop', 'from uk', 'from usa', 'gulf'],
            'ur': ['بیرون ملک', 'سفارت', 'NICOP'],
            'roman': ['bahar', 'safart khana', 'nicop', 'gulf'],
        },
        'followups': {
            'en': ['Which country is the heir in, and do they have NICOP/CNIC?', 'Which asset needs processing — bank, land, or society?'],
            'ur': ['وارث کس ملک میں ہے اور NICOP/CNIC ہے؟', 'کون سا اثاثہ پروسیس ہونا ہے — بینک، زمین یا سوسائٹی؟'],
        },
        'steps': [
            step('Embassy-attested special PoA → MoFA attestation → tehsil (community-observed route).',
                 'سفارت سے تصدیق شدہ خاص PoA → MoFA تصدیق → تہsil (نگرانی میں دیکھا گیا راستہ)۔', 'src-reddit-overseas'),
            step('Biometric verification via Pak ID app / Pakistani missions (required in the SFU route).',
                 'Pak ID ایپ / پاکستانی سفارت خانوں سے بائیو میٹرک تصدیق (SFU راستے میں لازمی)۔', 'src-act2020-nadra'),
            step('FRC proves the heir list — CNIC vs NICOP confusion is common; take the FRC.',
                 'FRC ورثہ کی فہرست ثابت کرتا ہے — CNIC اور NICOP کی الجھن عام ہے؛ FRC ساتھ رکھیں۔', 'src-reddit-frc'),
        ],
        'next': [{'label': {'en': 'Open overseas guide', 'ur': 'بیرونِ ملک رہنمائی'}, 'href': '/guides/overseas'}],
    },
    {
        'id': 'bank_denied',
        'title': {'en': 'Bank refusing to release funds', 'ur': 'بینک رقم نہیں دے رہا'},
        'triggers': {
            'en': ['bank not releasing', 'bank account died', 'locker', 'bank refused', 'bank nahi'],
            'ur': ['بینک نہیں دے رہا', 'لاکر', 'اکاؤنٹ بند'],
            'roman': ['bank nahi de raha', 'locker', 'account band'],
        },
        'followups': {
            'en': ['Do you already have a Succession Certificate or LoA?', 'Is the account single-name or joint?'],
            'ur': ['کیا جاویدانی سرٹیفکیٹ یا LoA پہلے سے ہے؟', 'اکاؤنٹ تنہا یا مشترک ہے؟'],
        },
        'steps': [
            step('Banks release balances and locker contents only against a succession certificate (or court order).',
                 'بینک بیلنس اور لاکر صرف جاویدانی سرٹیفکیٹ (یا عدالتی حکم) کے خلاف دیتا ہے۔', bank['sourceId']),
            step('Route: Succession Certificate → present SC + ID to the institution → access/transfer as directed.',
                 'راستہ: جاویدانی سرٹیفکیٹ → ادارے میں SC + شناختی کارڈ → ہدایت کے مطابق رسائی۔', bank['sourceId']),
        ],
        'next': [{'label': {'en': 'Open bank guide', 'ur': 'بینک رہنمائی'}, 'href': '/guides/bank-sc'}],
    },
]

src_ids = {s['id'] for s in json.load(open('knowledge/sources.json'))['sources']}

def collect_ids(obj):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == 'sourceId':
                yield v
            else:
                yield from collect_ids(v)
    elif isinstance(obj, list):
        for x in obj:
            yield from collect_ids(x)

bad = [i for i in collect_ids(flows) if i not in src_ids]
assert not bad, f'dangling sourceIds: {bad}'
pathlib.Path('knowledge/agent-flows.json').write_text(json.dumps(
    {'_meta': {'builtAt': '2026-12-01',
               'disclaimer': 'Educational guidance only — not legal advice. Confirm officially before acting.'},
     'flows': flows}, ensure_ascii=False, indent=1))
print('agent-flows:', len(flows), 'flows, all sourceIds valid')

# ── 3) doc-anatomy.json ─────────────────────────────────────────────────
def fld(name, en, ur):
    return {'name': name, 'purpose': {'en': en, 'ur': ur}}

anatomy = {
    '_meta': {
        'builtAt': '2026-12-01',
        'disclaimer': 'These blueprints explain the SHAPE of common Pakistani documents for learning only — not legal advice, not a drafted document. Confirm the current official format before filing.',
    },
    'kinds': [
        {
            'id': 'legal_notice',
            'title': {'en': 'Legal Notice', 'ur': 'قانونی نوٹس'},
            'fields': [
                fld('Parties', 'Who sends it and who receives it (full names, addresses).', 'بھیجنے والا اور وصول کنندہ (پورے نام، پتے)۔'),
                fld('Facts', 'What happened, in dated order — short numbered paragraphs.', 'کیا ہوا، تاریخوں کے ساتھ — مختصر نمبرڈ پیراگراف۔'),
                fld('Legal grounds', 'Which law/contract right is being invoked (with section if any).', 'کون سا قانون/حق استعمال ہو رہا ہے (سیکشن کے ساتھ)۔'),
                fld('Demand', 'Exactly what must be done and by when (commonly 7–15 days — confirm).', 'بالکل کیا کرنا ہے اور کب تک (عام طور پر 7–15 دن — تصدیق کریں)۔'),
                fld('Sender block', 'Advocate name, stamp, and registered-post dispatch details.', 'وکیل کا نام، اسٹامپ، رجسٹرڈ ڈاک کی تفصیل۔'),
            ],
            'usedFor': {'en': 'Demanding payment, possession, or correction before going to court.', 'ur': 'عدالت جانے سے پہلے ادائیگی، قبضہ یا درستگی کا مطالبہ۔'},
        },
        {
            'id': 'ombudsperson_complaint',
            'title': {'en': 'Ombudsperson Complaint (Women’s Property, Act X of 2021)', 'ur': 'Ombudsperson شکایت (خواتین کی جائیداد، Act X of 2021)'},
            'fields': [
                fld('Complainant', 'The woman deprived — name, contact; CNIC stays out of our tool.', 'محروم خاتون — نام، رابطہ؛ ہمارے آلہ میں CNIC نہیں رکھا جاتا۔'),
                fld('Property details', 'What property, where, and since when it is withheld.', 'کون سی جائیداد، کہاں، اور کب سے روکی جا رہی ہے۔'),
                fld('How deprived', 'Force, coercion, fraud, harassment, or refusal — with dates.', 'زور، دباؤ، دھوکہ، ہراسانی یا انکار — تاریخوں کے ساتھ۔'),
                fld('Relief sought', 'Restore possession, cancel illegal transfer, market rent.', 'قبضہ واپس، غیر قانونی منتقلی منسوخ، مارکیٹ کرایہ۔'),
                fld('Verification', 'Signed statement that the facts are true.', 'تصدیق کہ حقائق سچ ہیں۔'),
            ],
            'usedFor': {'en': 'FREE complaint to Ombudsperson Punjab — DC inquiry 15 days, order preferably 60 days.', 'ur': 'Ombudsperson Punjab کو مفت شکایت — DC تحقیق 15 دن، حکم ترجیحاً 60 دن۔'},
        },
        {
            'id': 'succession_petition',
            'title': {'en': 'Succession Petition / SC application', 'ur': 'وراثتی درخواست / SC اپلیکیشن'},
            'fields': [
                fld('Cause title', 'Court/authority name, case number area.', 'عدالت/ادارہ کا نام، مقدمہ نمبر کا حصہ۔'),
                fld('Heirs', 'All legal heirs with relationship and CNIC status.', 'تمام قانونی وارث تعلق اور CNIC حیثیت کے ساتھ۔'),
                fld('Death fact', 'Date of death + death certificate reference.', 'وفات کی تاریخ + شہادت نامہ حوالہ۔'),
                fld('Estate schedule', 'Assets list with values where known.', 'اثاثوں کی فہرست، جہاں معلوم ہو قیمت کے ساتھ۔'),
                fld('Prayer', 'What the court is asked to order (certificate/LoA).', 'عدالت سے کیا حکم چاہیے (سرٹیفکیٹ/LoA)۔'),
                fld('Verification', 'Oath/affidavit that contents are true.', 'قسم/ affidہویت کہ محتوا سچ ہے۔'),
            ],
            'usedFor': {'en': 'Getting the Succession Certificate or Letter of Administration.', 'ur': 'جاویدانی سرٹیفکیٹ یا خطِ مجازت حاصل کرنا۔'},
        },
        {
            'id': 'affidavit',
            'title': {'en': 'Affidavit', 'ur': 'قسم نامہ / affidہویت'},
            'fields': [
                fld('Deponent', 'Who is swearing — name, father/husband, address.', 'قسم دہندہ — نام، والد/شوہر، پتہ۔'),
                fld('Solemn affirmation', 'Standard opening: “I solemnly affirm and declare…”.', 'معیاری آغاز: “میں قسم کے ساتھ اعلان کرتا ہوں…”۔'),
                fld('Numbered facts', 'Each fact in its own numbered paragraph.', 'ہر حقائق الگ نمبرڈ پیراگراف میں۔'),
                fld('Verification', '“True to the best of my knowledge and belief”.', '“میری علم اور یقین کے مطابق سچ”۔'),
                fld('Before oath', 'Signed before an oath commissioner/first class magistrate.', 'قسم کمیشنر/پہلے درجے کے میجسٹریٹ کے سامنے دستخط۔'),
            ],
            'usedFor': {'en': 'Supporting any application where facts must be sworn.', 'ur': 'کسی بھی درخواست میں جہاں حقائق کی قسم ضروری ہو۔'},
        },
        {
            'id': 'intiqal_file',
            'title': {'en': 'Intiqal (land mutation) file', 'ur': 'انتقال (زمین کی منتقلی) فائل'},
            'fields': [
                fld('Application', 'Mutation application at the relevant revenue office.', 'تعلقہ محکمہ جائیداد میں منتقلی درخواست۔'),
                fld('5 documents', 'The PLRA/pakera document set for mutation.', 'PLRA/پکیرہ کی منتقلی دستاویزیں۔'),
                fld('Heir proof', 'Succession documents / SC where required for other assets.', 'وراثتی دستاویزیں / جہاں ضروری SC۔'),
                fld('Verification', 'Patwari/AC verification and publication/notice.', 'پٹواری/AC تصدیق اور اعلان/نوٹس۔'),
                fld('Tehsil order', 'Order entered in the record of rights.', 'تہsil حکم، حقِ ملکیت ریکارڈ میں درج۔'),
            ],
            'usedFor': {'en': 'Transferring land ownership after death (Punjab).', 'ur': 'وفات کے بعد زمین کی منتقلی (پنجاب)۔'},
        },
    ],
}
pathlib.Path('knowledge/doc-anatomy.json').write_text(
    json.dumps(anatomy, ensure_ascii=False, indent=1))
print('doc-anatomy:', len(anatomy['kinds']), 'kinds')

# ── 4) register dataset source ──────────────────────────────────────────
sp = pathlib.Path('knowledge/sources.json')
src = json.load(open(sp))
if not any(s['id'] == 'src-dataset-paklaw' for s in src['sources']):
    src['sources'].append({
        'id': 'src-dataset-paklaw',
        'publisher': 'Hugging Face · heyIamUmair (CC-BY-4.0)',
        'title': 'Pakistani Law Dataset — structured family/property acts (MFLO 1961, Transfer of Property, Limitation, PPC)',
        'url': 'https://huggingface.co/datasets/heyIamUmair/pakistani-law-family-criminal-property',
        'fetchedAt': '2026-12-01',
        'confidence': 'high',
    })
    sp.write_text(json.dumps(src, ensure_ascii=False, indent=2) + '\n')
print('sources total:', len(src['sources']))
