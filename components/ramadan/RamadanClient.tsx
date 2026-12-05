"use client";
import { useEffect, useMemo, useState } from 'react';
import Link from '@/components/LocaleLink';
import SettingsModal from '@/components/SettingsModal';
import FaqAccordion from '@/components/prayer/FaqAccordion';
import TextCard from '@/components/ramadan/TextCard';
import { usePrayerTimes } from '@/utils/prayerApi';
import { findCountryBySlug } from '@/utils/countries';
import { islamicDate } from '@/utils/hijri';
import { ramadanByCountry, ramadanCycle, startOfDayIn, type RamadanDate } from '@/utils/ramadan';
import {
  FASTING_VERSE, IFTAR_DUA, LAYLATUL_QADR_DUA, LAYLATUL_QADR_HADITH, RAMADAN_HADITH, ramadanFaqs,
} from '@/utils/ramadanContent';
import { calendarPath, cityPrayerTimesPath, islamicDatePath, ramadanCityPath, toSlug } from '@/utils/routes';
import { formatTime } from '@/utils/time';
import { DEFAULT_METHOD } from '@/utils/site';

export interface RamadanSettings {
  city: string;
  country: string;
  timeFormat?: string;
  juristicMethod?: string;
  calculationMethod?: string;
  tune?: string;
  [key: string]: any;
}

interface RamadanClientProps {
  /** From the settings cookie (or the Dhaka default), so the server HTML matches. */
  initialSettings: RamadanSettings;
  /** Server-fetched times for initialSettings' city (default method). */
  initialData?: any;
}

const SETTINGS_KEY = 'islamic-website-settings';
const COUNTRIES_SHOWN = 16;

/** Time zone and moon-sighting adjustment for a place; unlisted countries use the API's zone. */
const placeOf = (country: string, apiTimezone?: string) => {
  const c = findCountryBySlug(toSlug(country));
  return { timezone: c?.timezone || apiTimezone || 'UTC', adjust: c?.hijriAdjust ?? 0, listed: !!c };
};

/** "5:06 AM" -> ["5:06", "AM"], for the small AM/PM styling. */
const splitTime = (t: string) => {
  const m = t.match(/^(\S+)\s?(AM|PM)?$/);
  return m ? [m[1], m[2] ?? ''] : [t, ''];
};

/** Live days/hours/minutes until `target` (epoch ms). Null until mounted. */
function useCountdown(target: number) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);
  if (now == null) return null;
  const left = Math.max(0, target - now);
  return {
    days: Math.floor(left / 86_400_000),
    hours: Math.floor((left % 86_400_000) / 3_600_000),
    minutes: Math.floor((left % 3_600_000) / 60_000),
  };
}

function KeyDateCard({ d, upNext }: { d: RamadanDate; upNext: boolean }) {
  const when = d.daysLeft > 1 ? `In ${d.daysLeft} days` : d.daysLeft === 1 ? 'Tomorrow' : d.daysLeft === 0 ? 'Today' : 'Passed';
  return (
    <li className={`relative h-full rounded-2xl border bg-white dark:bg-[#0A2B20] p-5 flex flex-col ${upNext ? 'border-primary-500 dark:border-primary-400 shadow-[0_8px_24px_rgb(15,61,46,0.10)]' : 'border-gray-100 dark:border-primary-800/50'} ${d.daysLeft < 0 ? 'opacity-60' : ''}`}>
      {upNext && (
        <span className="absolute -top-2.5 right-4 text-[11px] font-bold text-white bg-primary-600 px-2.5 py-0.5 rounded-full">Up next</span>
      )}
      <span className="w-9 h-9 rounded-full bg-primary-50 dark:bg-primary-900/40 text-primary-600 dark:text-primary-300 flex items-center justify-center mb-4">
        <i className={d.icon} aria-hidden="true"></i>
      </span>
      <h3 className="font-bold text-charcoal dark:text-white leading-snug">{d.name}</h3>
      <p className="text-sm text-softgray dark:text-gray-400 mt-1"><time dateTime={d.iso}>{d.gregorian}</time></p>
      <p className="text-xs text-softgray/80 dark:text-gray-500 mt-0.5">{d.note}</p>
      <p className="mt-auto pt-5 text-sm font-semibold text-primary-600 dark:text-primary-400">{when}</p>
    </li>
  );
}

export default function RamadanClient({ initialSettings, initialData }: RamadanClientProps) {
  const [settings, setSettings] = useState<RamadanSettings>(initialSettings);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);

  // Saved settings in this browser win over the cookie (other pages only write localStorage).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      if (saved) setSettings((prev) => ({ ...prev, ...JSON.parse(saved) }));
    } catch { /* ignore broken settings */ }
    setSettingsLoaded(true);
  }, []);

  const handleSave = (next: RamadanSettings) => {
    setSettings(next);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    document.cookie = `user-settings=${encodeURIComponent(JSON.stringify(next))};max-age=${30 * 86400};path=/;SameSite=Lax`;
  };

  const { city, country } = settings;
  const timeFormat = settings.timeFormat || '12';
  const { data: prayerData, loading } = usePrayerTimes(
    settingsLoaded
      ? { city, country, school: settings.juristicMethod ?? '1', method: settings.calculationMethod ?? '1', tune: settings.tune || '' }
      : null,
    initialData ? { query: { city: initialSettings.city, country: initialSettings.country, ...DEFAULT_METHOD }, data: initialData } : null
  );

  const place = placeOf(country, prayerData?.timezone);
  const cycle = useMemo(() => ramadanCycle(place.timezone, place.adjust), [place.timezone, place.adjust]);
  const today = useMemo(() => islamicDate(place.timezone, place.adjust), [place.timezone, place.adjust]);
  const byCountry = useMemo(() => ramadanByCountry(), []);

  const target = cycle ? startOfDayIn(cycle.dayOfRamadan ? cycle.eid.iso : cycle.firstFast.iso, place.timezone) : 0;
  const countdown = useCountdown(target);

  if (!cycle) return null;

  const fmt = (k: string) => (loading || !prayerData?.timings?.[k] ? '--:--' : formatTime(prayerData.timings[k], timeFormat));
  const sehri = fmt('Fajr');
  const iftar = fmt('Maghrib');
  const faqs = ramadanFaqs({ cycle, city, country, sehri, iftar });
  const upNextKey = cycle.keyDates.find((d) => d.daysLeft >= 0)?.key;
  const cityPath = cityPrayerTimesPath(country, city);
  const sehriIftarPath = ramadanCityPath(city);

  const q = search.trim().toLowerCase();
  const filtered = byCountry.filter((c) => c.country.toLowerCase().includes(q));
  const visible = q || showAll ? filtered : filtered.slice(0, COUNTRIES_SHOWN);

  const section = 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8';
  const h2 = 'text-3xl md:text-4xl font-bold text-charcoal dark:text-white tracking-tight text-center';
  const sub = 'text-softgray dark:text-gray-400 text-center mt-3 max-w-2xl mx-auto';
  const card = 'bg-white dark:bg-[#0A2B20] rounded-2xl border border-gray-100 dark:border-primary-800/50 shadow-[0_4px_20px_rgb(0,0,0,0.04)]';

  return (
    <div className="bg-background dark:bg-[#061C14] min-h-screen transition-colors duration-300">
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} onSave={handleSave} currentSettings={settings} />

      {/* 1. HERO: countdown + today's fasting times */}
      <section className="bg-primary-50/80 dark:bg-[#0A2B20]/60 pt-10 pb-16 border-b border-primary-100/60 dark:border-primary-900">
        <div className={section}>
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-sm text-softgray dark:text-gray-400 font-medium mb-4">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-primary-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] text-primary-300 dark:text-primary-600" aria-hidden="true"></i>
            <span className="text-primary-700 dark:text-primary-300 font-semibold">Ramadan</span>
          </nav>

          <h1 className="text-4xl md:text-5xl font-bold text-charcoal dark:text-white tracking-tight text-center">
            Ramadan Mubarak {cycle.year}
          </h1>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-charcoal/80 dark:text-gray-300 font-medium">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex items-center gap-2 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
              title="Change location"
            >
              {city}, {country} <i className="fa-solid fa-location-dot text-primary-500" aria-hidden="true"></i>
            </button>
            <span className="text-gray-300 dark:text-primary-800" aria-hidden="true">|</span>
            <span suppressHydrationWarning>{today.gregorianLong}</span>
            <span className="text-gray-300 dark:text-primary-800" aria-hidden="true">•</span>
            {place.listed ? (
              <Link href={islamicDatePath(country)} className="hover:underline" suppressHydrationWarning>
                {today.day} {today.monthName}, {today.year}
              </Link>
            ) : (
              <span suppressHydrationWarning>{today.day} {today.monthName}, {today.year}</span>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href={calendarPath()} className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 px-5 py-2.5 rounded-full transition-colors">
              <i className="fa-regular fa-calendar" aria-hidden="true"></i> Ramadan calendar
            </Link>
            <a href="#ramadan-countries" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 dark:text-primary-300 bg-primary-100/80 dark:bg-primary-900/40 hover:bg-primary-100 dark:hover:bg-primary-900/60 px-5 py-2.5 rounded-full transition-colors">
              Find your country <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true"></i>
            </a>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Countdown */}
            <div className={`${card} px-6 py-7 text-center`}>
              <h2 className="text-xl md:text-2xl font-semibold text-charcoal dark:text-white">
                {cycle.dayOfRamadan ? 'Until Eid ul-Fitr' : 'Until the first day of Ramadan'}
              </h2>
              <div className="mt-5 flex items-start justify-center gap-4 md:gap-6" aria-live="polite">
                {[
                  ['Days', countdown?.days],
                  ['Hours', countdown?.hours],
                  ['Minutes', countdown?.minutes],
                ].map(([label, value], i) => (
                  <div key={label as string} className="flex items-start gap-4 md:gap-6">
                    {i > 0 && <span className="text-3xl font-bold text-charcoal/40 dark:text-gray-600 leading-[1.2]" aria-hidden="true">:</span>}
                    <div className="min-w-[3.5rem]">
                      <p className="text-4xl md:text-5xl font-bold text-primary-600 dark:text-primary-400 tabular-nums leading-tight">
                        {value == null ? '--' : String(value).padStart(2, '0')}
                      </p>
                      <p className="text-xs text-softgray dark:text-gray-400 mt-1">{label}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-sm text-softgray dark:text-gray-400">
                {cycle.dayOfRamadan ? (
                  <>Today is day <strong className="text-charcoal dark:text-white">{cycle.dayOfRamadan}</strong> of Ramadan. Eid ul-Fitr is expected on <strong className="text-charcoal dark:text-white">{cycle.eid.gregorianWeekday}</strong></>
                ) : (
                  <>The first fast is expected on <strong className="text-charcoal dark:text-white">{cycle.firstFast.gregorianWeekday}</strong></>
                )}
              </p>
            </div>

            {/* Today's sehri & iftar */}
            <div className={`${card} px-6 py-7 text-center`}>
              <h2 className="text-xl md:text-2xl font-semibold text-charcoal dark:text-white">Today&apos;s suhoor (sehri) and iftar</h2>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {[
                  ['Sehri ends', sehri, 'fa-regular fa-sun'],
                  ['Iftar', iftar, 'fa-solid fa-moon'],
                ].map(([label, time, icon]) => {
                  const [hm, ampm] = splitTime(time);
                  return (
                    <div key={label} className="rounded-xl bg-primary-50/80 dark:bg-[#061C14] border border-primary-100/70 dark:border-primary-800/50 py-4">
                      <p className="text-xs text-softgray dark:text-gray-400 flex items-center justify-center gap-1.5">
                        <i className={`${icon} text-accent`} aria-hidden="true"></i> {label}
                      </p>
                      <p className="mt-1 text-3xl font-bold text-charcoal dark:text-white tabular-nums">
                        {hm} {ampm && <span className="text-base font-semibold">{ampm}</span>}
                      </p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-xs text-softgray dark:text-gray-400 leading-relaxed">
                {cycle.dayOfRamadan
                  ? `Fasting times for day ${cycle.dayOfRamadan} of Ramadan in ${city}: sehri ends at Fajr, iftar is at Maghrib.`
                  : 'Ramadan has not started. These are today’s calculated fasting times, not the upcoming Ramadan calendar.'}{' '}
                <Link href={cityPath} className="text-primary-600 dark:text-primary-400 font-semibold hover:underline">All prayer times in {city}</Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. KEY DATES */}
      <section className={`${section} py-16`}>
        <h2 className={h2}>Ramadan {cycle.year} key dates</h2>
        <p className={sub}>Estimated dates for {city}. Final dates depend on local moon sighting.</p>
        <ul className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {cycle.keyDates.map((d) => <KeyDateCard key={d.key} d={d} upNext={d.key === upNextKey} />)}
        </ul>
        <p className="text-sm text-softgray dark:text-gray-400 text-center mt-6 max-w-2xl mx-auto">
          All dates are estimates. A night begins at sunset, so each night is listed on the evening it starts. Seek Laylatul Qadr in the odd nights of the last ten; the 27th night is not a confirmed date.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={sehriIftarPath} className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 px-5 py-2.5 rounded-full transition-colors">
            <i className="fa-regular fa-clock" aria-hidden="true"></i> Sehri &amp; iftar times in {city}
          </Link>
          <a href="#laylatul-qadr" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 dark:text-primary-300 px-5 py-2.5 rounded-full border border-primary-200 dark:border-primary-700 hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors">
            Laylatul Qadr guide <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true"></i>
          </a>
        </div>
      </section>

      {/* 3. START DATE BY COUNTRY */}
      <section id="ramadan-countries" className="bg-primary-50/80 dark:bg-[#0A2B20]/60 py-16 scroll-mt-20">
        <div className={section}>
          <h2 className={h2}>Ramadan {cycle.year} Start Date by Country</h2>
          <p className={sub}>
            Check when the first fast (first roza) of Ramadan {cycle.year}{' '}begins in your country and how many days are left.
            Dates are estimated from the Islamic calendar with each country&apos;s usual moon-sighting practice; open any country for its sehri and iftar times.
          </p>
          <div className="mt-6 max-w-sm mx-auto relative">
            <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-sm text-softgray" aria-hidden="true"></i>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your country"
              aria-label="Search your country"
              className="w-full rounded-full bg-white dark:bg-[#061C14] border border-gray-200 dark:border-primary-800 pl-10 pr-4 py-2.5 text-sm text-charcoal dark:text-white placeholder:text-softgray focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
          </div>

          <ul className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-3">
            {visible.map((c) => (
              <li key={c.country}>
                <Link
                  href={ramadanCityPath(c.city)}
                  title={`Sehri and iftar times in ${c.city}, ${c.country}`}
                  className="flex items-center justify-between gap-4 bg-white dark:bg-[#0A2B20] border border-gray-100 dark:border-primary-800/50 rounded-xl px-5 py-4 hover:border-primary-300 dark:hover:border-primary-600 transition-colors group"
                >
                  <span>
                    <span className="flex items-center gap-1.5 font-semibold text-charcoal dark:text-white group-hover:text-primary-700 dark:group-hover:text-primary-300">
                      {c.country} <i className="fa-solid fa-arrow-up-right-from-square text-[10px] text-softgray" aria-hidden="true"></i>
                    </span>
                    <span className="block text-sm text-softgray dark:text-gray-400 mt-0.5">
                      First fast: <time dateTime={c.firstFast.iso}>{c.firstFast.gregorianWeekday}</time>
                    </span>
                  </span>
                  <span className="text-sm font-semibold text-primary-600 dark:text-primary-400 whitespace-nowrap">
                    {c.dayOfRamadan ? `Day ${c.dayOfRamadan}` : c.firstFast.daysLeft === 0 ? 'Today' : `In ${c.firstFast.daysLeft} days`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {!visible.length && <p className="mt-8 text-center text-softgray">No country matches &ldquo;{search}&rdquo;.</p>}

          {!q && filtered.length > COUNTRIES_SHOWN && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setShowAll((s) => !s)}
                aria-expanded={showAll}
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 dark:text-primary-300 bg-white dark:bg-[#061C14] border border-gray-200 dark:border-primary-800 px-5 py-2.5 rounded-full hover:border-primary-300 transition-colors"
              >
                <i className="fa-solid fa-earth-asia" aria-hidden="true"></i>
                {showAll ? 'Show fewer countries' : 'View all countries'}
                <i className={`fa-solid fa-chevron-down text-[10px] transition-transform ${showAll ? 'rotate-180' : ''}`} aria-hidden="true"></i>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 4. IFTAR DUA + VERSE */}
      <section className={`${section} pt-16`}>
        <h2 className={h2}>The iftar dua and the verse on fasting</h2>
        <p className={sub}>The dua for breaking your fast and the verse that prescribes fasting, with meaning and references.</p>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          <TextCard text={IFTAR_DUA} />
          <TextCard text={FASTING_VERSE} />
        </div>
      </section>

      {/* 5. HADITH */}
      <section className={`${section} pt-16`}>
        <h2 className={h2}>Selected hadith for Ramadan</h2>
        <p className={sub}>Selected hadith about fasting and Ramadan, with references.</p>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          {RAMADAN_HADITH.map((h) => <TextCard key={h.source} text={h} tone="plain" />)}
        </div>
      </section>

      {/* 6. LAYLATUL QADR */}
      <section id="laylatul-qadr" className={`${section} pt-16 scroll-mt-20`}>
        <div className="rounded-3xl bg-primary-50/80 dark:bg-[#0A2B20] border border-primary-100/70 dark:border-primary-800/50 p-6 md:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-charcoal dark:text-white tracking-tight">Seek Laylatul Qadr in the last ten nights</h2>
            <p className="mt-3 text-softgray dark:text-gray-400 leading-relaxed">
              Seek Laylatul Qadr in the odd nights of the last ten nights of Ramadan. Do not treat the 27th night alone as certain:
              spend each of these nights in prayer, Quran recitation and dua.
            </p>
            <p className="mt-6 text-sm font-semibold text-charcoal dark:text-white">Odd nights of the last ten in {city}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {cycle.oddNights.map((n) => (
                <li key={n.night} className="text-sm bg-white dark:bg-[#061C14] border border-primary-100 dark:border-primary-800 rounded-full px-3 py-1">
                  <span className="font-semibold text-primary-700 dark:text-primary-300">Night {n.night}</span>
                  <span className="text-softgray dark:text-gray-400"> · <time dateTime={n.iso}>{n.label}</time></span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-softgray dark:text-gray-500">Each night begins at sunset on the date shown.</p>
          </div>
          <div className="grid gap-4">
            {[LAYLATUL_QADR_HADITH, LAYLATUL_QADR_DUA].map((t) => (
              <figure key={t.source} className="bg-white dark:bg-[#061C14] rounded-2xl border border-gray-100 dark:border-primary-800/50 px-5 py-5">
                <figcaption className="flex items-center gap-2 text-xs font-semibold text-primary-600 dark:text-primary-400 mb-3">
                  <i className={t.label === 'Dua' ? 'fa-solid fa-hands-praying' : 'fa-solid fa-scroll'} aria-hidden="true"></i>
                  {t.label === 'Dua' ? 'Laylatul Qadr dua' : 'Hadith on Laylatul Qadr'} · {t.source}
                </figcaption>
                <blockquote dir="rtl" lang="ar" className="font-arabic text-xl leading-[2] text-charcoal dark:text-white text-right">{t.arabic}</blockquote>
                <p className="mt-2 text-sm text-charcoal/80 dark:text-gray-300">{t.translation}</p>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 7. PLAN + FAQ */}
      <section className={`${section} py-16 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start`}>
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-charcoal dark:text-white tracking-tight">Plan your Ramadan</h2>
          <p className="mt-2 text-softgray dark:text-gray-400">Prayer times, dates and calendars to prepare for the month.</p>
          <ul className="mt-6 space-y-3">
            {[
              { href: sehriIftarPath, icon: 'fa-regular fa-calendar-days', title: `Ramadan calendar for ${city}`, text: 'Sehri and iftar time for every day of Ramadan, with today’s countdown.' },
              { href: cityPath, icon: 'fa-regular fa-clock', title: `Prayer times in ${city}`, text: 'Fajr (sehri ends) and Maghrib (iftar) with the full daily schedule.' },
              { href: calendarPath(), icon: 'fa-regular fa-calendar-check', title: 'Islamic calendar', text: 'The Hijri year with Gregorian dates, Ramadan and Eid.' },
              ...(place.listed ? [{ href: islamicDatePath(country), icon: 'fa-regular fa-moon', title: `Islamic date today in ${country}`, text: 'Today’s Hijri date with local moon-sighting adjustment.' }] : []),
              { href: '/countries', icon: 'fa-solid fa-earth-asia', title: 'Prayer times by country', text: 'Find sehri and iftar times anywhere in the world.' },
            ].map((l) => (
              <li key={l.title}>
                <Link href={l.href} className={`${card} flex items-center gap-4 px-5 py-4 hover:border-primary-300 dark:hover:border-primary-600 transition-colors group`}>
                  <span className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                    <i className={l.icon} aria-hidden="true"></i>
                  </span>
                  <span className="flex-1">
                    <span className="block font-semibold text-charcoal dark:text-white group-hover:text-primary-700 dark:group-hover:text-primary-300">{l.title}</span>
                    <span className="block text-sm text-softgray dark:text-gray-400">{l.text}</span>
                  </span>
                  <i className="fa-solid fa-arrow-right text-xs text-softgray group-hover:text-primary-600" aria-hidden="true"></i>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-charcoal dark:text-white tracking-tight">Frequently asked questions</h2>
          <p className="mt-2 mb-6 text-softgray dark:text-gray-400">Answers about Ramadan dates and fasting times.</p>
          <FaqAccordion faqs={faqs} openFirst />
        </div>
      </section>
    </div>
  );
}
