import type { Metadata } from 'next';
import MonthlyTimetable from '@/components/prayer/MonthlyTimetable';
import JsonLd from '@/components/seo/JsonLd';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { breadcrumbSchema, graph, webPageSchema } from '@/utils/schema';

const TITLE = 'Monthly Prayer Times Calendar – 30-Day Namaz Schedule';
const DESCRIPTION =
  'View the complete monthly Islamic prayer times calendar (Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha) for your city with printable timetable and Hijri dates.';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: '/prayer-times/monthly', title: TITLE, description: DESCRIPTION });
}

export default async function MonthlyPrayerTimesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);

  const schema = graph(
    webPageSchema({ path: L('/prayer-times/monthly'), name: TITLE, description: DESCRIPTION, inLanguage: LOCALES[locale].hreflang }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: 'Prayer Times', path: L('/prayer-times') },
      { name: 'Monthly Calendar', path: L('/prayer-times/monthly') },
    ])
  );

  return (
    <>
      <JsonLd data={schema} />
      <MonthlyTimetable />
    </>
  );
}
