import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import JsonLd from '@/components/seo/JsonLd';
import RamadanClient, { type RamadanSettings } from '@/components/ramadan/RamadanClient';
import { findCountryBySlug } from '@/utils/countries';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { getPrayerTimes } from '@/utils/prayerServer';
import { ramadanByCountry, ramadanCycle } from '@/utils/ramadan';
import { ramadanDescription, ramadanFaqs, ramadanTitle } from '@/utils/ramadanContent';
import { ramadanPath, toSlug } from '@/utils/routes';
import { breadcrumbSchema, faqSchema, graph, webPageSchema } from '@/utils/schema';
import { pageMetadata } from '@/utils/seo';
import { formatTime } from '@/utils/time';

// /{lang}/ramadan: countdown, first fast by country, today's sehri/iftar, key dates and duas.
// Dates are computed locally (utils/ramadan.ts); sehri/iftar come from the prayer API.
// The visitor's saved city (settings cookie) personalizes the page, so it renders per request.

const DEFAULT_SETTINGS: RamadanSettings = {
  locationType: 'auto',
  country: 'Bangladesh',
  city: 'Dhaka',
  timeFormat: '12',
  juristicMethod: '1',
  calculationMethod: '1',
  tune: '',
};

/** Expected first fast across countries: the metadata is the same for every visitor. */
const worldwide = () => {
  const list = ramadanByCountry();
  const sorted = [...list].sort((a, b) => a.firstFast.iso.localeCompare(b.firstFast.iso));
  return { list, earliest: sorted[0]?.firstFast, latest: sorted[sorted.length - 1]?.firstFast };
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const saudi = ramadanCycle('Asia/Riyadh', 0);
  const { earliest, latest } = worldwide();
  if (!saudi || !earliest || !latest) return {};
  return pageMetadata({
    lang,
    path: ramadanPath(),
    title: ramadanTitle(saudi.year),
    description: ramadanDescription(saudi, earliest, latest),
    absoluteTitle: true,
  });
}

const readSettings = async (): Promise<RamadanSettings> => {
  const raw = (await cookies()).get('user-settings')?.value;
  if (!raw) return DEFAULT_SETTINGS;
  for (const text of [raw, decodeURIComponent(raw)]) {
    try {
      const parsed = JSON.parse(text);
      if (parsed?.city && parsed?.country) return { ...DEFAULT_SETTINGS, ...parsed };
    } catch { /* try the next form */ }
  }
  return DEFAULT_SETTINGS;
};

export default async function RamadanPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);

  const settings = await readSettings();
  const data = await getPrayerTimes(settings.city, settings.country);

  const c = findCountryBySlug(toSlug(settings.country));
  const cycle = ramadanCycle(c?.timezone || data?.timezone || 'UTC', c?.hijriAdjust ?? 0);
  const fmt = (k: string) => (data?.timings?.[k] ? formatTime(data.timings[k], settings.timeFormat || '12') : '--:--');

  const path = L(ramadanPath());
  const { earliest, latest } = worldwide();
  const schema = cycle && earliest && latest
    ? graph(
        webPageSchema({
          path,
          name: ramadanTitle(cycle.year),
          description: ramadanDescription(cycle, earliest, latest),
          inLanguage: LOCALES[locale].hreflang,
          dateModified: cycle.todayIso,
        }),
        breadcrumbSchema([
          { name: 'Home', path: L('/') },
          { name: 'Ramadan', path },
        ]),
        faqSchema(ramadanFaqs({ cycle, city: settings.city, country: settings.country, sehri: fmt('Fajr'), iftar: fmt('Maghrib') })),
      )
    : null;

  return (
    <>
      {schema && <JsonLd data={schema} />}
      <RamadanClient initialSettings={settings} initialData={data} />
    </>
  );
}
