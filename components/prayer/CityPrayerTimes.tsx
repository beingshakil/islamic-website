"use client";
import { useState, useEffect } from 'react';
import Link, { useLocale } from '@/components/LocaleLink';
import HijriDateLink from '@/components/HijriDateLink';
import DateSwitcher from '@/components/DateSwitcher';
import { apiDate, shortDate, todayIsoIn, weekday } from '@/utils/dates';
import { localizePath } from '@/utils/i18n';
import { useRouter } from 'next/navigation';
import SettingsModal from '@/components/SettingsModal';
import PrayerFetchStatus from '@/components/prayer/PrayerFetchStatus';
import { usePrayerTimes } from '@/utils/prayerApi';
import CityPrayerInsights from '@/components/prayer/CityPrayerInsights';
import PrayerSchedule from '@/components/prayer/PrayerSchedule';
import { cityPrayerTimesPath, fromSlug, toSlug } from '@/utils/routes';
import { CALCULATION_METHODS, cityFaqs } from '@/utils/prayerContent';
import { DEFAULT_METHOD } from '@/utils/site';
import { findCountryBySlug } from '@/utils/countries';
import { islamicDate } from '@/utils/hijri';
import type { CityLocation } from '@/utils/geo';

interface CityPrayerTimesProps {
  country: string; // slug, e.g. "bangladesh"
  city: string;    // slug, e.g. "dhaka"
  /** Server-fetched times (default method), so they are in the initial HTML. */
  initialData?: any;
  /** Server-fetched coordinates and time zone of the city (null if unknown). */
  location?: CityLocation | null;
}

export default function CityPrayerTimes({ country, city, initialData, location }: CityPrayerTimesProps) {
  const router = useRouter();
  const locale = useLocale();
  const cityName = fromSlug(city);
  const countryName = fromSlug(country);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [userSettings, setUserSettings] = useState<any>({
    locationType: 'manual',
    country: countryName,
    city: cityName,
    timeFormat: '12',
    juristicMethod: '1',
    calculationMethod: '1',
    tune: ''
  });
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  // Day picked in the header (null = today). Only the schedule follows it; the FAQ and
  // summary below always describe today.
  const [selectedIso, setSelectedIso] = useState<string | null>(null);

  // Load calculation preferences; the location always comes from the URL.
  useEffect(() => {
    try {
      const saved = localStorage.getItem('islamic-website-settings');
      if (saved) setUserSettings((prev: any) => ({ ...prev, ...JSON.parse(saved), country: countryName, city: cityName }));
    } catch (e) {
      console.error('Error loading settings:', e);
    } finally {
      setSettingsLoaded(true);
    }
  }, [countryName, cityName]);

  const handleSettingsSave = (newSettings: any) => {
    setUserSettings(newSettings);
    localStorage.setItem('islamic-website-settings', JSON.stringify(newSettings));
    if (newSettings.city && newSettings.country &&
        (toSlug(newSettings.city) !== city || toSlug(newSettings.country) !== country)) {
      router.push(localizePath(locale, cityPrayerTimesPath(newSettings.country, newSettings.city)));
    }
  };

  const baseQuery = { city: cityName, country: countryName, school: userSettings.juristicMethod, method: userSettings.calculationMethod, tune: userSettings.tune || '' };
  const { data: prayerData, loading, error, retryIn, retry } = usePrayerTimes(
    settingsLoaded ? baseQuery : null,
    initialData ? { query: { city: cityName, country: countryName, ...DEFAULT_METHOD }, data: initialData } : null
  );
  const day = usePrayerTimes(settingsLoaded && selectedIso ? { ...baseQuery, date: apiDate(selectedIso) } : null);
  const shown = selectedIso
    ? { data: day.data, loading: day.loading, error: day.error, retryIn: day.retryIn, retry: day.retry }
    : { data: prayerData, loading, error, retryIn, retry };

  const methodName = CALCULATION_METHODS[userSettings.calculationMethod] || 'Karachi';
  const juristicName = userSettings.juristicMethod === '1' ? 'Hanafi' : 'Standard (Shafi, Maliki, Hambali)';
  const faqs = cityFaqs({ city: cityName, timings: prayerData?.timings, timeFormat: userSettings.timeFormat });

  // Values for the "Today's Islamic Prayer Times" summary.
  const countryInfo = findCountryBySlug(country);
  const timezone = location?.timezone || countryInfo?.timezone || prayerData?.timezone;
  // Same Hijri date as the header link (country's moon-sighting adjustment); API date otherwise.
  const hijriToday = countryInfo ? islamicDate(countryInfo.timezone, countryInfo.hijriAdjust) : null;
  const hijri = hijriToday ? `${hijriToday.day} ${hijriToday.monthName} ${hijriToday.year}` : prayerData?.hijriDate;
  const [dd, mm, yyyy] = String(prayerData?.date ?? '').split('-').map(Number);
  const date = yyyy
    ? new Date(Date.UTC(yyyy, mm - 1, dd)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    : undefined;

  return (
    <div className="bg-background dark:bg-[#061C14] min-h-screen pb-20 transition-colors duration-300">
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSettingsSave}
        currentSettings={userSettings}
      />

      {/* 1. HEADER */}
      <section className="bg-white dark:bg-[#0A2B20] pt-12 pb-20 text-center border-b border-gray-100 dark:border-primary-900 shadow-[0_4px_20px_rgb(0,0,0,0.02)] relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full bg-gradient-to-b from-primary-50/50 to-transparent pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-sm text-softgray dark:text-gray-400 font-medium mb-6">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-primary-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] text-primary-300 dark:text-primary-600"></i>
            <Link href="/countries" className="hover:text-primary-700 dark:hover:text-primary-300 transition-colors">Countries</Link>
            <i className="fa-solid fa-chevron-right text-[10px] text-primary-300 dark:text-primary-600"></i>
            <span>{countryName}</span>
            <i className="fa-solid fa-chevron-right text-[10px] text-primary-300 dark:text-primary-600"></i>
            <span className="text-charcoal dark:text-white font-bold">{cityName}</span>
          </nav>

          <div className="w-14 h-14 mx-auto bg-primary-50 dark:bg-primary-900/30 rounded-full flex items-center justify-center text-accent mb-6 shadow-sm">
            <i className="fa-solid fa-mosque text-2xl"></i>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-charcoal dark:text-white mb-4 tracking-tight">
            Prayer Times in {cityName} Today
          </h1>
          <p className="text-softgray dark:text-gray-400 text-base md:text-lg mb-8 max-w-2xl mx-auto">
            Today&apos;s Fajr, Dhuhr, Asr, Maghrib and Isha times for {cityName}, {countryName} based on the <span className="text-primary-700 dark:text-primary-400 font-bold">{juristicName}</span> juristic method and <span className="text-primary-700 dark:text-primary-400 font-bold">{methodName}</span> calculation.
          </p>

          <div className="inline-flex flex-wrap items-center justify-center gap-3 text-sm text-softgray dark:text-gray-400 font-semibold bg-gray-50/80 dark:bg-[#061C14]/50 px-6 py-2.5 rounded-full border border-gray-100 dark:border-primary-900">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-2 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
              title="Change location or calculation method"
            >
              <i className="fa-solid fa-location-dot text-primary-500"></i> {cityName}, {countryName}
              <i className="fa-solid fa-pen-to-square text-[11px]"></i>
            </button>
            <span className="text-gray-300 dark:text-primary-800">|</span>
            <DateSwitcher country={countryName} value={selectedIso} onChange={setSelectedIso} timezone={timezone} />
            <span className="text-gray-300 dark:text-primary-800">|</span>
            <span className="flex items-center gap-2 text-primary-700 dark:text-primary-400">
              <i className="fa-regular fa-moon"></i> <HijriDateLink country={countryName} iso={selectedIso} fallback={shown.data?.hijriDate} />
            </span>
          </div>
        </div>
      </section>

      {/* 2. SCHEDULE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
        <div className="bg-white dark:bg-[#0A2B20] rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-none border border-gray-100/50 dark:border-primary-800/50 overflow-hidden mb-8">
          <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100 dark:border-primary-800/50">
            <h2 className="flex items-center gap-3 text-primary-700 dark:text-primary-400 font-bold text-base">
              <span className="w-1.5 h-5 bg-accent rounded-full" aria-hidden="true"></span>
              {selectedIso ? `Prayer Schedule in ${cityName} · ${shortDate(selectedIso)}` : <>Today&apos;s Prayer Schedule in {cityName}</>}
            </h2>
            <span suppressHydrationWarning className="text-sm text-softgray dark:text-gray-400 font-semibold bg-gray-50 dark:bg-[#061C14] px-3 py-1 rounded-lg border border-gray-100 dark:border-primary-900">
              {weekday(selectedIso ?? todayIsoIn(timezone))}
            </span>
          </div>

          {shown.error || shown.retryIn > 0 ? (
            <PrayerFetchStatus error={shown.error} retryIn={shown.retryIn} onRetry={shown.retry} />
          ) : (
            <PrayerSchedule
              city={cityName}
              country={countryName}
              timings={shown.loading ? null : shown.data?.timings}
              timeFormat={userSettings.timeFormat}
              timezone={timezone}
              live={!selectedIso}
            />
          )}
        </div>
      </section>

      {/* 3. FAQ + TODAY'S SUMMARY (per-city values in bold) */}
      <CityPrayerInsights
        city={cityName}
        country={countryName}
        timings={loading ? null : prayerData?.timings}
        timeFormat={userSettings.timeFormat}
        methodId={userSettings.calculationMethod}
        faqs={faqs}
        timezone={timezone}
        location={location}
        date={date}
        hijri={hijri}
      />

      {/* 4. ABOUT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <h2 className="text-2xl font-bold text-charcoal dark:text-white tracking-tight mb-4">
          About Salah Times in {cityName}, {countryName}
        </h2>
        <div className="max-w-4xl space-y-4 text-base text-charcoal dark:text-gray-300 leading-relaxed">
          <p>
            Muslims in {cityName} pray five daily prayers (salah): Fajr before sunrise, Dhuhr after midday, Asr in the afternoon,
            Maghrib just after sunset and Isha at night. Because these times follow the position of the sun, the namaz and azan times
            in {cityName} change slightly every day.
          </p>
          <p>
            This page shows today&apos;s prayer times for {cityName} calculated with the {methodName} method and the {juristicName} juristic
            method for Asr. Tap your location above to change the city or calculation method, or open any prayer to see its start and end time.
          </p>
        </div>
      </section>
    </div>
  );
}
