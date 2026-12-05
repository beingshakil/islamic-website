import { SITEMAP_SECTIONS, sitemapUrls, urlsetXml, type SitemapSection } from '@/utils/sitemap';

// /sitemaps/{section}.xml — the URLs of one sitemap section (see utils/sitemap.ts).
export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return SITEMAP_SECTIONS.map(({ id }) => ({ file: `${id}.xml` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const id = file.replace(/\.xml$/, '') as SitemapSection;
  if (!file.endsWith('.xml') || !SITEMAP_SECTIONS.some((s) => s.id === id)) return new Response('Not Found', { status: 404 });
  return new Response(urlsetXml(sitemapUrls(id), new Date().toISOString()), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
