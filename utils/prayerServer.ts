// Server-side prayer times fetch, so times are in the HTML search engines crawl.
// Cached for an hour per city (Next.js data cache); returns null on any failure
// (including the API's 429 rate limit), in which case the page loads times client-side.
// No method is sent for name lookups: the API applies the country's default method.
import { getDefaultMethodForCountry } from '@/utils/prayerMethods';

export interface PrayerData {
  city: string;
  country?: string;
  timezone?: string;
  date: string;
  readableDate: string;
  hijriDate: string;
  timings: Record<string, string>;
}

export interface Coords { latitude: number; longitude: number }

/**
 * Query by coordinates when known (the API's own lookup of small places by name can be
 * wrong). Coordinates carry no country, so the country's default method is sent with them.
 */
const placeParams = (city: string, country: string, coords?: Coords | null): Record<string, string> => {
  if (!coords) return { city, country };
  const { method, school } = getDefaultMethodForCountry(country);
  return { latitude: String(coords.latitude), longitude: String(coords.longitude), method, school };
};

export async function getPrayerTimes(city: string, country: string, coords?: Coords | null): Promise<PrayerData | null> {
  const params = new URLSearchParams(placeParams(city, country, coords));
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/prayer-times?${params}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.timings ? json : null;
  } catch {
    return null;
  }
}

export interface MonthlyPrayerData {
  city: string;
  timezone?: string;
  month: number;
  year: number;
  days: { day: number; readableDate: string; hijriDate: string; weekday: string; timings: Record<string, string> }[];
}

/** One Gregorian month of prayer times (country's default method). Past/future months don't change: cached a day. */
export async function getMonthlyPrayerTimes(city: string, country: string, year: number, month: number, coords?: Coords | null): Promise<MonthlyPrayerData | null> {
  const params = new URLSearchParams({ ...placeParams(city, country, coords), year: String(year), month: String(month) });
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/prayer-times/monthly?${params}`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json?.days) ? json : null;
  } catch {
    return null;
  }
}
