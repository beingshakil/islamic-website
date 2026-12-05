// Server-side city coordinates and time zone, for the "Today's prayer times" summary.
// The prayer API does not return coordinates, so they come from Open-Meteo's free
// geocoding API (no key). A city's location never changes: cached for 30 days.
// Returns null on any failure; the page then leaves the location sentence out.

export interface CityLocation {
  latitude: number;
  longitude: number;
  timezone: string;
}

export async function getCityLocation(city: string, country: string): Promise<CityLocation | null> {
  const params = new URLSearchParams({ name: city, count: '10', language: 'en', format: 'json' });
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {
      next: { revalidate: 60 * 60 * 24 * 30 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const results: any[] = json?.results ?? [];
    // Same-named places exist in many countries: only accept one in the page's country.
    const match = results.find((r) => r.country?.toLowerCase() === country.toLowerCase());
    if (!match || typeof match.latitude !== 'number' || typeof match.longitude !== 'number') return null;
    return {
      latitude: Math.round(match.latitude * 10000) / 10000,
      longitude: Math.round(match.longitude * 10000) / 10000,
      timezone: match.timezone || '',
    };
  } catch {
    return null;
  }
}

/** Best match for a bare city name (any country), for URLs that carry no country. */
export async function geocodeCity(name: string): Promise<(CityLocation & { name: string; country: string }) | null> {
  const params = new URLSearchParams({ name, count: '1', language: 'en', format: 'json' });
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {
      next: { revalidate: 60 * 60 * 24 * 30 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const r = (await res.json())?.results?.[0];
    if (!r?.country || typeof r.latitude !== 'number' || typeof r.longitude !== 'number') return null;
    return {
      name: r.name,
      country: r.country,
      latitude: Math.round(r.latitude * 10000) / 10000,
      longitude: Math.round(r.longitude * 10000) / 10000,
      timezone: r.timezone || '',
    };
  } catch {
    return null;
  }
}

const KAABA = { lat: 21.4225, lon: 39.8262 };
const rad = (d: number) => (d * Math.PI) / 180;
const COMPASS = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];

/** Qibla bearing (degrees from true north), its compass direction and the distance to Makkah. */
export const qiblaFrom = (lat: number, lon: number) => {
  const φ1 = rad(lat), φ2 = rad(KAABA.lat), Δλ = rad(KAABA.lon - lon);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  const a = Math.sin((φ2 - φ1) / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return { bearing: Math.round(bearing * 10) / 10, direction: COMPASS[Math.round(bearing / 45) % 8], distanceKm: Math.round(distanceKm) };
};

/** "23.6833°N, 90.5167°E" */
export const formatCoords = (lat: number, lon: number) =>
  `${Math.abs(lat).toFixed(4)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(4)}°${lon >= 0 ? 'E' : 'W'}`;
