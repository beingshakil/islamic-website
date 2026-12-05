import type { Metadata } from 'next';
import DuaCollectionClient, { type DuaCategory, type DuaItem } from '@/components/duas/DuaCollectionClient';
import JsonLd from '@/components/seo/JsonLd';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { breadcrumbSchema, graph, webPageSchema } from '@/utils/schema';

const TITLE = 'Hisnul Muslim Dua Collection – Daily Islamic Supplications';
const DESCRIPTION =
  'Browse 500+ authentic Hisnul Muslim duas across 18 categories with Arabic text, Bengali translations, and Hadith references.';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: '/duas', title: TITLE, description: DESCRIPTION });
}

async function getInitialDuas() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return { categories: [] as DuaCategory[], duas: [] as DuaItem[], pagination: undefined };

  try {
    const catRes = await fetch(`${apiUrl}/duas/categories`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) });
    const catJson = catRes.ok ? await catRes.json() : null;
    const categories: DuaCategory[] = Array.isArray(catJson)
      ? catJson
      : Array.isArray(catJson?.categories)
        ? catJson.categories
        : [];

    const firstId = categories[0]?.id ?? 1;
    const duaRes = await fetch(`${apiUrl}/duas?category=${encodeURIComponent(String(firstId))}&page=1&limit=12`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
    });
    const duaJson = duaRes.ok ? await duaRes.json() : null;
    const duas: DuaItem[] = Array.isArray(duaJson?.duas)
      ? duaJson.duas
      : Array.isArray(duaJson?.data)
        ? duaJson.data
        : [];

    return { categories, duas, pagination: duaJson?.pagination };
  } catch {
    return { categories: [] as DuaCategory[], duas: [] as DuaItem[], pagination: undefined };
  }
}

export default async function DuasPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);
  const { categories, duas, pagination } = await getInitialDuas();

  const schema = graph(
    webPageSchema({ path: L('/duas'), name: TITLE, description: DESCRIPTION, inLanguage: LOCALES[locale].hreflang }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: 'Dua Collection', path: L('/duas') },
    ])
  );

  return (
    <>
      <JsonLd data={schema} />
      <DuaCollectionClient
        initialCategories={categories}
        initialDuas={duas}
        initialPagination={pagination}
      />
    </>
  );
}
