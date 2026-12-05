import { sitemapIndexXml } from '@/utils/sitemap';

// /sitemap.xml — sitemap index (see utils/sitemap.ts). Submit this URL in Google Search Console;
// it lists every section, and Search Console reports discovered/indexed URLs per section.
// Prayer times change daily, so the sitemaps are regenerated daily too.
export const revalidate = 86400;

export function GET() {
  return new Response(sitemapIndexXml(new Date().toISOString()), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
