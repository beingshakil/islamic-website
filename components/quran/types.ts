export interface QuranSurah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation?: string;
  numberOfAyahs: number;
  revelationType?: string;
}

export interface QuranJuz {
  juz: number;
  startSurah: number;
  startSurahName?: string;
  startSurahArabic?: string;
  startAyah: number;
}

export interface QuranAyah {
  number: number;
  globalNumber?: number;
  juz?: number;
  page?: number;
  surah?: {
    number: number;
    name?: string;
    englishName?: string;
    englishNameTranslation?: string;
  };
  arabic: string;
  pronunciation?: { en?: string; bn?: string };
  pronunciationImageBn?: string;
  en?: string;
  bn?: string;
  audio?: string;
  audioBn?: string;
}

export interface QuranSearchMatch {
  surah: {
    number: number;
    name?: string;
    englishName?: string;
  };
  number: number;
  globalNumber?: number;
  text: string;
}

export interface QuranTafsirEdition {
  slug: string;
  name: string;
  author?: string;
  language?: string;
}

export interface QuranTafsirResponse {
  ayah: QuranAyah;
  tafsir: {
    bn?: { slug?: string; name?: string; text?: string };
    en?: { slug?: string; name?: string; text?: string };
    ar?: { slug?: string; name?: string; text?: string };
  };
}

export type QuranBrowseMode = 'surah' | 'juz';
export type DisplayLang = 'en' | 'bn' | 'both';
export type SearchLang = 'en' | 'bn' | 'ar';

export const ARABIC_SIZES = [
  'text-2xl sm:text-3xl leading-[2.25]',
  'text-3xl sm:text-4xl leading-[2.3]',
  'text-4xl sm:text-[42px] leading-[2.35]',
] as const;
