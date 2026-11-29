import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import PrayerTimesHub from '@/components/prayer/PrayerTimesHub';
import JsonLd from '@/components/seo/JsonLd';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { breadcrumbSchema, graph, webPageSchema } from '@/utils/schema';

const TITLE = 'Prayer Times Today – Accurate Namaz & Azan Schedule';
const DESCRIPTION =
  'Check today’s accurate Islamic prayer times (Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha) with live countdowns for your city and worldwide.';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: '/prayer-times', title: TITLE, description: DESCRIPTION });
}

function readHeader(h: Headers, name: string): string | undefined {
  const val = h.get(name);
  if (!val) return undefined;
  try {
    return decodeURIComponent(val);
  } catch {
    return val;
  }
}

async function getInitialPrayerData(settings: any) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return null;

  const params = new URLSearchParams();
  if (settings.latitude != null && settings.longitude != null) {
    params.set('latitude', String(settings.latitude));
    params.set('longitude', String(settings.longitude));
  } else {
    params.set('city', settings.city || 'Dhaka');
    params.set('country', settings.country || 'Bangladesh');
  }
  if (settings.juristicMethod) params.set('school', settings.juristicMethod);
  if (settings.calculationMethod) params.set('method', settings.calculationMethod);
  if (settings.tune) params.set('tune', settings.tune);

  try {
    const res = await fetch(`${apiUrl}/prayer-times?${params.toString()}`, { next: { revalidate: 3600 } });
    if (res.ok) return await res.json();
    return null;
  } catch {
    return null;
  }
}

export default async function PrayerTimesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const cookieStore = await cookies();
  const headerStore = await headers();
  const settingsCookie = cookieStore.get('user-settings');

  let userSettings: any = {
    locationType: 'auto',
    country: 'Bangladesh',
    city: 'Dhaka',
    timeFormat: '12',
    juristicMethod: '',
    calculationMethod: '',
    tune: '',
  };

  if (settingsCookie) {
    try {
      userSettings = JSON.parse(settingsCookie.value);
    } catch {
      /* ignore */
    }
  }

  let hasGeoHeader = false;
  if (userSettings.locationType === 'auto') {
    const geoCity = readHeader(headerStore, 'x-vercel-ip-city') || readHeader(headerStore, 'cf-ipcity');
    const geoCountry = readHeader(headerStore, 'x-vercel-ip-country') || readHeader(headerStore, 'cf-ipcountry');
    const geoLat = headerStore.get('x-vercel-ip-latitude') || headerStore.get('cf-iplatitude');
    const geoLon = headerStore.get('x-vercel-ip-longitude') || headerStore.get('cf-iplongitude');

    if (geoLat && geoLon && !Number.isNaN(Number(geoLat)) && !Number.isNaN(Number(geoLon))) {
      userSettings = {
        ...userSettings,
        latitude: Math.round(Number(geoLat) * 100) / 100,
        longitude: Math.round(Number(geoLon) * 100) / 100,
        ...(geoCity ? { city: geoCity } : {}),
        ...(geoCountry ? { country: geoCountry } : {}),
      };
      hasGeoHeader = true;
    } else if (geoCity && geoCountry) {
      userSettings = { ...userSettings, city: geoCity, country: geoCountry };
      hasGeoHeader = true;
    }
  }

  const initialPrayerData = await getInitialPrayerData(userSettings);
  const L = (p: string) => localizePath(locale, p);

  const schema = graph(
    webPageSchema({ path: L('/prayer-times'), name: TITLE, description: DESCRIPTION, inLanguage: LOCALES[locale].hreflang }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: 'Prayer Times', path: L('/prayer-times') },
    ])
  );

  return (
    <>
      <JsonLd data={schema} />
      <PrayerTimesHub
        initialPrayerData={initialPrayerData}
        initialSettings={userSettings}
        hasGeoHeader={hasGeoHeader}
      />
    </>
  );
}
