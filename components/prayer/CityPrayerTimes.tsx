"use client";
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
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
import { cityFaqs } from '@/utils/prayerContent';
import { getJuristicLabel, getMethodLabel } from '@/utils/prayerMethods';
import { findCountryBySlug } from '@/utils/countries';
import { islamicDate } from '@/utils/hijri';
import type { CityLocation } from '@/utils/geo';

interface CityPrayerTimesProps {
  country: string; // slug, e.g. "bangladesh"
  city: string;    // slug, e.g. "dhaka"
  /** Server-fetched times (country default method), so they are in the initial HTML. */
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
    juristicMethod: '',
    calculationMethod: '',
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

  // No method unless the visitor chose one: the API then uses the country's default.
  const baseQuery = {
    city: cityName,
    country: countryName,
    school: userSettings.juristicMethod || undefined,
    method: userSettings.calculationMethod || undefined,
    tune: userSettings.tune || undefined,
  };
  const { data: prayerData, loading, error, retryIn, retry } = usePrayerTimes(
    settingsLoaded ? baseQuery : null,
    initialData ? { query: { city: cityName, country: countryName }, data: initialData } : null
  );
  const day = usePrayerTimes(settingsLoaded && selectedIso ? { ...baseQuery, date: apiDate(selectedIso) } : null);
  const shown = selectedIso
    ? { data: day.data, loading: day.loading, error: day.error, retryIn: day.retryIn, retry: day.retry }
    : { data: prayerData, loading, error, retryIn, retry };

  const methodName = getMethodLabel(countryName, userSettings.calculationMethod);
  const juristicName = getJuristicLabel(countryName, userSettings.juristicMethod);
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
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-20 transition-colors duration-300">
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSettingsSave}
        currentSettings={userSettings}
      />

      {/* 1. HEADER */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50/70 via-white to-white dark:from-[#0E1E19] dark:via-[#0D1412] dark:to-[#0B0F0E] pt-10 sm:pt-14 pb-20 sm:pb-24 text-center border-b border-gray-100 dark:border-white/[0.06]">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full text-primary-700 dark:text-emerald-300 opacity-[0.035] dark:opacity-[0.045] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="city-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M32 4 L60 32 L32 60 L4 32 Z" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="32" cy="32" r="6" fill="none" stroke="currentColor" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#city-grid)" />
        </svg>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-medium mb-6">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <Link href="/countries" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Countries</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <span>{countryName}</span>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">{cityName}</span>
          </nav>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="w-14 h-14 mx-auto bg-white dark:bg-[#17201D] border border-primary-100 dark:border-white/[0.08] rounded-2xl flex items-center justify-center text-accent mb-5 shadow-sm"
          >
            <i className="fa-solid fa-mosque text-2xl animate-[sky-float_6s_ease-in-out_infinite]"></i>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] mb-4 tracking-tight"
          >
            Prayer Times in {cityName} Today
          </motion.h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-sm sm:text-base md:text-lg mb-7 max-w-2xl mx-auto leading-relaxed">
            Today&apos;s Fajr, Dhuhr, Asr, Maghrib and Isha times for {cityName}, {countryName} based on the{' '}
            <span className="text-primary-700 dark:text-emerald-300 font-semibold">{juristicName}</span> juristic method and{' '}
            <span className="text-primary-700 dark:text-emerald-300 font-semibold">{methodName}</span> calculation.
          </p>

          <div className="inline-flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-semibold bg-white/90 dark:bg-[#121816]/90 backdrop-blur-md px-5 py-2.5 rounded-full border border-gray-200/80 dark:border-white/[0.08] shadow-sm">
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-2 hover:text-primary-700 dark:hover:text-emerald-300 transition-colors"
              title="Change location or calculation method"
            >
              <i className="fa-solid fa-location-dot text-primary-500 dark:text-emerald-400"></i> {cityName}, {countryName}
              <i className="fa-solid fa-pen-to-square text-[11px] opacity-70"></i>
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white/95 dark:bg-[#121816]/95 backdrop-blur-xl rounded-3xl shadow-[0_14px_40px_rgba(0,0,0,0.07),inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden mb-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 py-4 sm:py-5 border-b border-black/[0.05] dark:border-white/[0.07]">
            <h2 className="flex items-center gap-3 text-primary-700 dark:text-[#F0F4F2] font-bold text-sm sm:text-base">
              <span className="w-1.5 h-5 bg-accent rounded-full" aria-hidden="true"></span>
              {selectedIso ? `Prayer Schedule in ${cityName} · ${shortDate(selectedIso)}` : <>Today&apos;s Prayer Schedule in {cityName}</>}
            </h2>
            <span suppressHydrationWarning className="text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-semibold bg-gray-50 dark:bg-[#17201D] px-3 py-1 rounded-lg border border-gray-100 dark:border-white/[0.08]">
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
        </motion.div>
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
