// Phase 6.5B — homepage + first-run copy, trilingual in ONE place.
// Rule G4: every string exists in en / ur / roman; Urdu is Nastaliq and the
// layout flips RTL through the existing dir="rtl" on <html>.
// Rule G2: plain words first, the technical term second in small text.

export type Tri = { en: string; ur: string; roman: string };

export const HOME = {
  heroKicker: {
    en: 'Inheritance, made clear',
    ur: 'وراثت — آسان زبان میں',
    roman: 'Wirasat — aasaan zaban mein'
  } as Tri,
  heroH1: {
    en: 'Someone passed away. Claim your rightful share — step by step.',
    ur: 'کسی کا انتقال ہو گیا؟ اپنا شرعی حصہ — قدم بہ قدم حاصل کریں۔',
    roman: 'Kisi ka inteqal ho gaya? Apna sharaee hissa — qadam ba qadam haasil karein.'
  } as Tri,
  heroSub: {
    en: 'MirasHaq works out each heir’s Islamic share, shows the exact government process for every asset, and prepares your application papers. Free. Private. Urdu or English.',
    ur: 'میراث حق ہر وارث کا شرعی حصہ نکالتا ہے، ہر جائیداد کا سرکاری طریقہ کار دکھاتا ہے، اور آپ کی درخواست کے کاغذات تیار کرتا ہے۔ مفت۔ نجی۔ اردو یا انگریزی۔',
    roman: 'MirasHaq har waris ka sharaee hissa nikalta hai, har jaidad ka sarkari tareeqa-e-kaar dikhata hai, aur aap ki darkhwast ke kaghazat tayyar karta hai. Muft. Niji. Urdu ya English.'
  } as Tri,
  ctaPrimary: {
    en: 'Start — tell us what happened',
    ur: 'شروع کریں — بتائیں کیا ہوا',
    roman: 'Shuru karein — batayein kya hua'
  } as Tri,
  ctaSecondary: {
    en: 'Just calculate shares',
    ur: 'صرف حصے نکالیں',
    roman: 'Sirf hisse nikalein'
  } as Tri,
  trustLine: {
    en: 'Free · No account · Your case stays on your device · Educational, not legal advice',
    ur: 'مفت · اکاؤنٹ نہیں · آپ کا کیس آپ کی ڈیوائس پر · تعلیمی، قانونی مشورہ نہیں',
    roman: 'Muft · Account nahi · Aap ka case aap ki device par · Taleemi, qanooni mashwara nahi'
  } as Tri,

  situationsTitle: {
    en: 'Start with your situation',
    ur: 'اپنی صورتحال سے شروع کریں',
    roman: 'Apni soorat-e-haal se shuru karein'
  } as Tri,
  situationsSub: {
    en: 'Pick the one that sounds like you. You can change it later.',
    ur: 'جو آپ سے ملتی ہو وہ چنیں۔ بعد میں بدل سکتے ہیں۔',
    roman: 'Jo aap se milti ho wo chunein. Baad mein badal sakte hain.'
  } as Tri,
  situations: [
    {
      id: 'held',
      title: { en: 'A relative holds everything and won’t divide', ur: 'ایک رشتہ دار سب کچھ روکے بیٹھا ہے اور تقسیم نہیں کرتا', roman: 'Aik rishtedar sab kuch rokay baitha hai aur taqseem nahi karta' },
      term: { en: 'your share (faraid) · possession (qabza)', ur: 'آپ کا شرعی حصہ (فرائض) · قبضہ', roman: 'aap ka sharaee hissa (faraid) · qabza' },
      href: '/agent?intent=get_share'
    },
    {
      id: 'numbers',
      title: { en: 'I just want the numbers', ur: 'مجھے صرف حصوں کے نمبر چاہیے', roman: 'Mujhe sirf hisson ke number chahiye' },
      term: { en: 'Islamic share calculator (faraid)', ur: 'شرعی حصوں کا حساب (فرائض)', roman: 'sharaee hisson ka hisaab (faraid)' },
      href: '/hisse'
    },
    {
      id: 'sold',
      title: { en: 'Property was sold or gifted without all heirs', ur: 'جائیداد سب وارثوں کی رضامندی کے بغیر بیچی یا ہبہ کی گئی', roman: 'Jaidad sab warison ki razamandi ke baghair bechi ya hiba ki gayi' },
      term: { en: 'transfer without consent (intiqal)', ur: 'رضامندی کے بغیر منتقلی (انتقال)', roman: 'razamandi ke baghair muntaqili (intiqal)' },
      href: '/agent?intent=challenge_transfer'
    },
    {
      id: 'papers',
      title: { en: 'I don’t know which papers I need', ur: 'مجھے معلوم نہیں کون سے کاغذات چاہیے', roman: 'Mujhe maloom nahi kaun se kaghazat chahiye' },
      term: { en: 'succession certificate · land transfer (intiqal)', ur: 'وراثت سرٹیفکیٹ · زمین کی منتقلی (انتقال)', roman: 'succession certificate · zameen ki muntaqili (intiqal)' },
      href: '/agent?intent=papers'
    }
  ],

  howTitle: {
    en: 'How it works',
    ur: 'یہ کیسے کام کرتا ہے',
    roman: 'Yeh kaise kaam karta hai'
  } as Tri,
  how: [
    {
      n: '1',
      en: 'Talk or type — in Urdu, Roman Urdu or English (voice works too)',
      ur: 'بولیں یا لکھیں — اردو، رومن اردو یا انگریزی میں (آواز بھی چلتی ہے)',
      roman: 'Bolein ya likhein — Urdu, Roman Urdu ya English mein (awaz bhi chalti hai)'
    },
    {
      n: '2',
      en: 'See every heir’s exact share and the real process for each asset — with sources',
      ur: 'ہر وارث کا درست حصہ اور ہر جائیداد کا اصل طریقہ کار — ماخذ کے ساتھ',
      roman: 'Har waris ka durust hissa aur har jaidad ka asli tareeqa-e-kaar — makhaz ke saath'
    },
    {
      n: '3',
      en: 'Download ready-to-file applications, check them, and submit at the office',
      ur: 'تیار درخواستیں ڈاؤن لوڈ کریں، جانچیں، اور دفتر میں جمع کروائیں',
      roman: 'Tayyar darkhwastein download karein, jaanchein, aur daftar mein jama karwayein'
    }
  ] as { n: string; en: string; ur: string; roman: string }[],

  getTitle: {
    en: 'What you get',
    ur: 'آپ کو کیا ملتا ہے',
    roman: 'Aap ko kya milta hai'
  } as Tri,
  get: [
    { en: 'Share sheet (PDF)', ur: 'حصوں کی شیٹ (PDF)', roman: 'Hisson ki sheet (PDF)' },
    { en: 'Document checklist', ur: 'کاغذات کی فہرست', roman: 'Kaghazat ki fehrist' },
    { en: 'Filled applications', ur: 'بھری ہوئی درخواستیں', roman: 'Bhari hui darkhwastein' },
    { en: 'Free help routes (helplines 1043 / 1099, ombudsperson)', ur: 'مفت مدد کے راستے (ہیلپ لائن 1043 / 1099، اومبڈسپرسن)', roman: 'Muft madad ke raaste (helpline 1043 / 1099, ombudsperson)' }
  ] as { en: string; ur: string; roman: string }[],

  trustTitle: {
    en: 'Why you can check us',
    ur: 'آپ ہماری جانچ کیوں کر سکتے ہیں',
    roman: 'Aap hamari jaanch kyun kar sakte hain'
  } as Tri,
  trustMath: {
    en: 'The math is done by a tested rules engine — AI never calculates shares.',
    ur: 'حساب ایک جانچے ہوئے رولز انجن سے ہوتا ہے — AI حصے کبھی نہیں نکالتا۔',
    roman: 'Hisaab aik jaanche hue rules engine se hota hai — AI hisse kabhi nahi nikalta.'
  } as Tri,
  trustSources: {
    en: 'Every fee, form and deadline carries its source and fetch date.',
    ur: 'ہر فیس، فارم اور مدت کے ساتھ اس کا ماخذ اور تاریخ موجود ہے۔',
    roman: 'Har fee, form aur muddat ke saath us ka makhaz aur tareekh mojood hai.'
  } as Tri,
  trustPrivacy: {
    en: 'No account, no CNIC, nothing uploaded — your case stays in this browser.',
    ur: 'کوئی اکاؤنٹ نہیں، کوئی سی آی سی نہیں، کچھ اپ لوڈ نہیں — کیس اسی براؤزر میں رہتا ہے۔',
    roman: 'Koi account nahi, koi CNIC nahi, kuch upload nahi — case isi browser mein rehta hai.'
  } as Tri,
  engineLabel: {
    en: 'Engine version',
    ur: 'انجن ورژن',
    roman: 'Engine version'
  } as Tri,
  nextCta: {
    en: 'Next: open the agent',
    ur: 'اگلا: ایجنٹ کھولیں',
    roman: 'Agla: agent kholein'
  } as Tri,
  // G5: no dead links — "Watch the demo" renders only when a video URL is set.
  demoVideoUrl: '' as string
};
