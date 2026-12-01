// MirasHaq bilingual dictionary (en / ur) — plan-portal-v2 §6: full-platform language switch.
// Urdu copy is plain, everyday Urdu for Urdu-native readers with basic English.
export type Lang = 'en' | 'ur';

const en = {
  shell: {
    notice: 'Independent educational platform · not a government website · not legal advice',
    tagline: 'Pakistan ka sourced inheritance guide',
    searchPh: 'Search guides, fees, sources…',
    searchAria: 'Search guides, fees, sources',
    home: 'Home', guides: 'Guides', rights: 'Haqooq', sources: 'Sources',
    calculator: 'Hisse Calculator', demo: 'Demo', about: 'About',
    quickLinks: 'Quick links', notices: 'Notices', trust: 'Trust', connect: 'Connect',
    n1: 'Educational guidance only — not legal advice. Official confirmation required.',
    n2: 'This is an independent platform — not affiliated with any government body.',
    n3: 'No CNIC, documents or audio are stored; cases stay on your device.',
    t1: '14 sourced citations · fetched dates shown',
    t2: 'Deterministic engine · 36 tested vectors',
    t3: 'Engine v0.1.0 · disclaimer v1',
    t4: 'Last reviewed: 1 Dec 2026',
    c1: 'Full disclaimer & privacy', c2: 'About & how it works',
    copyright: '© 2026 MirasHaq · میراث حق — independent educational tool. Not legal advice, not a government service. Every claim on this site carries its source and date.',
    textSize: 'Text size', language: 'Language'
  },
  chooser: {
    kicker: 'Step 1 of 1',
    title: 'Apni zaban muntakhib karein',
    sub: 'Poora platform isi zaban mein khulega. Baad mein top bar se tabdeel kar sakte hain.',
    urduTitle: 'اردو',
    urduSample: 'اردو میں پڑھیں اور jawab dein',
    urduNote: 'Nastaliq font · poori tarah RTL',
    englishTitle: 'English',
    englishSample: 'Read and answer in English',
    englishNote: 'Simple English · easy to follow',
    hint: 'Choose carefully — this sets the language for everything.'
  },
  home: {
    kicker: 'MirasHaq · میراث حق',
    title1: 'Hissa bhi, rasta bhi —',
    titleAccent: 'sab source ke saath',
    sub: 'Marhum ke baad warison ka hissa (faraid) aur har asset ka asli rasta — bank, zameen, society, gari. Har daave ke saath source aur tareekh.',
    ctaFlow: 'Shuru karein — 5 sawaal, 60 seconds',
    ctaDemo: 'Demo dekhein',
    cardsTitle: 'Kya milega',
    cards: [
      { title: 'Hisse — hissa nikalein', ur: 'ہسّہ', desc: 'Faraid engine se exact hissay — rule names ke saath.', cta: 'Calculator kholein' },
      { title: 'Raasta — har asset ka rasta', ur: 'راستہ', desc: 'Bank → succession certificate · zameen → intiqal · gari → transfer.', cta: 'Guides dekhein' },
      { title: 'Papers — kaghazat ki list', ur: 'کاغذات', desc: 'Step-by-step list, fees aur helplines — sab source ke saath.', cta: 'Fee schedule' },
      { title: 'Haqooq — aapke huqooq', ur: 'حقوق', desc: 'Ombudsperson, women’s property acts — law pehle se aapke haq mein hai.', cta: 'Rights dekhein' }
    ],
    agentKicker: 'AI AGENT · LIVE',
    agentTitle: 'Miras Agent se baat karein',
    agentSub: 'Bolen ya likhein — agent khud baaki sawaal poochega aur family ka graph bana dega.',
    agentGreeting: 'Assalam-o-Alaikum! Main Miras Agent hoon. Apne marhum/marhuma aur warison ke baare mein aik jumla mein bataiye.',
    agentPlaceholder: 'Misal: Marhum ke baad ek biwi, do bete aur ek beti hai, walid walida zinda hain…',
    mic: 'Bolen (mic)', micStop: 'Rokein',
    file: 'Audio file',
    send: 'Agent ko bhejein',
    parsing: 'Agent soch raha hai…',
    needText: 'Kam az kam aik jumla likhein ya bolen.',
    parseFail: 'AI abhi available nahi — guided flow se 2 minute mein khud bharein.',
    understood: 'Agent ne samajh liya ✓ — confirm karein',
    micFail: 'Is browser me mic support nahi — audio file ya typing try karein.',
    micHear: 'Mic se sunai nahi diya — file ya typing try karein.',
    uploadFail: 'Upload fail — Web Speech ya type karein.',
    sttFail: 'STT unavailable — Web Speech ya type karein.',
    savedCases: 'Saved cases', deleteCase: 'Delete',
    noCases: 'Yahan aapke saved cases dikhenge — sirf is device par.',
    noticeEn: 'Educational guidance only — not legal advice. Har claim ke saath source aur date. Official confirmation se pehle amal na karein. Yeh mustaqil (independent) platform hai — kisi sarkari idaray se wabasta nahi.',
    noticeUr: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ Har claim ke saath source aur date. Official confirmation se pehle amal na karein. Yeh mustaqil platform hai — kisi sarkari idaray se wabasta nahi.',
    footerLine: 'No CNIC, no documents, no uploads stored · engine v0.1.0',
    sourcesMore: 'more sources indexed',
    langNote: 'Voice entry: Urdu / Roman / EN'
  },
  flow: {
    crumbCalc: 'Hisse Calculator',
    title: 'Guided entry — 4 aasan steps',
    steps: ['Marhum', 'Waris', 'Maal', 'Confirm'],
    agentBadge: 'Miras Agent pooch raha hai',
    marhumTitle: 'Marhum / Marhuma kaun tha?',
    marhumSub: 'Jis ke baad warisat khulti hai.',
    male: 'Marhum', female: 'Marhuma',
    warisTitle: 'Waris kaun hain?',
    warisSub: 'Tap karke add karein. Dobara tap = count barhega. Sirf zinda waris ginti mein.',
    alive: 'zinda', dead: 'marhoom',
    maalTitle: 'Maal aur jaayedaad',
    maalSub: 'Optional — jitna pata ho utna likhein. Ilaqah se legal route chunta hai.',
    jurisdiction: 'Ilaqah / Jurisdiction',
    addAsset: '+ Asset add karein',
    assetPh: 'label (e.g. HBL savings)',
    debts: 'Qarz / debts (PKR)', wasiyyah: 'Wasiyyah (max 1/3)',
    confirmTitle: 'Confirm karein',
    cMarhum: 'Marhum', cJur: 'Ilaqah', cWaris: 'Waris', cMaal: 'Maal', cDebts: 'Debts',
    noAsset: 'koi asset nahi — sirf shares',
    confirmNoticeEn: 'Educational guidance only — not legal advice. Your data stays on this device until you tap compute.',
    confirmNoticeUr: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ Aapka data is device par rehta hai jab tak aap compute na dabayein.',
    casePh: 'Case ka naam (optional)',
    save: '💾 Save case', savedOk: 'Saved on this device ✓', savedFail: 'Save failed (storage full?)',
    back: '← Wapas', next: 'Aage →',
    needHeir: 'Kam az kam 1 waris chahiye',
    reportCta: 'Report dekhein →',
    noCnic: 'No CNIC, no document upload — plain facts only.',
    homeLink: 'Home'
  },
  report: {
    crumbDemo: 'Demo report', crumbMine: 'Meri report',
    kicker: 'MirasHaq · میراث حق',
    titleEn: 'Report of Shares & Succession Route',
    titleUr: 'حصّوں اور راستے کی رپورٹ',
    subtitleDemo: 'Fictional family — engine demonstration',
    subtitleMine: 'Your case — saved on this device only',
    ref: 'Ref', date: 'Date',
    disclaimerEn: 'Educational guidance only — not legal advice. Figures are computed by a tested deterministic engine from the facts you entered; routes and fees come from dated public sources. Official confirmation is required before acting.',
    disclaimerUr: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ اعداد ٹیسٹ شدہ انجن نے aapki di hui facts se nikale hain; raste aur fees public sources se hain. Amal se pehle official confirmation zaroori hai.',
    contents: 'Contents',
    toc: [['hisse', '1. Hisse — shares'], ['raasta', '2. Raasta — routes'], ['papers', '3. Papers — documents'], ['haqooq', '4. Haqooq — rights'], ['sources', '5. Sources — citations']],
    sec: [
      { t: 'Hisse — your shares', u: 'ہسّہ — آپ کے حصے' },
      { t: 'Raasta — the road for every asset', u: 'راستہ — ہر اثاثے کا راستہ' },
      { t: 'Papers — what to collect', u: 'کاغذات — کیا جمع کرنا ہے' },
      { t: 'Haqooq — your rights', u: 'حقوق — آپ کے حقوق' },
      { t: 'Sources — every citation', u: 'ماخذ — ہر حوالہ' }
    ],
    copy: 'Copy', copied: 'Copied ✓', print: '🖨 Print / PDF',
    emptyTitle: 'Koi case nahi mila',
    emptyBody: 'Pehle guided flow mein facts bharein — 5 sawaal, 60 seconds.',
    ctaFlow: 'Guided flow kholein', ctaDemo: 'Demo dekhein',
    engineChip: 'engine', demoChip: 'DEMO'
  },
  rights: {
    crumb: 'Haqooq',
    title: 'Haqooq — your rights', titleUr: 'حقوق',
    sub: 'Jo qanoon aapko pehle se deta hai — har line ke saath uska statute ya judgment aur tareekh.',
    flagsHead: 'Rights & guarantees', ombudHead: 'Ombudsperson — provincial routes',
    noticeEn: 'Not legal advice. Filing a complaint is free of lawyer fees under these statutes — but timelines and vacancies change; confirm current status with the relevant department before filing.',
    noticeUr: 'قانونی مشورہ نہیں۔ Shikayat darj karna in qawaneen ke tehat muft hai — lekin deadlines aur vacancies badalti hain; filing se pehle current status department se confirm karein.'
  },
  sources: {
    crumb: 'Sources',
    title: 'Sources', titleUr: 'ماخذ',
    sub: 'MirasHaq mein har fee, route aur right in {n} sources se aata hai — fetched dates ke saath taake aap dobara verify kar sakein.',
    fetched: 'fetched',
    noticeEn: 'Sources are bundled at build time — MirasHaq never scrapes government sites at runtime. Found a link dead or a figure changed? Tell us on Discord so we can re-fetch and re-date it.',
    noticeUr: 'Sources build ke waqt bundle hote hain — MirasHaq government sites ko runtime par scrape nahi karta. Link murda ya figure badla ho to Discord par batayein.'
  },
  about: {
    crumb: 'About',
    title: 'About MirasHaq', titleUr: 'تعارف',
    howHead: 'How it works',
    how: [
      'You speak or type the family facts (Urdu / Roman / English) — CNIC-like numbers are masked before any AI sees them.',
      'AI only parses your sentence into a structured family graph — it never does the maths.',
      'A deterministic faraid engine (36 tested vectors, Hanafi rules) computes exact fractions.',
      'The bundled knowledge pack turns shares into routes, papers, fees and rights — each card stamped with its source.',
      'If AI is offline, the guided flow and engine still work — the core never depends on a vendor.'
    ],
    faqHead: 'FAQ',
    faq: [
      { q: 'Is this a government website?', a: 'No. MirasHaq is an independent educational platform — not affiliated with NADRA, any court, or any government body. It links to official sources so you can confirm everything yourself.' },
      { q: 'Is this legal advice?', a: 'No — educational guidance only. Contested or large estates should go to a lawyer; some routes go to the ombudsperson (see Haqooq).' },
      { q: 'Do you store my family’s data?', a: 'No accounts, no servers for case data. Saved cases live in your browser on this device only. CNIC-like numbers are masked before any AI call.' }
    ],
    projectHead: 'Project',
    project: 'Built for Buildathon ’26 (Google Cloud credits proof attached in submission). Engine: vendored islamic-utils (MIT, attribution in NOTICE) + Pakistan-specific patches. Full docs live in the repository.',
    links: 'Full disclaimer & privacy → · Sources →',
    noticeEn: 'Built by a small team with AI agents doing the heavy lifting — but rules do the math, and every claim carries a source. Correctness over theatre.',
    noticeUr: 'AI agents ne kaam kiya lekin hisaab qawaneen (rules) karte hain — har daave ka source hai. Dikhawa nahi, durusti.'
  },
  disclaimer: {
    crumb: 'Disclaimer',
    title: 'Disclaimer & privacy', titleUr: 'ڈسکلیمر',
    d1En: 'Educational guidance only — not legal advice. MirasHaq explains statutory processes and classical faraid rules with sources. It does not replace a lawyer, a court, NADRA, or any authority. Confirm everything official before acting.',
    d1Ur: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ MirasHaq qawaneen ke amal aur faraid ke qawaneen sources ke saath samjhata hai. Yeh wakil, adalat, NADRA ya kisi idaray ka substitute nahi. Amal se pehle har cheez official confirm karein.',
    d2En: 'Not a government website. MirasHaq is an independent educational project — not affiliated with, endorsed by, or operated by any government body of Pakistan. Official sites end in .gov.pk — always confirm on the official domain.',
    d2Ur: 'Sarkari website nahi. MirasHaq mustaqil tajziati project hai — Pakistan ke kisi bhi sarkari idaray se wabasta nahi, na uski taraf se. Sarkari sites .gov.pk par khatam hoti hain — hamesha official domain par confirm karein.',
    s1: 'No legal relationship', s1b: 'Use of MirasHaq creates no lawyer–client relationship. Estate disputes, wills, and contested successions require qualified counsel.',
    s1bUr: 'MirasHaq use karne se wakil–muqil ka rishta nahi banta. Jhagre wale mamlat, wasiyyat aur contested warisat ke liye qualified counsel zaroori hai.',
    s2: 'Sources & accuracy', s2b: 'Every claim card shows its source and fetch date. Laws, fees and procedures change — figures here are date-stamped and must be re-verified with the issuing office.',
    s2bUr: 'Har claim card par source aur fetch date hai. Qawaneen, fees aur tareeqay badalte hain — yahan ki dates ke saath figures issuing office se dobara verify karein.',
    s3: 'Privacy',
    s3list: [
      'No accounts. No case data leaves your device (saved cases = browser storage only).',
      'CNIC-like numbers and mobile numbers are masked before any AI provider call.',
      'No documents, no audio recordings are stored (voice files are transcribed and discarded).',
      'AI providers: Gemini → Groq → offline fallback; prompts contain only masked, non-identifying family facts.'
    ],
    s3listUr: [
      'Koi account nahi. Case data device se bahar nahi jaata (sirf browser storage).',
      'CNIC-jaise number AI call se pehle mask ho jaate hain.',
      'Koi document ya audio record nahi hota (awaaz transcribe hokar delete ho jaati hai).',
      'AI: Gemini → Groq → offline; prompts mein sirf masked family facts jaate hain.'
    ],
    s4: 'Engine', s4b: 'Shares are computed by a deterministic engine (36 tested vectors), not by an AI model. AI only parses your sentence and explains results. Engine version and disclaimer ID are stamped on every report.',
    s4bUr: 'Hissay deterministic engine (36 tested vectors) nikalta hai — AI nahi. AI sirf jumla samajhta hai aur result explain karta hai. Har report par engine version aur disclaimer ID hota hai.'
  },
  search: {
    crumb: 'Search',
    title: 'Search',
    ph: 'e.g. intiqal, fee, ombudsperson, FRC…',
    hint: 'Type at least 2 characters — guides aur sources dono search hote hain.',
    noHits: 'Kuch nahi mila — “intiqal”, “fee”, “ombudsperson” ya “FRC” try karein.',
    results: 'result(s) · bundled index, last reviewed 1 Dec 2026',
    kindGuide: 'Guide', kindSource: 'Source',
    loading: 'Loading search…',
    notice: 'Search runs entirely in your browser over the bundled guide + source index — nothing is sent to a server.',
    label: 'Search query'
  },
  notfound: {
    title: 'Yeh page mojood nahi',
    sub: 'The page you asked for isn’t here — link purana ho sakta hai.',
    cta: 'Home par wapas jayein'
  },
  guides: {
    crumb: 'Guides',
    title: 'Guides', titleUr: 'رہنمائی',
    sub: 'Har asset ka rasta, kaghazat aur official fees — sourced, date-stamped guides.',
    read: 'Padhein →',
    steps: 'Steps',
    noticeEn: 'Educational guidance only — not legal advice. Re-confirm fees and formats with the issuing office before you pay or sign.',
    noticeUr: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ Adaigi ya dastkhat se pehle fees aur form issuing office se dobara confirm karein.',
    hubNotice: 'Yeh guides wohi bundled knowledge pack use karti hain jo report use karti hai — Sources par har claim ki date ke saath.',
    prev: '← Sab guides', next: 'Apna hissa nikalein →',
    label: 'Details'
  },
  navAria: { main: 'Main', breadcrumb: 'Breadcrumb' }
};

export type Dict = typeof en;

const ur: Dict = {
  shell: {
    notice: 'مستقل تعلیمی پلیٹ فارم · سرکاری ویب سائٹ نہیں · قانونی مشورہ نہیں',
    tagline: 'پاکستان کا ماخذ-والا وراثتی رہنما',
    searchPh: 'رہنمائی، فیس، ماخذ تلاش کریں…',
    searchAria: 'رہنمائی، فیس، ماخذ تلاش کریں',
    home: 'ہوم', guides: 'رہنمائی', rights: 'حقوق', sources: 'ماخذ',
    calculator: 'حساب', demo: 'ڈیمو', about: 'تعارف',
    quickLinks: 'فوری روابط', notices: 'انتباہات', trust: 'اعتماد', connect: 'رابطہ',
    n1: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ سرکاری تصدیق لازمی ہے۔',
    n2: 'یہ مستقل پلیٹ فارم ہے — کسی سرکاری ادارے سے وابستہ نہیں۔',
    n3: 'کوئی سی آی سی، دستاویز یا آواز محفوظ نہیں؛ کیس صرف آپ کی ڈیوائس پر۔',
    t1: '14 ماخذ-والے حوالے · تاریخیں موجود',
    t2: 'محدد انجن · 36 ٹیسٹ ویکٹرز',
    t3: 'انجن v0.1.0 · ڈسکلیمر v1',
    t4: 'آخری جانچ: 1 دسمبر 2026',
    c1: 'مکمل ڈسکلیمر اور پرائیویسی', c2: 'تعارف اور کیس کام کرتا ہے',
    copyright: '© 2026 MirasHaq · میراث حق — مستقل تعلیمی آلہ۔ قانونی مشورہ نہیں، سرکاری خدمت نہیں۔ اس سائٹ ہر دعوے کا ساتھ اس کا ماخذ اور تاریخ ہے۔',
    textSize: 'حرف کا سائز', language: 'زبان'
  },
  chooser: {
    kicker: 'مرحلہ 1 / 1',
    title: 'اپنی زبان منتخب کریں',
    sub: 'پورا پلیٹ فارم اسی زبان میں کھلے گا۔ بعد میں اوپر والی بار سے تبدیل کر سکتے ہیں۔',
    urduTitle: 'اردو',
    urduSample: 'اردو میں پڑھیں اور جواب دیں',
    urduNote: 'نستعلیق فونٹ · مکمل دائیں سے بائیں',
    englishTitle: 'English',
    englishSample: 'اردو میں پڑھنا مشکل ہو تو English منتخب کریں',
    englishNote: 'سادہ انگریزی · آسان ہدایات',
    hint: 'غور سے منتخب کریں — یہ سب کچھ کی زبان طے کرے گی۔'
  },
  home: {
    kicker: 'MirasHaq · میراث حق',
    title1: 'حصّہ بھی، راستہ بھی —',
    titleAccent: 'سب ماخذ کے ساتھ',
    sub: 'مرحوم کے بعد ورثے کا حصّہ (فراد) اور ہر اثاثے کا اصل راستہ — بینک، زمائن، سوسائٹی، گاڑی۔ ہر دعوے کے ساتھ ماخذ اور تاریخ۔',
    ctaFlow: 'شروع کریں — 5 سوال، 60 سیکنڈ',
    ctaDemo: 'ڈیمو دیکھیں',
    cardsTitle: 'کیا ملے گا',
    cards: [
      { title: 'حساب — حصّہ نکالیں', ur: 'ہسّہ', desc: 'فرادی انجن سے بالکل درست حصے — قاعدے کے نام کے ساتھ۔', cta: 'کیلکولیٹر کھولیں' },
      { title: 'راستہ — ہر اثاثے کا راستہ', ur: 'راستہ', desc: 'بینک → جانشینی سرٹیفکیٹ · زمین → انتقال · گاڑی → منتقلی۔', cta: 'رہنمائی دیکھیں' },
      { title: 'کاغذات — فہرست', ur: 'کاغذات', desc: 'قدم-بہ-قدم فہرست، فیس اور ہیلپ لائن — سب ماخذ کے ساتھ۔', cta: 'فیس فہرست' },
      { title: 'حقوق — آپ کے حقوق', ur: 'حقوق', desc: 'ombudsperson، خواتین کے پراپرٹی قوانین — قانون پہلے سے آپ کے حق میں ہے۔', cta: 'حقوق دیکھیں' }
    ],
    agentKicker: 'AI ایجنٹ · لائیو',
    agentTitle: 'Miras Agent سے بات کریں',
    agentSub: 'بولیں یا لکھیں — ایجنٹ خود باقی سوال پوچھے گا اور خاندان کا گراف بنا دے گا۔',
    agentGreeting: 'السلام علیکم! میں Miras Agent ہوں۔ اپنے مرحوم/مرحومہ اور ورثے کے بارے میں ایک جملے میں بتائیں۔',
    agentPlaceholder: 'مثال: مرحوم کے بعد ایک بیوی، دو بیٹے اور ایک بیٹی ہے، والد والدہ زندہ ہیں…',
    mic: 'بولیں (مائیک)', micStop: 'روکیں',
    file: 'آڈیو فائل',
    send: 'ایجنٹ کو بھیجیں',
    parsing: 'ایجنٹ سوچ رہا ہے…',
    needText: 'کم-از-کم ایک جملہ لکھیں یا بولیں۔',
    parseFail: 'AI ابھی دستیاب نہیں — گائیڈڈ فلو سے 2 منٹ میں خود بھریں۔',
    understood: 'ایجنٹ نے سمجھ لیا ✓ — تصدیق کریں',
    micFail: 'اس براؤزر میں مائیک سپورٹ نہیں — آڈیو فائل یا ٹائپنگ کریں۔',
    micHear: 'مائیک سے سنائی نہیں دیا — فائل یا ٹائپنگ کریں۔',
    uploadFail: 'آپ لوڈ نہیں ہوا — مائیک یا ٹائپنگ آزمائیں۔',
    sttFail: 'صوتی-متن دستیاب نہیں — مائیک یا ٹائپنگ کریں۔',
    savedCases: 'محفوظ کیس', deleteCase: 'حذف کریں',
    noCases: 'یہاں آپ کے محفوظ کیس دکھیں گے — صرف اسی ڈیوائس پر۔',
    noticeEn: 'Educational guidance only — not legal advice. Har claim ke saath source aur date. Official confirmation se pehle amal na karein. Yeh mustaqil platform hai — kisi sarkari idaray se wabasta nahi.',
    noticeUr: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ ہر دعوے کے ساتھ ماخذ اور تاریخ۔ سرکاری تصدیق سے پہلے عمل نہ کریں۔ یہ مستقل پلیٹ فارم ہے — کسی سرکاری ادارے سے وابستہ نہیں۔',
    footerLine: 'کوئی سی آی سی، دستاویز یا اپ لوڈ محفوظ نہیں · انجن v0.1.0',
    sourcesMore: 'اور ماخذ اندیکس میں',
    langNote: 'آواز: اردو / رومانی / انگریزی'
  },
  flow: {
    crumbCalc: 'حساب',
    title: 'گائیڈڈ اندراج — 4 آسان مراحل',
    steps: ['مرحوم', 'وارث', 'مال', 'تصدیق'],
    agentBadge: 'Miras Agent پوچھ رہا ہے',
    marhumTitle: 'مرحوم / مرحومہ کون تھا؟',
    marhumSub: 'جس کے بعد وراثت کھلتی ہے۔',
    male: 'مرحوم', female: 'مرحومہ',
    warisTitle: 'ورثہ کون ہیں؟',
    warisSub: 'ٹیپ کرکے شامل کریں۔ دوبارہ ٹیپ = تعداد بڑھے گی۔ صرف زندہ ورثہ گنتی میں۔',
    alive: 'زندہ', dead: 'مرحوم',
    maalTitle: 'مال اور جائیداد',
    maalSub: 'اختیاری — جتنا معلوم ہو لکھیں۔ علاقہ قانونی راستہ چنتا ہے۔',
    jurisdiction: 'علاقہ / Jurisdiction',
    addAsset: '+ ایسٹ ڈالیں',
    assetPh: 'نام (مثلاً HBL بچت)',
    debts: 'قرض / debts (PKR)', wasiyyah: 'وصیت (زیادہ سے زیادہ 1/3)',
    confirmTitle: 'تصدیق کریں',
    cMarhum: 'مرحوم', cJur: 'علاقہ', cWaris: 'ورثہ', cMaal: 'مال', cDebts: 'قرض',
    noAsset: 'کوئی ایسٹ نہیں — صرف حصے',
    confirmNoticeEn: 'Educational guidance only — not legal advice. Aapka data is device par rehta hai jab tak aap compute na dabayein.',
    confirmNoticeUr: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ آپ کا ڈیٹا اسی ڈیوائس پر رہتا ہے جب تک آپ compute نہ دبائیں۔',
    casePh: 'کیس کا نام (اختیاری)',
    save: '💾 کیس محفوظ کریں', savedOk: 'اس ڈیوائس پر محفوظ ✓', savedFail: 'محفوظ نہیں ہوا (جگہ ختم؟)',
    back: '← واپس', next: 'آگے →',
    needHeir: 'کم-از-کم 1 ورثہ چاہیے',
    reportCta: 'رپورٹ دیکھیں →',
    noCnic: 'کوئی سی آی سی، دستاویز اپ لوڈ نہیں — صرف سادہ حقائق۔',
    homeLink: 'ہوم'
  },
  report: {
    crumbDemo: 'ڈیمو رپورٹ', crumbMine: 'میری رپورٹ',
    kicker: 'MirasHaq · میراث حق',
    titleEn: 'حصّوں اور راستے کی رپورٹ',
    titleUr: 'Report of Shares & Succession Route',
    subtitleDemo: 'فرضی خاندان — انجن کی نمائش',
    subtitleMine: 'آپ کا کیس — صرف اسی ڈیوائس پر محفوظ',
    ref: 'حوالہ', date: 'تاریخ',
    disclaimerEn: 'Educational guidance only — not legal advice. Aapne di hui facts par tested engine ne hissay nikale hain; raste aur fees dated public sources se hain. Amal se pehle official confirmation zaroori hai.',
    disclaimerUr: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ اعداد ٹیسٹ شدہ انجن نے آپ کی دی گئی حقائق سے نکالے؛ راستے اور فیس تاریخ-والے عوامی ماخذ سے۔ عمل سے پہلے سرکاری تصدیق ضروری ہے۔',
    contents: 'فہرست',
    toc: [['hisse', '1. حصّے'], ['raasta', '2. راستے'], ['papers', '3. کاغذات'], ['haqooq', '4. حقوق'], ['sources', '5. ماخذ']],
    sec: [
      { t: 'حصّے — آپ کے حصے', u: 'Hisse — your shares' },
      { t: 'راستے — ہر اثاثے کا راستہ', u: 'Raasta — route for every asset' },
      { t: 'کاغذات — کیا جمع کرنا ہے', u: 'Papers — what to collect' },
      { t: 'حقوق — آپ کے حقوق', u: 'Haqooq — your rights' },
      { t: 'ماخذ — ہر حوالہ', u: 'Sources — every citation' }
    ],
    copy: 'کاپی', copied: 'کاپی ہو گیا ✓', print: '🖨 پرنٹ / PDF',
    emptyTitle: 'کوئی کیس نہیں ملا',
    emptyBody: 'پہلے گائیڈڈ فلو میں حقائق بھریں — 5 سوال، 60 سیکنڈ۔',
    ctaFlow: 'گائیڈڈ فلو کھولیں', ctaDemo: 'ڈیمو دیکھیں',
    engineChip: 'انجن', demoChip: 'ڈیمو'
  },
  rights: {
    crumb: 'حقوق',
    title: 'حقوق — آپ کے حقوق', titleUr: 'Haqooq',
    sub: 'جو قانون آپکو پہلے سے دیتا ہے — ہر سطر کے ساتھ اس کا قانون یا فیصلہ اور تاریخ۔',
    flagsHead: 'حقوق اور ضمانتیں', ombudHead: 'ombudsperson — صوبائی راستے',
    noticeEn: 'Not legal advice. Shikayat darj karna in qawaneen ke tehat muft hai — lekin deadlines aur vacancies badalti hain; filing se pehle current status department se confirm karein.',
    noticeUr: 'قانونی مشورہ نہیں۔ شکایت درج کرنا ان قوانین کے تحت مفت ہے — لیکن ڈیڈ لائن اور ویکنسیں بدلیں گی؛ دائرہ کار سے پہلے صورتحال محکمے سے تصدیق کریں۔'
  },
  sources: {
    crumb: 'ماخذ',
    title: 'ماخذ', titleUr: 'Sources',
    sub: 'MirasHaq میں ہر فیس، راستہ اور حق in {n} ماخذ سے آتا ہے — تاریخوں کے ساتھ تاکہ آپ دوبارہ چیک کر سکیں۔',
    fetched: 'Fetch تاریخ',
    noticeEn: 'Sources build ke waqt bundle hote hain — MirasHaq government sites ko runtime par scrape nahi karta. Link murda ya figure badla ho to Discord par batayein.',
    noticeUr: 'ماخذ بلڈ کے وقت بندل ہوتے ہیں — MirasHaq سرکاری ویب سائٹس کو وقت-کاری پر نہیں کھینچتا۔ لنک مردہ یا رقم بدلی ہو تو Discord پر بتائیں۔'
  },
  about: {
    crumb: 'تعارف',
    title: 'MirasHaq کے بارے میں', titleUr: 'About',
    howHead: 'یہ کیسے کام کرتا ہے',
    how: [
      'آپ خاندان کے حقائق بول کر یا لکھ کر دیں (اردو / رومانی / انگریزی) — سی آی سی جیسے نمبر AI سے پہلے mask ہو جاتے ہیں۔',
      'AI صرف جملے کو ترتیب-والے خاندان میں بدلتا ہے — حساب وہ نہیں کرتا۔',
      'محدد فریدی انجن (36 ٹیسٹ ویکٹرز، حنفی قواعد) بالکل درست حصے نکالتا ہے۔',
      'بندل شدہ نالج پیک حصوں کو راستوں، کاغذات، فیسوں اور حقوق میں بدلتا ہے — ہر کارڈ پر اس کا ماخذ۔',
      'AI آف لائن ہو تو گائیڈڈ فلو اور انجن پھر بھی چلتے ہیں — بنیاد کسی وینڈر پر منحصر نہیں۔'
    ],
    faqHead: 'سوالات',
    faq: [
      { q: 'کیا یہ سرکاری ویب سائٹ ہے؟', a: 'نہیں۔ MirasHaq مستقل تعلیمی پلیٹ فارم ہے — NADRA، عدالت یا کسی سرکاری ادارے سے وابستہ نہیں۔ ہم سرکاری ماخذ سے جوڑتے ہیں تاکہ آپ خود تصدیق کر سکیں۔' },
      { q: 'کیا یہ قانونی مشورہ ہے؟', a: 'نہیں — صرف تعلیمی رہنمائی۔ جھگڑے والے یا بڑے وراثت کے وکیل سے جائیں؛ کچھ راستے ombudsperson کے پاس جاتے ہیں (حقوق دیکھیں)۔' },
      { q: 'کیا آپ خاندان کا ڈیٹا رکھتے ہیں؟', a: 'کوئی اکاؤنٹ نہیں، کیس ڈیٹا کے لیے سرور نہیں۔ محفوظ کیس صرف اس براؤزر میں اسی ڈیوائس پر۔ سی آی سی جیسے نمبر AI سے پہلے mask ہوتے ہیں۔' }
    ],
    projectHead: 'پروجیکٹ',
    project: 'Buildathon ’26 کے لیے بنایا گیا (Google Cloud credits کا ثبوت submission میں ہے)۔ انجن: vendored islamic-utils (MIT، NOTICE میں attribution) + پاکستانی اصلاحیں۔ مکمل دستاویزز ریپو میں ہیں۔',
    links: 'مکمل ڈسکلیمر اور پرائیویسی → · ماخذ →',
    noticeEn: 'AI agents ne kaam kiya lekin hisaab rules karte hain — har daave ka source hai. Dikhawa nahi, durusti.',
    noticeUr: 'AI ایجنٹوں نے کام کیا لیکن حساب قاعدے کرتے ہیں — ہر دعوے کا ماخذ ہے۔ دکھاوا نہیں، درستی۔'
  },
  disclaimer: {
    crumb: 'ڈسکلیمر',
    title: 'ڈسکلیمر اور پرائیویسی', titleUr: 'Disclaimer',
    d1En: 'Educational guidance only — not legal advice. MirasHaq qawaneen ke amal aur faraid ke qawaneen sources ke saath samjhata hai. Yeh wakil, adalat, NADRA ya kisi idaray ka substitute nahi. Amal se pehle har cheez official confirm karein.',
    d1Ur: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ MirasHaq قانونی طریقہ کار اور فرید کے قاعدے ماخذ کے ساتھ سمجھاتا ہے۔ یہ وکیل، عدالت، NADRA یا کسی ادارے کا بدل نہیں۔ عمل سے پہلے ہر چیز سرکاری طور پر چیک کریں۔',
    d2En: 'Sarkari website nahi. MirasHaq mustaqil tajziati project hai — Pakistan ke kisi bhi sarkari idaray se wabasta nahi. Sarkari sites .gov.pk par khatam hoti hain — hamesha official domain par confirm karein.',
    d2Ur: 'سرکاری ویب سائٹ نہیں۔ MirasHaq مستقل تعلیمی منصوبہ ہے — پاکستان کے کسی بھی سرکاری ادارے سے وابستہ نہیں۔ سرکاری سائٹس .gov.pk پر ختم ہوتی ہیں — ہمیشہ آفیشل ڈومین پر چیک کریں۔',
    s1: 'کوئی قانونی رشتہ نہیں', s1b: 'MirasHaq استعمال کرنے سے وکیل–موکل کا رشتہ نہیں بنتا۔ وراثت کے جھگڑے، وصیت اور تنازعہ وراثت کے لیے مستند مشیر ضروری ہے۔',
    s1bUr: 'MirasHaq استعمال کرنے سے وکیل–موکل کا رشتہ نہیں بنتا۔ وراثت کے جھگڑے، وصیت اور تنازعہ وراثت کے لیے مستند مشیر ضروری ہے۔',
    s2: 'ماخذ اور درستگی', s2b: 'ہر دعوے کے کارڈ پر اس کا ماخذ اور تاریخ ہے۔ قوانین، فیس اور طریقے بدل جاتے ہیں — یہاں کی تاریخ-والے اعداد دفتر سے دوبارہ چیک کریں۔',
    s2bUr: 'ہر دعوے کے کارڈ پر اس کا ماخذ اور تاریخ ہے۔ قوانین، فیس اور طریقے بدل جاتے ہیں — یہاں کی تاریخ-والے اعداد دفتر سے دوبارہ چیک کریں۔',
    s3: 'پرائیویسی',
    s3list: [
      'No accounts. Case data device se bahar nahi jaata (sirf browser storage).',
      'CNIC-jaise number AI call se pehle mask ho jaate hain.',
      'Koi document ya audio record nahi hota (awaaz transcribe hokar delete ho jaati hai).',
      'AI: Gemini → Groq → offline; prompts mein sirf masked family facts jaate hain.'
    ],
    s3listUr: [
      'کوئی اکاؤنٹ نہیں۔ کیس ڈیٹا ڈیوائس سے باہر نہیں جاتا (صرف براؤزر اسٹوریج)۔',
      'سی آی سی جیسے نمبر AI کال سے پہلے mask ہو جاتے ہیں۔',
      'کوئی دستاویز یا آواز محفوظ نہیں ہوتی (تقریر لکھ کر مٹا دی جاتی ہے)۔',
      'AI: Gemini → Groq → آف لائن؛ پرامپٹ میں صرف mask شدہ خاندانی حقائق جاتے ہیں۔'
    ],
    s4: 'انجن', s4b: 'Hissay محدد انجن (36 ٹیسٹ ویکٹرز) نکالتے ہیں — AI نہیں۔ AI صرف جملہ سمجھتا ہے اور نتیجہ سمجھاتا ہے۔ ہر رپورٹ پر انجن ورژن اور ڈسکلیمر ID ہوتی ہے۔',
    s4bUr: 'حصے محدد انجن (36 ٹیسٹ ویکٹرز) نکالتے ہیں — AI نہیں۔ AI صرف جملہ سمجھتا ہے اور نتیجہ سمجھاتا ہے۔ ہر رپورٹ پر انجن ورژن اور ڈسکلیمر ID ہوتی ہے۔'
  },
  search: {
    crumb: 'تلاش',
    title: 'تلاش',
    ph: 'مثلاً انتقال، فیس، ombudsperson، FRC…',
    hint: 'کم-از-کم 2 حروف لکھیں — رہنمائی اور ماخذ دونوں تلاش ہوتے ہیں۔',
    noHits: 'کچھ نہیں ملا — “انتقال”، “فیس” یا “وصیت” آزمائیں۔',
    results: 'نتائج · بندل شدہ اندیکس، آخری جانچ 1 دسمبر 2026',
    kindGuide: 'رہنمائی', kindSource: 'ماخذ',
    loading: 'تلاش لوڈ ہو رہا ہے…',
    notice: 'تلاش مکمل طور پر آپ کے براؤزر میں چلتا ہے — کچھ بھی سرور پر نہیں جاتا۔',
    label: 'تلاش کی عبارت'
  },
  notfound: {
    title: 'یہ صفحہ موجود نہیں',
    sub: 'آپ جو صفحہ چاہتے تھے وہ یہاں نہیں — لنک پرانا ہو سکتا ہے۔',
    cta: 'ہوم پر واپس جائیں'
  },
  guides: {
    crumb: 'رہنمائی',
    title: 'رہنمائی', titleUr: 'Guides',
    sub: 'ہر اثاثے کا راستہ، کاغذات اور سرکاری فیس — ماخذ-والی، تاریخ-والی رہنمائیاں۔',
    read: 'پڑھیں →',
    steps: 'اقدامات',
    noticeEn: 'Educational guidance only — not legal advice. Adaigi ya dastkhat se pehle fees aur form issuing office se dobara confirm karein.',
    noticeUr: 'صرف تعلیمی رہنمائی — قانونی مشورہ نہیں۔ ادائیگی یا دستخط سے پہلے فیس اور فارم اس office سے دوبارہ تصدیق کریں۔',
    hubNotice: 'یہ رہنمائیں وہی بندل شدہ نالج پیک استعمال کرتی ہیں جو رپورٹ استعمال کرتی ہے — ماخذ پر ہر دعوے کی تاریخ کے ساتھ۔',
    prev: '← تمام رہنمائیاں', next: 'اپنا حصّہ نکالیں →',
    label: 'تفصیل'
  },
  navAria: { main: 'مرکزی', breadcrumb: 'راستہ نمائی' }
};

export const DICT: Record<Lang, Dict> = { en, ur };

export function pick<T extends { en: string; urdu?: string }>(lang: Lang, o: T): string {
  return lang === 'ur' && o.urdu ? o.urdu : o.en;
}
