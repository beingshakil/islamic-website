export interface HadithCollection {
  id: string;
  name: string;
  bnName?: string;
  totalHadiths?: number;
  languages?: { arabic?: boolean; english?: boolean; bengali?: boolean };
}

export interface HadithSection {
  id?: number | string;
  section?: number | string;
  number?: number | string;
  title?: string;
  bnTitle?: string;
  name?: string;
  en?: string;
  bn?: string;
  hadithCount?: number;
}

export interface HadithTopicCategory {
  id: string | number;
  en?: string;
  bn?: string;
  count?: number;
  parentId?: string | number | null;
}

export interface HadithTopicLangDetail {
  title?: string;
  text?: string;
  explanation?: string;
  hints?: string[] | string;
  attribution?: string;
  grade?: string;
}

export interface HadithItem {
  id?: string | number;
  book?: string;
  bookName?: string;
  bookNameBn?: string;
  number?: number | string;
  hadithNumber?: number | string;
  arabic?: string;
  en?: string | { text?: string; narrator?: string; grade?: string } | HadithTopicLangDetail;
  bn?: string | { text?: string; narrator?: string; grade?: string } | HadithTopicLangDetail;
  enTitle?: string;
  bnTitle?: string;
  pronunciation?: { en?: string; bn?: string };
  section?: number | string;
  chapter?: string;
  reference?: string | { book?: number | string; hadith?: number | string };
  grades?: Array<{ name?: string; grade?: string }>;
}

export type DisplayLang = 'en' | 'bn' | 'both';
export type BrowseMode = 'books' | 'topics';
export type BookViewMode = 'book' | 'index' | 'cards';
export type PaperTheme = 'ivory' | 'sepia' | 'night';

export const ARABIC_SIZES = [
  'text-xl sm:text-2xl leading-[2.1]',
  'text-2xl sm:text-3xl leading-[2.15]',
  'text-3xl sm:text-4xl leading-[2.2]',
] as const;

export function formatHadithRef(ref: HadithItem['reference']): string {
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  const parts: string[] = [];
  if (ref.book != null && ref.book !== '') parts.push(`Book ${ref.book}`);
  if (ref.hadith != null && ref.hadith !== '') parts.push(`Hadith ${ref.hadith}`);
  return parts.join(' • ');
}

export function normalizeHints(hints?: string[] | string): string[] {
  if (!hints) return [];
  if (Array.isArray(hints)) return hints.filter(Boolean).map(String);
  return String(hints)
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function extractHadithFields(h: HadithItem) {
  const enObj = typeof h.en === 'object' && h.en ? (h.en as HadithTopicLangDetail & { narrator?: string }) : null;
  const bnObj = typeof h.bn === 'object' && h.bn ? (h.bn as HadithTopicLangDetail & { narrator?: string }) : null;

  const enTitle = enObj?.title || h.enTitle || '';
  const bnTitle = bnObj?.title || h.bnTitle || '';
  const enText = typeof h.en === 'string' ? h.en : enObj?.text || '';
  const bnText = typeof h.bn === 'string' ? h.bn : bnObj?.text || '';
  const enPron = h.pronunciation?.en || '';
  const bnPron = h.pronunciation?.bn || '';

  const enExplanation = enObj?.explanation || '';
  const bnExplanation = bnObj?.explanation || '';
  const enHints = normalizeHints(enObj?.hints);
  const bnHints = normalizeHints(bnObj?.hints);
  const enAttribution = enObj?.attribution || '';
  const bnAttribution = bnObj?.attribution || '';
  const enGrade = enObj?.grade || '';
  const bnGrade = bnObj?.grade || '';

  const raw = h as Record<string, unknown>;
  const num = String(h.hadithNumber ?? h.number ?? raw.hadithnumber ?? h.id ?? '');
  const refStr = formatHadithRef(h.reference);

  return {
    num,
    enTitle,
    bnTitle,
    enText,
    bnText,
    enPron,
    bnPron,
    enExplanation,
    bnExplanation,
    enHints,
    bnHints,
    enAttribution,
    bnAttribution,
    enGrade,
    bnGrade,
    refStr,
  };
}
