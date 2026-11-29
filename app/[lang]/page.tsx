import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import HomeClient from './HomeClient';
import JsonLd from '@/components/seo/JsonLd';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { graph, webPageSchema } from '@/utils/schema';

const TITLE = 'Prayer Times Today – Accurate Namaz, Salah & Azan Times';
const DESCRIPTION =
  "Accurate prayer times today for your city: Fajr, Dhuhr, Asr, Maghrib & Isha with a live countdown, Sehri & Iftar times. Check your namaz times now.";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata({ lang, path: '/', title: TITLE, description: DESCRIPTION, absoluteTitle: true });
}

async function getDailyContent() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  
  try {
    const [hadithRes, duaRes] = await Promise.all([
      fetch(`${apiUrl}/hadith-of-the-day`, { next: { revalidate: 3600 } }),
      fetch(`${apiUrl}/dua-of-the-day`, { next: { revalidate: 3600 } })
    ]);

    let hadithData = null;
    let duaData = null;

    if (hadithRes.ok) hadithData = await hadithRes.json();
    if (duaRes.ok) duaData = await duaRes.json();

    return { hadithData, duaData };
  } catch (error) {
    console.error('Error pre-fetching daily content:', error);
    return { hadithData: null, duaData: null };
  }
}

async function getPrayerData(settings: any) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  const { city, country, latitude, longitude, juristicMethod, calculationMethod, tune } = settings;
  const params = new URLSearchParams();
  if (latitude != null && longitude != null) {
    params.set('latitude', String(latitude));
    params.set('longitude', String(longitude));
  } else {
    params.set('city', city);
    params.set('country', country);
  }
  if (juristicMethod) params.set('school', juristicMethod);
  if (calculationMethod) params.set('method', calculationMethod);
  if (tune) params.set('tune', tune);
  
  try {
    const res = await fetch(`${apiUrl}/prayer-times?${params.toString()}`, { next: { revalidate: 3600 } });
    if (res.ok) return await res.json();
    return null;
  } catch (error) {
    console.error('Error pre-fetching prayer data:', error);
    return null;
  }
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

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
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
    tune: ''
  };

  if (settingsCookie) {
    try {
      userSettings = JSON.parse(settingsCookie.value);
    } catch (e) {
      console.error('Error parsing settings cookie');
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

  const [dailyContent, prayerData] = await Promise.all([
    getDailyContent(),
    getPrayerData(userSettings)
  ]);

  const schema = graph(
    webPageSchema({ path: localizePath(locale, '/'), name: TITLE, description: DESCRIPTION, inLanguage: LOCALES[locale].hreflang }),
  );

  return (
    <>
    <JsonLd data={schema} />
    <HomeClient 
      initialHadith={dailyContent.hadithData} 
      initialDua={dailyContent.duaData} 
      initialPrayerData={prayerData}
      initialSettings={userSettings}
      hasGeoHeader={hasGeoHeader}
    />
    </>
  );
}
