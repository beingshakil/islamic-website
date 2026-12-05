import type { Metadata } from 'next';
import HadithCollectionClient, {
  type HadithCollection,
  type HadithItem,
  type HadithSection,
} from '@/components/hadith/HadithCollectionClient';
import JsonLd from '@/components/seo/JsonLd';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { breadcrumbSchema, graph, webPageSchema } from '@/utils/schema';

const TITLE = 'Hadith Collection – 10 Sunnah Books & 452 Topics';
const DESCRIPTION =
  'Read authentic Hadith from 10 major collections (Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasai, Ibn Majah, Malik, Nawawi, Dehlawi, Qudsi) and 452 topics with explanations in Arabic, English, and Bengali.';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: '/hadith', title: TITLE, description: DESCRIPTION });
}

async function getInitialHadithData() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    return {
      collections: [] as HadithCollection[],
      sections: [] as HadithSection[],
      hadiths: [] as HadithItem[],
      pagination: undefined,
    };
  }

  try {
    const colRes = await fetch(`${apiUrl}/hadiths/collections`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
    });
    const colJson = colRes.ok ? await colRes.json() : null;
    const collections: HadithCollection[] = Array.isArray(colJson?.collections)
      ? colJson.collections
      : Array.isArray(colJson)
        ? colJson
        : [];

    const firstBook = collections[0]?.id || 'bukhari';

    const [secRes, hadithRes] = await Promise.all([
      fetch(`${apiUrl}/hadiths/${encodeURIComponent(firstBook)}/sections`, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6000),
      }),
      fetch(`${apiUrl}/hadiths/${encodeURIComponent(firstBook)}?page=1&limit=12`, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6000),
      }),
    ]);

    const secJson = secRes.ok ? await secRes.json() : null;
    const sections: HadithSection[] = Array.isArray(secJson?.sections)
      ? secJson.sections
      : Array.isArray(secJson)
        ? secJson
        : [];

    const hadithJson = hadithRes.ok ? await hadithRes.json() : null;
    const hadiths: HadithItem[] = Array.isArray(hadithJson?.hadiths)
      ? hadithJson.hadiths
      : Array.isArray(hadithJson?.data)
        ? hadithJson.data
        : [];

    return { collections, sections, hadiths, pagination: hadithJson?.pagination };
  } catch {
    return {
      collections: [] as HadithCollection[],
      sections: [] as HadithSection[],
      hadiths: [] as HadithItem[],
      pagination: undefined,
    };
  }
}

export default async function HadithPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);
  const { collections, sections, hadiths, pagination } = await getInitialHadithData();

  const schema = graph(
    webPageSchema({ path: L('/hadith'), name: TITLE, description: DESCRIPTION, inLanguage: LOCALES[locale].hreflang }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: 'Hadith Collection', path: L('/hadith') },
    ])
  );

  return (
    <>
      <JsonLd data={schema} />
      <HadithCollectionClient
        initialCollections={collections}
        initialSections={sections}
        initialHadiths={hadiths}
        initialPagination={pagination}
      />
    </>
  );
}
