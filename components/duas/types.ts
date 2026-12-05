export interface DuaCategory {
  id: number | string;
  en?: string;
  bn?: string;
  name?: string;
  duaCount?: number;
}

export type DuaRef = string | { en?: string; bn?: string };
export type DisplayLang = 'en' | 'bn' | 'both';

export interface DuaSegment {
  top?: string | null;
  enTop?: string | null;
  arabic?: string;
  arabicPlain?: string;
  transliteration?: string;
  translation?: string;
  enPronunciation?: string;
  enTranslation?: string;
  bottom?: string | null;
  enBottom?: string | null;
  pronunciation?: { en?: string; bn?: string } | string;
  en?: string | { title?: string; pronunciation?: string; transliteration?: string; translation?: string; reference?: string };
  bn?: string | { title?: string; chapter?: string; pronunciation?: string; transliteration?: string; translation?: string; reference?: string };
  reference?: DuaRef;
}

export interface DuaItem {
  id: number | string;
  title?: string;
  titleBn?: string;
  chapter?: string;
  tags?: string;
  arabic?: string;
  transliteration?: string;
  translation?: string;
  pronunciation?: { en?: string; bn?: string } | string;
  en?: string | { title?: string; pronunciation?: string; transliteration?: string; translation?: string; reference?: string };
  bn?: string | { title?: string; chapter?: string; pronunciation?: string; transliteration?: string; translation?: string; reference?: string };
  reference?: DuaRef;
  category?: number | string | { id?: number | string; en?: string; bn?: string };
  categories?: (number | string | DuaCategory)[];
  segments?: DuaSegment[];
}

export const ARABIC_SIZES = [
  'text-xl sm:text-2xl leading-[2.1]',
  'text-2xl sm:text-3xl leading-[2.15]',
  'text-3xl sm:text-4xl leading-[2.2]',
] as const;

export function extractLangFields(obj: DuaItem | DuaSegment) {
  const enObj = typeof obj.en === 'object' && obj.en ? obj.en : null;
  const bnObj = typeof obj.bn === 'object' && obj.bn ? obj.bn : null;
  const pronObj = typeof obj.pronunciation === 'object' && obj.pronunciation ? obj.pronunciation : null;
  const refObj = typeof obj.reference === 'object' && obj.reference ? obj.reference : null;

  const item = obj as DuaItem;
  const enTitle = enObj?.title || item.title || '';
  const bnTitle = bnObj?.title || bnObj?.chapter || item.titleBn || '';

  const seg = obj as DuaSegment;
  const enText = typeof obj.en === 'string' ? obj.en : enObj?.translation || seg.enTranslation || '';
  const bnText = typeof obj.bn === 'string' ? obj.bn : bnObj?.translation || obj.translation || '';

  const enPron = pronObj?.en || enObj?.pronunciation || enObj?.transliteration || seg.enPronunciation || '';
  const bnPron =
    pronObj?.bn ||
    bnObj?.pronunciation ||
    bnObj?.transliteration ||
    (typeof obj.pronunciation === 'string' ? obj.pronunciation : '') ||
    obj.transliteration ||
    '';

  const rawRefStr = typeof obj.reference === 'string' ? obj.reference : '';
  const enRef = refObj?.en || enObj?.reference || rawRefStr;
  const bnRef = refObj?.bn || bnObj?.reference || rawRefStr;

  return { enTitle, bnTitle, enText, bnText, enPron, bnPron, enRef, bnRef };
}

export function formatRefText(enRef: string, bnRef: string, displayLang: DisplayLang) {
  if (displayLang === 'bn') return bnRef || enRef;
  if (displayLang === 'en') return enRef || bnRef;
  if (enRef && bnRef && enRef !== bnRef) return `${enRef} • ${bnRef}`;
  return enRef || bnRef;
}
