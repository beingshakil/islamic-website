import type { Metadata } from 'next';
import AsmaUlHusnaClient, { type AllahName } from '@/components/tools/AsmaUlHusnaClient';
import JsonLd from '@/components/seo/JsonLd';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { breadcrumbSchema, graph, webPageSchema } from '@/utils/schema';

const TITLE = '99 Names of Allah (Asma ul Husna) – Arabic, English & Bengali';
const DESCRIPTION =
  'Read and reflect on the 99 Beautiful Names of Allah (Asma ul Husna) with Arabic calligraphy, transliteration, English and Bengali meanings.';

export const revalidate = 86400;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: '/tools/99-names', title: TITLE, description: DESCRIPTION });
}

async function getAllNames(): Promise<AllahName[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return [];
  try {
    const res = await fetch(`${apiUrl}/99-names`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.names) ? json.names : [];
  } catch {
    return [];
  }
}

export default async function AsmaUlHusnaPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);
  const names = await getAllNames();

  const schema = graph(
    webPageSchema({ path: L('/tools/99-names'), name: TITLE, description: DESCRIPTION, inLanguage: LOCALES[locale].hreflang }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: '99 Names of Allah', path: L('/tools/99-names') },
    ])
  );

  return (
    <>
      <JsonLd data={schema} />
      <AsmaUlHusnaClient initialNames={names} />
    </>
  );
}
