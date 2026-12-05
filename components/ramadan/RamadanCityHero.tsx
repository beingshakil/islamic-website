"use client";
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/components/LocaleLink';
import SettingsModal from '@/components/SettingsModal';
import FastingCountdown from '@/components/ramadan/FastingCountdown';
import { HIJRI_MONTHS, hijriOf, isoToDate } from '@/utils/hijri';
import { localizePath } from '@/utils/i18n';
import { fastingMinutes, longDuration } from '@/utils/ramadanCity';
import { ramadanCityPath, toSlug } from '@/utils/routes';
import { getDefaultMethodForCountry } from '@/utils/prayerMethods';
import { formatTime } from '@/utils/time';

interface RamadanCityHeroProps {
  city: string;
  country: string;
  timezone: string;
  /** Country's moon-sighting adjustment, for the Hijri date. */
  adjust: number;
  coords?: { latitude: number; longitude: number } | null;
  /** Today in the city ("2026-12-05") and its server-fetched timings. */
  todayIso: string;
  todayTimings?: Record<string, string> | null;
}

const SETTINGS_KEY = 'islamic-website-settings';
const DAY_MS = 86_400_000;
const shiftIso = (iso: string, days: number) => new Date(isoToDate(iso).getTime() + days * DAY_MS).toISOString().slice(0, 10);
const longDate = (iso: string) => isoToDate(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const shortDate = (iso: string) => isoToDate(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** Times for one day, by coordinates when known (the API's name lookup can miss small places). Cached per page view. */
const cacheByDay = new Map<string, Record<string, string>>();
async function fetchDay(city: string, country: string, coords: RamadanCityHeroProps['coords'], iso: string) {
  const [y, m, d] = iso.split('-');
  const params = new URLSearchParams({
    // Same as the server: coordinates carry the country's default method, names let the API pick it.
    ...(coords
      ? { latitude: String(coords.latitude), longitude: String(coords.longitude), ...getDefaultMethodForCountry(country) }
      : { city, country }),
    date: `${d}-${m}-${y}`,
  });
  const key = params.toString();
  if (cacheByDay.has(key)) return cacheByDay.get(key)!;
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/prayer-times?${key}`);
  if (res.status === 429) throw new Error('The prayer times service is busy. Please try again in a minute.');
  if (!res.ok) throw new Error('Could not load times for that date.');
  const json = await res.json();
  if (!json?.timings) throw new Error('Could not load times for that date.');
  cacheByDay.set(key, json.timings);
  return json.timings as Record<string, string>;
}

/**
 * Location and date line, sehri/iftar cards and countdown for the Ramadan city page.
 * The location opens the settings modal (saving goes to that city's page); the date can be
 * changed with the picker or the arrows to see sehri and iftar on any day.
 */
export default function RamadanCityHero({ city, country, timezone, adjust, coords, todayIso, todayTimings }: RamadanCityHeroProps) {
  const router = useRouter();
  const locale = useLocale();
  const dateInput = useRef<HTMLInputElement>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<any>({ locationType: 'manual', country, city, timeFormat: '12', juristicMethod: '1', calculationMethod: '1', tune: '' });
  const [iso, setIso] = useState(todayIso);
  const [timings, setTimings] = useState<Record<string, string> | null | undefined>(todayTimings);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Saved preferences (time format etc.); the location always comes from the URL.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      if (saved) setSettings((prev: any) => ({ ...prev, ...JSON.parse(saved), country, city }));
    } catch { /* ignore broken settings */ }
  }, [city, country]);

  useEffect(() => {
    if (iso === todayIso) { setTimings(todayTimings); setError(null); return; }
    let active = true;
    setLoading(true);
    setError(null);
    fetchDay(city, country, coords, iso)
      .then((t) => { if (active) setTimings(t); })
      .catch((e) => { if (active) { setTimings(null); setError(e.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [iso, todayIso, todayTimings, city, country, coords]);

  const handleSave = (next: any) => {
    setSettings(next);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    document.cookie = `user-settings=${encodeURIComponent(JSON.stringify(next))};max-age=${30 * 86400};path=/;SameSite=Lax`;
    if (next.city && toSlug(next.city) !== toSlug(city)) router.push(localizePath(locale, ramadanCityPath(next.city)));
  };

  const openPicker = () => {
    const el = dateInput.current;
    if (!el) return;
    try { el.showPicker(); } catch { el.focus(); el.click(); }
  };

  const fmt = settings.timeFormat || '12';
  const isToday = iso === todayIso;
  const h = hijriOf(isoToDate(iso), adjust);
  const ramadanDay = h.month === 9 ? h.day : null;
  const t = (k: string) => (loading ? '...' : timings?.[k] ? formatTime(timings[k].slice(0, 5), fmt) : '--:--');
  const when = isToday ? 'Today' : shortDate(iso);
  const arrow = 'w-7 h-7 rounded-full flex items-center justify-center text-softgray hover:text-primary-700 hover:bg-white dark:hover:bg-primary-900/40 transition-colors';

  return (
    <>
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} onSave={handleSave} currentSettings={settings} />

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-charcoal/80 dark:text-gray-300">
        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="inline-flex items-center gap-1.5 uppercase tracking-wide font-medium rounded-full px-3 py-1 hover:bg-white dark:hover:bg-primary-900/40 hover:text-primary-700 transition-colors"
          title="Change location"
        >
          {city}, {country}
          <i className="fa-solid fa-location-dot text-primary-500" aria-hidden="true"></i>
          <i className="fa-solid fa-pen-to-square text-[10px] text-softgray" aria-hidden="true"></i>
        </button>
        <span className="text-gray-300 dark:text-primary-800" aria-hidden="true">|</span>

        <span className="inline-flex items-center gap-0.5">
          <button type="button" onClick={() => setIso(shiftIso(iso, -1))} className={arrow} aria-label="Previous day">
            <i className="fa-solid fa-chevron-left text-[10px]" aria-hidden="true"></i>
          </button>
          <span className="relative">
            <button
              type="button"
              onClick={openPicker}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 hover:bg-white dark:hover:bg-primary-900/40 hover:text-primary-700 transition-colors"
              title="Change date"
            >
              <i className="fa-regular fa-calendar text-primary-500" aria-hidden="true"></i>
              {longDate(iso)}
            </button>
            <input
              ref={dateInput}
              type="date"
              value={iso}
              onChange={(e) => e.target.value && setIso(e.target.value)}
              className="absolute inset-0 opacity-0 pointer-events-none"
              tabIndex={-1}
              aria-label="Choose a date"
            />
          </span>
          <button type="button" onClick={() => setIso(shiftIso(iso, 1))} className={arrow} aria-label="Next day">
            <i className="fa-solid fa-chevron-right text-[10px]" aria-hidden="true"></i>
          </button>
        </span>

        <span className="text-gray-300 dark:text-primary-800" aria-hidden="true">•</span>
        <span>{h.day} {HIJRI_MONTHS[h.month - 1]}, {h.year}</span>
        {ramadanDay && (
          <span className="text-xs font-semibold text-primary-700 dark:text-primary-300 bg-primary-100 dark:bg-primary-900/40 px-2 py-0.5 rounded-full">Ramadan day {ramadanDay}</span>
        )}
        {!isToday && (
          <button type="button" onClick={() => setIso(todayIso)} className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline">
            Back to today
          </button>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { label: `Sehri Time ${when} ${city}`, time: t('Fajr'), icon: 'fa-solid fa-sun' },
          { label: `Iftar Time ${when} ${city}`, time: t('Maghrib'), icon: 'fa-solid fa-moon' },
        ].map((x) => (
          <div key={x.icon} className="rounded-2xl bg-white/70 dark:bg-[#0A2B20] border border-primary-100 dark:border-primary-800/50 px-6 py-6">
            <p className="flex items-center justify-center gap-2 font-semibold text-charcoal dark:text-white">
              <i className={`${x.icon} text-accent`} aria-hidden="true"></i> {x.label}
            </p>
            <p className="mt-3 text-4xl font-bold text-primary-600 dark:text-primary-400 tabular-nums">{x.time}</p>
          </div>
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="mt-4">
        {isToday ? (
          <FastingCountdown fajr={timings?.Fajr} maghrib={timings?.Maghrib} timezone={timezone} timeFormat={fmt} />
        ) : (
          <div className="rounded-2xl bg-white/70 dark:bg-[#0A2B20] border border-primary-100 dark:border-primary-800/50 px-6 py-6 text-center">
            <p className="flex items-center justify-center gap-2 text-lg font-semibold text-charcoal dark:text-white">
              <i className="fa-solid fa-hourglass-half text-accent" aria-hidden="true"></i> Fasting Duration on {longDate(iso)}
            </p>
            <p className="mt-2 text-3xl font-bold text-primary-600 dark:text-primary-400">
              {loading ? '...' : longDuration(fastingMinutes(timings?.Fajr, timings?.Maghrib))}
            </p>
            <p className="mt-2 text-xs text-softgray dark:text-gray-400">From sehri (Fajr) to iftar (Maghrib) in {city}.</p>
          </div>
        )}
      </div>
    </>
  );
}
