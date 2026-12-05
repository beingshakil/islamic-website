// Sitemaps, split into sections so Search Console reports each type of page separately:
//   /sitemap.xml                 index of the sections   (app/sitemap.xml/route.ts) <- submit this one
//   /sitemaps/{section}.xml      URLs of one section     (app/sitemaps/[file]/route.ts)
// Only indexable URLs belong here: no "Coming Soon" (noindex) pages, no redirects
// (/countries/{country}), no noindex languages, no Sunrise/Sunset pages.
import { COUNTRIES, majorCities } from '@/utils/countries';
import { INDEXED_LOCALES, localizePath } from '@/utils/i18n';
import { PRAYERS } from '@/utils/prayerContent';
import { cityPrayerTimesPath, islamicDatePath, ramadanCityPath, waqtTimePath } from '@/utils/routes';
import { INDEXABLE_STATIC_ROUTES, languageAlternates } from '@/utils/seo';
import { absoluteUrl } from '@/utils/site';

export const SITEMAP_SECTIONS = [
  { id: 'pages', title: 'Main pages' },
  { id: 'prayer-times', title: 'City prayer times and each prayer' },
  { id: 'ramadan', title: 'Ramadan sehri & iftar time by city' },
  { id: 'islamic-date', title: 'Islamic date today by country' },
] as const;

export type SitemapSection = (typeof SITEMAP_SECTIONS)[number]['id'];
export const sitemapSectionPath = (id: SitemapSection) => `/sitemaps/${id}.xml`;

type ChangeFrequency = 'daily' | 'weekly' | 'monthly';
interface SitemapUrl {
  url: string;
  priority: number;
  changeFrequency: ChangeFrequency;
  /** hreflang -> absolute URL */
  alternates: Record<string, string>;
}

const entries = (path: string, priority: number, changeFrequency: ChangeFrequency): SitemapUrl[] => {
  const alternates = Object.fromEntries(
    Object.entries(languageAlternates(path)).map(([hreflang, href]) => [hreflang, absoluteUrl(href)])
  );
  return INDEXED_LOCALES.map((locale) => ({ url: absoluteUrl(localizePath(locale, path)), priority, changeFrequency, alternates }));
};

/** Every listed city with its country (utils/countries.ts MAJOR_CITIES). */
const allCities = () =>
  COUNTRIES.flatMap((c) => majorCities(c.name).map((city) => ({ city, country: c.name, main: city === c.city })));

export function sitemapUrls(section: SitemapSection): SitemapUrl[] {
  switch (section) {
    case 'pages':
      return INDEXABLE_STATIC_ROUTES.flatMap((r) => entries(r.path, r.priority, r.changeFrequency));
    // City timetable + each of the five prayers, for every listed city.
    case 'prayer-times':
      return allCities().flatMap(({ city, country, main }) => [
        ...entries(cityPrayerTimesPath(country, city), main ? 0.8 : 0.7, 'daily'),
        ...PRAYERS.flatMap((p) => entries(waqtTimePath(p, country, city), main ? 0.7 : 0.6, 'daily')),
      ]);
    // Today's sehri & iftar plus the Ramadan calendar, for every listed city.
    case 'ramadan':
      return allCities().flatMap(({ city, main }) => entries(ramadanCityPath(city), main ? 0.8 : 0.7, 'daily'));
    // Today's Islamic (Hijri) date per country.
    case 'islamic-date':
      return COUNTRIES.flatMap((c) => entries(islamicDatePath(c.name), 0.8, 'daily'));
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** <urlset> XML with hreflang alternates. */
export function urlsetXml(urls: SitemapUrl[], lastmod: string) {
  const body = urls.map((u) => [
    '  <url>',
    `    <loc>${esc(u.url)}</loc>`,
    ...Object.entries(u.alternates).map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${esc(lang)}" href="${esc(href)}" />`),
    `    <lastmod>${lastmod}</lastmod>`,
    `    <changefreq>${u.changeFrequency}</changefreq>`,
    `    <priority>${u.priority}</priority>`,
    '  </url>',
  ].join('\n')).join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    body + '\n</urlset>\n';
}

/** <sitemapindex> XML listing every section. */
export function sitemapIndexXml(lastmod: string) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    SITEMAP_SECTIONS.map(({ id }) => `  <sitemap>\n    <loc>${esc(absoluteUrl(sitemapSectionPath(id)))}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </sitemap>`).join('\n') +
    '\n</sitemapindex>\n';
}
