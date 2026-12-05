import { toSlug } from '@/utils/routes';

// Countries shown on /{lang}/countries (and in the sitemap / llms.txt), in display order.
// `timezone` is an IANA zone (the GMT offset is computed from it, so DST is handled).
// `city` is the default city a country link opens.
// `hijriAdjust`: days to shift the Umm al-Qura (Saudi) Hijri date for countries that follow
// local moon sighting. -1 = usually one day behind Saudi Arabia. Adjust if a month starts differently.
export interface Country {
  name: string;
  timezone: string;
  city: string;
  hijriAdjust?: number;
}

export const COUNTRIES: Country[] = [
  { name: 'Bangladesh', timezone: 'Asia/Dhaka', city: 'Dhaka', hijriAdjust: -1 },
  { name: 'India', timezone: 'Asia/Kolkata', city: 'New Delhi', hijriAdjust: -1 },
  { name: 'Algeria', timezone: 'Africa/Algiers', city: 'Algiers' },
  { name: 'Turkey', timezone: 'Europe/Istanbul', city: 'Istanbul' },
  { name: 'Saudi Arabia', timezone: 'Asia/Riyadh', city: 'Makkah' },
  { name: 'Indonesia', timezone: 'Asia/Jakarta', city: 'Jakarta' },
  { name: 'Pakistan', timezone: 'Asia/Karachi', city: 'Islamabad', hijriAdjust: -1 },
  { name: 'Malaysia', timezone: 'Asia/Kuala_Lumpur', city: 'Kuala Lumpur' },
  { name: 'United States', timezone: 'America/New_York', city: 'New York' },
  { name: 'United Kingdom', timezone: 'Europe/London', city: 'London' },
  { name: 'Mauritania', timezone: 'Africa/Nouakchott', city: 'Nouakchott' },
  { name: 'United Arab Emirates', timezone: 'Asia/Dubai', city: 'Dubai' },
  { name: 'Morocco', timezone: 'Africa/Casablanca', city: 'Rabat' },
  { name: 'Singapore', timezone: 'Asia/Singapore', city: 'Singapore' },
  { name: 'France', timezone: 'Europe/Paris', city: 'Paris' },
  { name: 'Canada', timezone: 'America/Toronto', city: 'Toronto' },
  { name: 'Syria', timezone: 'Asia/Damascus', city: 'Damascus' },
  { name: 'Qatar', timezone: 'Asia/Qatar', city: 'Doha' },
  { name: 'Kuwait', timezone: 'Asia/Kuwait', city: 'Kuwait City' },
  { name: 'Nigeria', timezone: 'Africa/Lagos', city: 'Lagos' },
  { name: 'Jordan', timezone: 'Asia/Amman', city: 'Amman' },
  { name: 'Iraq', timezone: 'Asia/Baghdad', city: 'Baghdad' },
  { name: 'Australia', timezone: 'Australia/Sydney', city: 'Sydney' },
  { name: 'Italy', timezone: 'Europe/Rome', city: 'Rome' },
  { name: 'Germany', timezone: 'Europe/Berlin', city: 'Berlin' },
];

export const findCountryBySlug = (slug: string) =>
  COUNTRIES.find((c) => toSlug(c.name) === decodeURIComponent(slug).toLowerCase());

/** "Asia/Kathmandu" -> "GMT+5:45" (current offset, so DST-aware). */
export const gmtOffset = (timezone: string, date = new Date()) => {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: timezone, timeZoneName: 'shortOffset' })
      .formatToParts(date)
      .find((p) => p.type === 'timeZoneName')?.value;
    return part === 'GMT' ? 'GMT+0' : part ?? '';
  } catch {
    return '';
  }
};

/**
 * Major cities per country (largest first), for "Sehri & iftar time in {country}" lists and
 * for finding the country of a city-only URL (/ramadan/iftar-sehri-time-{city}).
 * Names must be spelled the way the prayer API recognizes them.
 */
export const MAJOR_CITIES: Record<string, string[]> = {
  Bangladesh: ['Dhaka', 'Chittagong', 'Khulna', 'Rajshahi', 'Sylhet', 'Barisal', 'Rangpur', 'Mymensingh', 'Comilla', 'Narayanganj', 'Gazipur', "Cox's Bazar"],
  India: ['New Delhi', 'Mumbai', 'Kolkata', 'Hyderabad', 'Bangalore', 'Chennai', 'Lucknow', 'Ahmedabad', 'Srinagar'],
  Algeria: ['Algiers', 'Oran', 'Constantine', 'Annaba', 'Blida', 'Setif'],
  Turkey: ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya', 'Konya'],
  'Saudi Arabia': ['Makkah', 'Madinah', 'Riyadh', 'Jeddah', 'Dammam', 'Taif'],
  Indonesia: ['Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Semarang', 'Makassar'],
  Pakistan: ['Islamabad', 'Karachi', 'Lahore', 'Faisalabad', 'Rawalpindi', 'Peshawar', 'Multan', 'Quetta'],
  Malaysia: ['Kuala Lumpur', 'George Town', 'Johor Bahru', 'Ipoh', 'Kota Kinabalu', 'Kuching'],
  'United States': ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Dallas', 'Detroit'],
  'United Kingdom': ['London', 'Birmingham', 'Manchester', 'Bradford', 'Leeds', 'Glasgow'],
  Mauritania: ['Nouakchott', 'Nouadhibou'],
  'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Al Ain'],
  Morocco: ['Rabat', 'Casablanca', 'Marrakesh', 'Fes', 'Tangier'],
  Singapore: ['Singapore'],
  France: ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Lille'],
  Canada: ['Toronto', 'Montreal', 'Ottawa', 'Calgary', 'Vancouver', 'Edmonton'],
  Syria: ['Damascus', 'Aleppo', 'Homs'],
  Qatar: ['Doha', 'Al Rayyan'],
  Kuwait: ['Kuwait City'],
  Nigeria: ['Lagos', 'Abuja', 'Kano', 'Ibadan', 'Kaduna'],
  Jordan: ['Amman', 'Zarqa', 'Irbid'],
  Iraq: ['Baghdad', 'Basra', 'Mosul', 'Erbil', 'Najaf'],
  Australia: ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide'],
  Italy: ['Rome', 'Milan', 'Naples', 'Turin'],
  Germany: ['Berlin', 'Hamburg', 'Munich', 'Cologne', 'Frankfurt'],
};

/** Major cities of a country, its default city first. */
export const majorCities = (country: string) => {
  const c = COUNTRIES.find((x) => x.name.toLowerCase() === country.toLowerCase());
  const list = MAJOR_CITIES[c?.name ?? country] ?? [];
  return c && !list.includes(c.city) ? [c.city, ...list] : list;
};

/** A listed city by slug ("chittagong" -> { city: 'Chittagong', country: 'Bangladesh' }). */
export const findListedCity = (citySlug: string) => {
  const slug = decodeURIComponent(citySlug).toLowerCase();
  for (const c of COUNTRIES) {
    const city = majorCities(c.name).find((name) => toSlug(name) === slug);
    if (city) return { city, country: c.name };
  }
  return null;
};
