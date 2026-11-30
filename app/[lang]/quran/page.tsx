import type { Metadata } from 'next';
import QuranClient, { type QuranAyah, type QuranJuz, type QuranSurah } from '@/components/quran/QuranClient';
import JsonLd from '@/components/seo/JsonLd';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { breadcrumbSchema, graph, webPageSchema } from '@/utils/schema';

const TITLE = 'Al-Quran al-Kareem – Read, Listen & Tafsir (EN / বাংলা / AR)';
const DESCRIPTION =
  'Read all 114 Surahs and 30 Paras of the Holy Quran with Arabic text, English & Bengali translations, pronunciation, audio recitation, and Tafsir (ব্যাখ্যা).';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: '/quran', title: TITLE, description: DESCRIPTION });
}

async function getInitialQuranData() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    return {
      surahs: [] as QuranSurah[],
      juzs: [] as QuranJuz[],
      ayahs: [] as QuranAyah[],
      pagination: undefined,
    };
  }

  try {
    const [surahsRes, juzRes, firstSurahRes] = await Promise.all([
      fetch(`${apiUrl}/quran/surahs`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) }),
      fetch(`${apiUrl}/quran/juz`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) }),
      fetch(`${apiUrl}/quran/surah/1?page=1&limit=20`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) }),
    ]);

    const surahsJson = surahsRes.ok ? await surahsRes.json() : null;
    const juzJson = juzRes.ok ? await juzRes.json() : null;
    const firstJson = firstSurahRes.ok ? await firstSurahRes.json() : null;

    return {
      surahs: (Array.isArray(surahsJson?.surahs) ? surahsJson.surahs : []) as QuranSurah[],
      juzs: (Array.isArray(juzJson?.juzs) ? juzJson.juzs : []) as QuranJuz[],
      ayahs: (Array.isArray(firstJson?.ayahs) ? firstJson.ayahs : []) as QuranAyah[],
      pagination: firstJson?.pagination,
    };
  } catch {
    return {
      surahs: [] as QuranSurah[],
      juzs: [] as QuranJuz[],
      ayahs: [] as QuranAyah[],
      pagination: undefined,
    };
  }
}

export default async function QuranPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);
  const { surahs, juzs, ayahs, pagination } = await getInitialQuranData();

  const schema = graph(
    webPageSchema({ path: L('/quran'), name: TITLE, description: DESCRIPTION, inLanguage: LOCALES[locale].hreflang }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: 'Al-Quran', path: L('/quran') },
    ])
  );

  return (
    <>
      <JsonLd data={schema} />
      <QuranClient
        initialSurahs={surahs}
        initialJuzs={juzs}
        initialAyahs={ayahs}
        initialPagination={pagination}
      />
    </>
  );
}
