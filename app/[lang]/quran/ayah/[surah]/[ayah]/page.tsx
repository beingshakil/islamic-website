import type { Metadata } from 'next';
import QuranAyahDetailClient from '@/components/quran/QuranAyahDetailClient';
import { type QuranTafsirEdition, type QuranTafsirResponse } from '@/components/quran/types';
import JsonLd from '@/components/seo/JsonLd';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { breadcrumbSchema, graph, webPageSchema } from '@/utils/schema';

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; surah: string; ayah: string }>;
}): Promise<Metadata> {
  const { lang, surah, ayah } = await params;
  const title = `Surah ${surah}, Ayah ${ayah} – Arabic, Translation & Tafsir`;
  const description = `Read Quran Surah ${surah} Ayah ${ayah} with Arabic, English, Bengali translation, audio recitation, and Tafsir (ব্যাখ্যা).`;
  return pageMetadata({ lang, path: `/quran/ayah/${surah}/${ayah}`, title, description });
}

async function getAyahTafsirData(surahNum: number, ayahNum: number) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  const emptyEditions = {
    bengali: [] as QuranTafsirEdition[],
    english: [] as QuranTafsirEdition[],
    arabic: [] as QuranTafsirEdition[],
  };
  if (!apiUrl) return { data: null as QuranTafsirResponse | null, editions: emptyEditions };

  try {
    const [tafsirRes, editionsRes] = await Promise.all([
      fetch(`${apiUrl}/quran/ayah/${surahNum}/${ayahNum}/tafsir`, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6000),
      }),
      fetch(`${apiUrl}/quran/tafsirs`, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6000),
      }),
    ]);

    const data: QuranTafsirResponse | null = tafsirRes.ok ? await tafsirRes.json() : null;
    const edJson = editionsRes.ok ? await editionsRes.json() : null;
    const editions = {
      bengali: Array.isArray(edJson?.bengali) ? (edJson.bengali as QuranTafsirEdition[]) : [],
      english: Array.isArray(edJson?.english) ? (edJson.english as QuranTafsirEdition[]) : [],
      arabic: Array.isArray(edJson?.arabic) ? (edJson.arabic as QuranTafsirEdition[]) : [],
    };
    return { data, editions };
  } catch {
    return { data: null as QuranTafsirResponse | null, editions: emptyEditions };
  }
}

export default async function QuranAyahTafsirPage({
  params,
}: {
  params: Promise<{ lang: string; surah: string; ayah: string }>;
}) {
  const { lang, surah, ayah } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);
  const surahNum = Math.max(1, Number(surah) || 1);
  const ayahNum = Math.max(1, Number(ayah) || 1);
  const { data, editions } = await getAyahTafsirData(surahNum, ayahNum);

  const pageTitle = `Surah ${surahNum}, Ayah ${ayahNum} – Tafsir`;
  const schema = graph(
    webPageSchema({
      path: L(`/quran/ayah/${surahNum}/${ayahNum}`),
      name: pageTitle,
      description: `Quran ${surahNum}:${ayahNum} with Arabic, English, Bengali, and Tafsir.`,
      inLanguage: LOCALES[locale].hreflang,
    }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: 'Al-Quran', path: L('/quran') },
      { name: `${surahNum}:${ayahNum}`, path: L(`/quran/ayah/${surahNum}/${ayahNum}`) },
    ])
  );

  return (
    <>
      <JsonLd data={schema} />
      <QuranAyahDetailClient
        surahNum={surahNum}
        ayahNum={ayahNum}
        initialData={data}
        initialEditions={editions}
      />
    </>
  );
}
