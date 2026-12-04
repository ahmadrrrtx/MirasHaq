// Phase 6.5B — agent first-run, guided intake, mode names and next-step copy.
// Trilingual in one place (G4). Plain words first, jargon second (G2).

export type Tri = { en: string; ur: string; roman: string };

export const AGENT_UI = {
  firstRunTitle: {
    en: 'What would you like to do?',
    ur: 'آپ کیا کرنا چاہتے ہیں؟',
    roman: 'Aap kya karna chahte hain?'
  } as Tri,
  firstRunSub: {
    en: 'Pick one. You can switch any time — nothing is sent until you press send.',
    ur: 'ایک چنیں۔ کبھی بھی بدل سکتے ہیں — بھیجنے تک کچھ نہیں جاتا۔',
    roman: 'Aik chunein. Kabhi bhi badal sakte hain — bhejne tak kuch nahi jata.'
  } as Tri,
  choiceGuided: { en: 'Tell me what happened', ur: 'بتائیں کیا ہوا', roman: 'Batayein kya hua' } as Tri,
  choiceGuidedSub: {
    en: 'Six short questions, one at a time',
    ur: 'چھ مختصر سوال، ایک ایک کر کے',
    roman: 'Chhe mukhtasar sawal, aik aik kar ke'
  } as Tri,
  choiceCalc: { en: 'Calculate shares', ur: 'حصے نکالیں', roman: 'Hisse nikalein' } as Tri,
  choiceCalcSub: {
    en: 'Straight to the calculator',
    ur: 'سیدھا حساب کی طرف',
    roman: 'Seedha hisaab ki taraf'
  } as Tri,
  choiceDemo: { en: 'See an example', ur: 'مثال دیکھیں', roman: 'Misaal dekhein' } as Tri,
  choiceDemoSub: {
    en: 'A complete worked case',
    ur: 'ایک مکمل حل شدہ کیس',
    roman: 'Aik mukammal hal shuda case'
  } as Tri,
  examplesTitle: { en: 'Or ask in your own words', ur: 'یا اپنے الفاظ میں پوچھیں', roman: 'Ya apne alfaz mein poochein' } as Tri,

  intakeTitle: { en: 'Answer one at a time', ur: 'ایک ایک جواب دیں', roman: 'Aik aik jawab dein' } as Tri,
  progressOf: { en: 'Question {n} of ~{total}', ur: 'سوال {n} از ~{total}', roman: 'Sawal {n} az ~{total}' } as Tri,
  intakeDone: { en: 'That is everything I need for the shares.', ur: 'حصوں کے لیے بس اتنا کافی ہے۔', roman: 'Hisson ke liye bas itna kaafi hai.' } as Tri,
  nextQ: { en: 'Next question', ur: 'اگلا سوال', roman: 'Agla sawal' } as Tri,
  goShares: { en: 'See the shares', ur: 'حصے دیکھیں', roman: 'Hisse dekhein' } as Tri,
  back: { en: 'Back', ur: 'واپس', roman: 'Wapas' } as Tri,
  skip: { en: 'Skip', ur: 'چھوڑیں', roman: 'Chhorein' } as Tri,
  askWhat: { en: 'Who passed away?', ur: 'کون انتقال کر گیا؟', roman: 'Kaun inteqal kar gaya?' } as Tri,

  q: {
    who: { en: 'Who passed away?', ur: 'کون انتقال کر گیا؟', roman: 'Kaun inteqal kar gaya?' } as Tri,
    province: { en: 'Which province?', ur: 'کون سا صوبہ؟', roman: 'Kaun sa sooba?' } as Tri,
    heirs: { en: 'Who is alive in the family?', ur: 'خاندان میں کون کون حیات ہے؟', roman: 'Khandan mein kaun kaun hayat hai?' } as Tri,
    parents: { en: 'Are the parents of the deceased alive?', ur: 'مرحوم کے والدین حیات ہیں؟', roman: 'Marhum ke walidain hayat hain?' } as Tri,
    siblings: { en: 'Any brothers or sisters of the deceased alive?', ur: 'مرحوم کے کوئی بھائی یا بہن حیات؟', roman: 'Marhum ke koi bhai ya behan hayat?' } as Tri,
    assets: { en: 'Which assets are involved?', ur: 'کون سی جائیدادیں شامل ہیں؟', roman: 'Kaun si jaidadein shamil hain?' } as Tri
  },

  chips: {
    him: { en: 'He passed away', ur: 'وہ انتقال کر گئے', roman: 'Wo inteqal kar gaye' } as Tri,
    her: { en: 'She passed away', ur: 'وہ انتقال کر گئیں', roman: 'Wo inteqal kar gayin' } as Tri,
    yes: { en: 'Yes', ur: 'جی ہاں', roman: 'Ji haan' } as Tri,
    no: { en: 'No', ur: 'نہیں', roman: 'Nahi' } as Tri,
    both: { en: 'Both alive', ur: 'دونوں حیات', roman: 'Dono hayat' } as Tri,
    motherOnly: { en: 'Mother only', ur: 'صرف والدہ', roman: 'Sirf walida' } as Tri,
    fatherOnly: { en: 'Father only', ur: 'صرف والد', roman: 'Sirf walid' } as Tri,
    none: { en: 'Neither alive', ur: 'کوئی حیات نہیں', roman: 'Koi hayat nahi' } as Tri
  },

  heirChips: {
    wife: { en: 'Wife', ur: 'بیوی', roman: 'Biwi' } as Tri,
    husband: { en: 'Husband', ur: 'شوہر', roman: 'Shohar' } as Tri,
    son: { en: 'Son', ur: 'بیٹا', roman: 'Beta' } as Tri,
    daughter: { en: 'Daughter', ur: 'بیٹی', roman: 'Beti' } as Tri,
    father: { en: 'Father', ur: 'والد', roman: 'Walid' } as Tri,
    mother: { en: 'Mother', ur: 'والدہ', roman: 'Walida' } as Tri,
    brother: { en: 'Brother', ur: 'بھائی', roman: 'Bhai' } as Tri,
    sister: { en: 'Sister', ur: 'بہن', roman: 'Behan' } as Tri,
    addOne: { en: 'Add one', ur: 'ایک مزید', roman: 'Aik mazeed' } as Tri
  },

  assetChips: {
    land: { en: 'Land', ur: 'زمین', roman: 'Zameen' } as Tri,
    house: { en: 'House', ur: 'مکان', roman: 'Makan' } as Tri,
    bank: { en: 'Bank account', ur: 'بینک اکاؤنٹ', roman: 'Bank account' } as Tri,
    car: { en: 'Vehicle', ur: 'گاڑی', roman: 'Gaari' } as Tri,
    gold: { en: 'Gold', ur: 'سونا', roman: 'Sona' } as Tri,
    shares: { en: 'Company shares', ur: 'کمپنی کے حصص', roman: 'Company ke hisse' } as Tri
  },

  // Plain-word mode names (jargon moved under Advanced)
  modeFast: { en: 'Fast answer', ur: 'فوری جواب', roman: 'Fori jawab' } as Tri,
  modeFull: { en: 'Full case', ur: 'مکمل کیس', roman: 'Mukammal case' } as Tri,
  modeWrite: { en: 'Write a guide', ur: 'رہنمائی لکھیں', roman: 'Rehnumai likhein' } as Tri,
  modeAdvanced: { en: 'Advanced', ur: 'ایڈوانس', roman: 'Advanced' } as Tri,
  modeFastTip: { en: 'One law, a straight answer', ur: 'ایک قانون، سیدھا جواب', roman: 'Aik qanoon, seedha jawab' } as Tri,
  modeFullTip: { en: 'Three laws plus a rights check (default)', ur: 'تین قوانین اور حقوق کی جانچ (ڈیفالٹ)', roman: 'Teen qawaneen aur huqooq ki jaanch (default)' } as Tri,
  modeWriteTip: { en: 'Drafts a sourced guide outline for review', ur: 'ماخذ کے ساتھ رہنمائی کا خاکہ، جانچ کے لیے', roman: 'Makhaz ke saath rehnumai ka khaka, jaanch ke liye' } as Tri,

  // G3 — one suggested next step per answer
  nextProcess: { en: 'Next: see the process', ur: 'اگلا: طریقہ کار دیکھیں', roman: 'Agla: tareeqa-e-kaar dekhein' } as Tri,
  nextPapers: { en: 'Next: prepare papers', ur: 'اگلا: کاغذات تیار کریں', roman: 'Agla: kaghazat tayyar karein' } as Tri,
  nextShares: { en: 'Next: see the shares', ur: 'اگلا: حصے دیکھیں', roman: 'Agla: hisse dekhein' } as Tri,
  nextDraft: { en: 'Next: open drafts', ur: 'اگلا: ڈرافٹ کھولیں', roman: 'Agla: drafts kholein' } as Tri,

  // Phase 6.5C — F1 case isolation, F8 slot progress, F5 provisional banner
  newCaseStarted: {
    en: 'New case started — the example case is closed and nothing from it carries over.',
    ur: 'نیا کیس شروع — مثال کا کیس بند، اس سے کچھ منتقل نہیں ہوا۔',
    roman: 'Naya case shuru — misaal ka case band, us se kuch muntaqil nahi hua.'
  } as Tri,
  conflictAsk: {
    en: 'This looks like a different situation from the case on screen. Start a new case, or add it to the current one?',
    ur: 'یہ اسکرین پر موجود کیس سے مختلف معلوم ہوتا ہے۔ نیا کیس شروع کریں یا موجودہ میں شامل کریں؟',
    roman: 'Yeh screen par mojood case se mukhtalif maloom hota hai. Naya case shuru karein ya mojooda mein shamil karein?'
  } as Tri,
  conflictNew: { en: 'Start a new case', ur: 'نیا کیس شروع کریں', roman: 'Naya case shuru karein' } as Tri,
  conflictAdd: { en: 'Add to this case', ur: 'اسی کیس میں شامل کریں', roman: 'Isi case mein shamil karein' } as Tri,
  demoBadge: { en: 'DEMO', ur: 'مثال', roman: 'DEMO' } as Tri,
  provisional: {
    en: 'Provisional — some heirs are still unknown',
    ur: 'عارضی — کچھ وارث ابھی معلوم نہیں',
    roman: 'Arzi — kuch waris abhi maloom nahi'
  } as Tri,
  askThis: { en: 'Answer this and I will refine the answer:', ur: 'یہ بتائیں تو جواب مزید درست ہو جائے گا:', roman: 'Yeh batayein to jawab mazeed durust ho jaye ga:' } as Tri,
  gateTitle: {
    en: 'Check these facts before we prepare your papers',
    ur: 'کاغذات تیار کرنے سے پہلے یہ حقائق جانچ لیں',
    roman: 'Kaghazat tayyar karne se pehle yeh haqaiq jaanch lein'
  } as Tri,

  // persistent step rail
  rail: {
    title: { en: 'Your case', ur: 'آپ کا کیس', roman: 'Aap ka case' } as Tri,
    facts: { en: 'Facts', ur: 'حقائق', roman: 'Haqaiq' } as Tri,
    shares: { en: 'Shares', ur: 'حصے', roman: 'Hisse' } as Tri,
    process: { en: 'Process', ur: 'طریقہ کار', roman: 'Tareeqa-e-kaar' } as Tri,
    papers: { en: 'Papers', ur: 'کاغذات', roman: 'Kaghazat' } as Tri
  },

  // tool card human lines
  toolHuman: {
    compute: { en: 'Calculated shares', ur: 'حصے نکالے', roman: 'Hisse nikale' } as Tri,
    law: { en: 'Checked the law', ur: 'قانون دیکھا', roman: 'Qanoon dekha' } as Tri,
    draft: { en: 'Prepared a draft', ur: 'ڈرافٹ تیار کیا', roman: 'Draft tayyar kiya' } as Tri,
    parse: { en: 'Read the family details', ur: 'خاندانی تفصیل پڑھی', roman: 'Khandani tafseel parhi' } as Tri,
    other: { en: 'Ran a check', ur: 'جانچ کی', roman: 'Jaanch ki' } as Tri,
    detail: { en: 'Details', ur: 'تفصیل', roman: 'Tafseel' } as Tri
  }
};
