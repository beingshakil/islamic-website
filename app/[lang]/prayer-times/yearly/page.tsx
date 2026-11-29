import type { Metadata } from 'next';
import YearlyTimetable from '@/components/prayer/YearlyTimetable';
import JsonLd from '@/components/seo/JsonLd';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { breadcrumbSchema, graph, webPageSchema } from '@/utils/schema';

const TITLE = 'Yearly Prayer Times Schedule – Annual Namaz Calendar';
const DESCRIPTION =
  'Explore the full 12-month Islamic prayer times schedule for your city. View Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha shifts across the entire year.';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: '/prayer-times/yearly', title: TITLE, description: DESCRIPTION });
}

export default async function YearlyPrayerTimesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);

  const schema = graph(
    webPageSchema({ path: L('/prayer-times/yearly'), name: TITLE, description: DESCRIPTION, inLanguage: LOCALES[locale].hreflang }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: 'Prayer Times', path: L('/prayer-times') },
      { name: 'Yearly Schedule', path: L('/prayer-times/yearly') },
    ])
  );

  return (
    <>
      <JsonLd data={schema} />
      <YearlyTimetable />
    </>
  );
}
