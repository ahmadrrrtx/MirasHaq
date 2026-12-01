// Shared en/ur/roman copy for heir + asset labels (design-spec §5 copy deck seed).
import type { HeirRel } from '@/engine/types';

export const REL_LIST: HeirRel[] = [
  'wife', 'husband',
  'son', 'daughter',
  'father', 'mother',
  'grandfather', 'grandmother',
  'full_brother', 'full_sister',
  'paternal_brother', 'paternal_sister',
  'maternal_brother', 'maternal_sister',
  'uncle', 'cousin'
];

export const REL_LABELS: Record<string, { en: string; roman: string; urdu: string }> = {
  wife: { en: 'Wife', roman: 'biwi', urdu: 'بیوی' },
  husband: { en: 'Husband', roman: 'shohar', urdu: 'شہر' },
  son: { en: 'Son', roman: 'beta', urdu: 'بیٹا' },
  daughter: { en: 'Daughter', roman: 'beti', urdu: 'بیٹی' },
  father: { en: 'Father', roman: 'walid', urdu: 'والد' },
  mother: { en: 'Mother', roman: 'walida', urdu: 'والدہ' },
  grandfather: { en: 'Grandfather', roman: 'dada', urdu: 'دادا' },
  grandmother: { en: 'Grandmother', roman: 'dadi / nani', urdu: 'دادی / نانی' },
  full_brother: { en: 'Brother', roman: 'bhai', urdu: 'بھائی' },
  full_sister: { en: 'Sister', roman: 'behen', urdu: 'بہن' },
  paternal_brother: { en: 'Paternal brother', roman: 'abba ka bhai', urdu: 'پیتی بھائی' },
  paternal_sister: { en: 'Paternal sister', roman: 'abba ki behen', urdu: 'پیتی بہن' },
  maternal_brother: { en: 'Maternal brother', roman: 'maa ka bhai', urdu: 'والدہ کا بھائی' },
  maternal_sister: { en: 'Maternal sister', roman: 'maa ki behen', urdu: 'والدہ کی بہن' },
  uncle: { en: 'Uncle', roman: 'chacha', urdu: 'چچا' },
  cousin: { en: 'Cousin', roman: 'chacha ka beta', urdu: 'چچا کا بیٹا' }
};

export const ASSET_TYPES = ['bank', 'land', 'society', 'vehicle', 'business', 'pension', 'gold', 'other'] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export const ASSET_LABELS: Record<AssetType, { en: string; roman: string }> = {
  bank: { en: 'Bank / savings', roman: 'bank' },
  land: { en: 'Land / property', roman: 'zameen' },
  society: { en: 'Society plot', roman: 'society ka plot' },
  vehicle: { en: 'Vehicle', roman: 'gaari' },
  business: { en: 'Business', roman: 'karobar' },
  pension: { en: 'Pension / gratuity', roman: 'pension' },
  gold: { en: 'Gold / jewellery', roman: 'sona' },
  other: { en: 'Other', roman: 'doosra' }
};

export const JURISDICTIONS = [
  { id: 'PUNJAB', en: 'Punjab', roman: 'punjab' },
  { id: 'SINDH', en: 'Sindh', roman: 'sindh' },
  { id: 'KPK', en: 'Khyber Pakhtunkhwa', roman: 'kpk' },
  { id: 'ICT', en: 'Islamabad (ICT)', roman: 'islamabad' }
] as const;
