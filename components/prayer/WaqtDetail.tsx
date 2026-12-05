"use client";
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link, { useLocale } from '@/components/LocaleLink';
import HijriDateLink from '@/components/HijriDateLink';
import DateSwitcher from '@/components/DateSwitcher';
import { findCountryBySlug } from '@/utils/countries';
import { apiDate, shortDate, todayIsoIn, weekday } from '@/utils/dates';
import { localizePath } from '@/utils/i18n';
import { useRouter } from 'next/navigation';
import SettingsModal from '@/components/SettingsModal';
import PrayerFetchStatus from '@/components/prayer/PrayerFetchStatus';
import FaqList from '@/components/prayer/FaqList';
import { usePrayerTimes } from '@/utils/prayerApi';
import { cityPrayerTimesPath, fromSlug, toSlug, waqtTimePath } from '@/utils/routes';
import { PRAYERS, WAQT_INFO, waqtFaqs, waqtRange } from '@/utils/prayerContent';
import { formatTime } from '@/utils/time';
import { getJuristicLabel, getMethodLabel, getTimePartsInZone } from '@/utils/prayerMethods';

interface WaqtDetailProps {
  waqt: string;    // slug, e.g. "fajr"
  country: string; // slug, e.g. "bangladesh"
  city: string;    // slug, e.g. "dhaka"
  /** Server-fetched times (country default method), so they are in the initial HTML. */
  initialData?: any;
}

export default function WaqtDetail({ waqt, country, city, initialData }: WaqtDetailProps) {
  const router = useRouter();
  const locale = useLocale();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const info = WAQT_INFO[waqt];
  const waqtName = info?.name ?? fromSlug(waqt);
  const cityName = fromSlug(city);
  const countryName = fromSlug(country);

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
  // Day picked in the header (null = today); the FAQ below always describes today.
  const [selectedIso, setSelectedIso] = useState<string | null>(null);

  const methodName = getMethodLabel(countryName, userSettings.calculationMethod);
  const juristicName = getJuristicLabel(countryName, userSettings.juristicMethod);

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
    // Location lives in the URL on this page, so a new city means a new page.
    if (newSettings.city && newSettings.country &&
        (toSlug(newSettings.city) !== city || toSlug(newSettings.country) !== country)) {
      router.push(localizePath(locale, waqtTimePath(waqt, newSettings.country, newSettings.city)));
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
  const { data: prayerData, loading: todayLoading, error: todayError, retryIn: todayRetryIn, retry: todayRetry } = usePrayerTimes(
    settingsLoaded ? baseQuery : null,
    initialData ? { query: { city: cityName, country: countryName }, data: initialData } : null
  );
  const day = usePrayerTimes(settingsLoaded && selectedIso ? { ...baseQuery, date: apiDate(selectedIso) } : null);
  // The time card and the other-prayers list follow the picked day.
  const { data: shownData, loading, error, retryIn, retry } = selectedIso
    ? day
    : { data: prayerData, loading: todayLoading, error: todayError, retryIn: todayRetryIn, retry: todayRetry };
  const timezone = findCountryBySlug(country)?.timezone || prayerData?.timezone;
  const when = selectedIso ? shortDate(selectedIso) : 'Today';

  const { start, end } = waqtRange(waqt, shownData?.timings, userSettings.timeFormat);
  const faqs = waqtFaqs({ waqt, city: cityName, country: countryName, timings: prayerData?.timings, timeFormat: userSettings.timeFormat });
  const otherPrayers = PRAYERS.filter((p) => p !== waqt);

  // Live status for this waqt in the city's timezone
  const [waqtStatus, setWaqtStatus] = useState<{ state: 'active' | 'upcoming' | 'passed' | null; remaining: string; progress: number }>({
    state: null,
    remaining: '',
    progress: 0,
  });

  useEffect(() => {
    const startRaw = prayerData?.timings?.[info?.name ?? ''];
    const endRaw = info?.isPrayer ? prayerData?.timings?.[info.endsAt] : undefined;
    if (!startRaw || !endRaw) return;

    const toSec = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      return h * 3600 + m * 60;
    };

    const tick = () => {
      const { hour, minute, second } = getTimePartsInZone(prayerData?.timezone);
      const nowSec = hour * 3600 + minute * 60 + second;
      const startSec = toSec(startRaw);
      let endSec = toSec(endRaw);
      let adjNow = nowSec;

      if (endSec <= startSec) {
        // Overnight window (Isha -> Fajr)
        endSec += 24 * 3600;
        if (adjNow < startSec) adjNow += 24 * 3600;
      }

      if (adjNow >= startSec && adjNow < endSec) {
        const diff = endSec - adjNow;
        const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
        const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const ss = String(diff % 60).padStart(2, '0');
        setWaqtStatus({
          state: 'active',
          remaining: `${hh}:${mm}:${ss}`,
          progress: Math.min(Math.max((adjNow - startSec) / (endSec - startSec), 0), 1),
        });
      } else if (nowSec < startSec) {
        const diff = startSec - nowSec;
        const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
        const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const ss = String(diff % 60).padStart(2, '0');
        setWaqtStatus({ state: 'upcoming', remaining: `${hh}:${mm}:${ss}`, progress: 0 });
      } else {
        setWaqtStatus({ state: 'passed', remaining: '', progress: 1 });
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [prayerData?.timings, prayerData?.timezone, info?.name, info?.endsAt, info?.isPrayer]);

  const iconByWaqt: Record<string, string> = {
    fajr: 'fa-regular fa-moon',
    sunrise: 'fa-regular fa-sun',
    dhuhr: 'fa-solid fa-sun',
    asr: 'fa-solid fa-cloud-sun',
    sunset: 'fa-solid fa-cloud-moon',
    maghrib: 'fa-solid fa-cloud-sun-rain',
    isha: 'fa-solid fa-star-and-crescent',
  };

  const arabicByWaqt: Record<string, string> = {
    fajr: 'الفجر',
    sunrise: 'الشروق',
    dhuhr: 'الظهر',
    asr: 'العصر',
    sunset: 'الغروب',
    maghrib: 'المغرب',
    isha: 'العشاء',
  };

  const headerToneByWaqt: Record<string, string> = {
    fajr: 'from-teal-50/80 via-white to-white dark:from-[#0D1E23] dark:via-[#0D1517] dark:to-[#0B0F0E]',
    sunrise: 'from-amber-50/80 via-white to-white dark:from-[#1B1611] dark:via-[#111514] dark:to-[#0B0F0E]',
    dhuhr: 'from-emerald-50/80 via-white to-white dark:from-[#0E1E19] dark:via-[#0D1512] dark:to-[#0B0F0E]',
    asr: 'from-amber-50/70 via-white to-white dark:from-[#191610] dark:via-[#111513] dark:to-[#0B0F0E]',
    sunset: 'from-orange-50/70 via-white to-white dark:from-[#1E1315] dark:via-[#121316] dark:to-[#0B0F0E]',
    maghrib: 'from-orange-50/80 via-white to-white dark:from-[#201316] dark:via-[#131317] dark:to-[#0B0F0E]',
    isha: 'from-primary-50/80 via-white to-white dark:from-[#0A1815] dark:via-[#0B1211] dark:to-[#0B0F0E]',
  };

  const splitFormattedTime = (val: string) => {
    const parts = val.split(' ');
    return parts.length === 2 ? { main: parts[0], meridiem: parts[1] } : { main: val, meridiem: '' };
  };
  const startParts = splitFormattedTime(start);
  const endParts = splitFormattedTime(end);

  const windowDuration = (() => {
    const s = prayerData?.timings?.[info?.name ?? ''];
    const e = info?.isPrayer ? prayerData?.timings?.[info.endsAt] : undefined;
    if (!s || !e) return '';
    const [sh, sm] = s.split(':').map(Number);
    const [eh, em] = e.split(':').map(Number);
    let mins = (eh * 60 + em) - (sh * 60 + sm);
    if (mins <= 0) mins += 24 * 60;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  })();

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-20 transition-colors duration-300">
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSettingsSave}
        currentSettings={userSettings}
      />

      {/* 1. TOP HEADER SECTION */}
      <section className={`relative overflow-hidden bg-gradient-to-b ${headerToneByWaqt[waqt] || headerToneByWaqt.dhuhr} pt-10 sm:pt-14 pb-20 sm:pb-24 text-center border-b border-gray-100 dark:border-white/[0.06]`}>
        {/* Subtle Islamic geometric pattern */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full text-primary-700 dark:text-emerald-300 opacity-[0.035] dark:opacity-[0.045] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="waqt-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M32 4 L60 32 L32 60 L4 32 Z" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="32" cy="32" r="6" fill="none" stroke="currentColor" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#waqt-grid)" />
        </svg>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-medium mb-6">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50" aria-hidden="true"></i>
            <Link href="/countries" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Countries</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50" aria-hidden="true"></i>
            <Link href={cityPrayerTimesPath(countryName, cityName)} className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">{cityName}</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50" aria-hidden="true"></i>
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">{waqtName}</span>
          </nav>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-3 px-4 py-2 mb-5 rounded-2xl bg-white/90 dark:bg-[#17201D] border border-primary-100 dark:border-white/[0.08] shadow-sm"
          >
            <span className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-emerald-950/70 text-primary-600 dark:text-emerald-400 flex items-center justify-center">
              <i className={`${iconByWaqt[waqt] || 'fa-regular fa-clock'} text-lg animate-[sky-float_6s_ease-in-out_infinite]`}></i>
            </span>
            {arabicByWaqt[waqt] && (
              <span dir="rtl" lang="ar" className="font-arabic text-2xl text-charcoal dark:text-[#F0F4F2] leading-none pt-1">
                {arabicByWaqt[waqt]}
              </span>
            )}
            {info?.fard && (
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-accent/15 text-accent-dark dark:text-accent">
                {info.fard} Fard
              </span>
            )}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] mb-4 tracking-tight"
          >
            {waqtName} Time in {cityName} Today
          </motion.h1>

          <p className="text-softgray dark:text-[#9CAE9E] text-sm sm:text-base md:text-lg mb-7 max-w-2xl mx-auto leading-relaxed">
            Accurate {waqtName} {info?.isPrayer ? 'namaz start and end time' : 'time'} for {cityName}, {countryName} based on the{' '}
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
            <span className="text-gray-300 dark:text-white/15">|</span>
            <DateSwitcher country={countryName} value={selectedIso} onChange={setSelectedIso} timezone={timezone} />
            <span className="text-gray-300 dark:text-white/15">|</span>
            <span className="flex items-center gap-2 text-primary-700 dark:text-emerald-300">
              <i className="fa-regular fa-moon"></i> <HijriDateLink country={countryName} iso={selectedIso} fallback={shownData?.hijriDate} />
            </span>
          </div>
        </div>
      </section>

      {/* 2. MAIN TIME CARD */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white/95 dark:bg-[#121816]/95 backdrop-blur-xl rounded-3xl shadow-[0_14px_40px_rgba(0,0,0,0.07),inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden mb-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 py-4 sm:py-5 border-b border-black/[0.05] dark:border-white/[0.07]">
            <h2 className="flex items-center gap-3 text-primary-700 dark:text-[#F0F4F2] font-bold text-sm sm:text-base">
              <span className="w-1.5 h-5 bg-accent rounded-full" aria-hidden="true"></span>
              {selectedIso ? `${waqtName} Time in ${cityName} · ${when}` : <>Today&apos;s {waqtName} Time in {cityName}</>}
            </h2>
            <div className="flex items-center gap-2">
              {!selectedIso && waqtStatus.state === 'active' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/70 dark:border-emerald-500/20 px-2.5 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  Active · {waqtStatus.remaining} left
                </span>
              )}
              {!selectedIso && waqtStatus.state === 'upcoming' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-500/20 px-2.5 py-1 rounded-full">
                  Starts in {waqtStatus.remaining}
                </span>
              )}
              <span suppressHydrationWarning className="text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-semibold bg-gray-50 dark:bg-[#17201D] px-3 py-1 rounded-lg border border-gray-100 dark:border-white/[0.08]">
                {weekday(selectedIso ?? todayIsoIn(timezone))}
              </span>
            </div>
          </div>

          <PrayerFetchStatus error={error} retryIn={retryIn} onRetry={retry} />

          {!error && retryIn === 0 && (
            <>
              <div className={`grid ${info?.isPrayer ? 'grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x' : 'grid-cols-1'} divide-black/[0.06] dark:divide-white/[0.07] p-6 sm:p-10 md:p-12`}>
                <div className="text-center pb-6 sm:pb-0 sm:px-6">
                  <span className="text-xs font-bold block mb-3 uppercase tracking-[0.18em] text-primary-600/80 dark:text-emerald-400">
                    {info?.isPrayer ? 'Start Time' : 'Time'}
                  </span>
                  <div className="flex items-baseline justify-center tabular-nums">
                    <span className="text-4xl sm:text-5xl md:text-6xl font-bold text-primary-700 dark:text-[#F0F4F2] tracking-tight">
                      {loading ? '...' : startParts.main}
                    </span>
                    {!loading && startParts.meridiem && (
                      <span className="text-lg sm:text-2xl font-semibold text-softgray dark:text-[#9CAE9E] ml-1.5">
                        {startParts.meridiem}
                      </span>
                    )}
                  </div>
                  <span className="text-softgray dark:text-[#9CAE9E] text-xs sm:text-sm block mt-3 font-medium">
                    {info?.isPrayer ? `${waqtName} begins` : `${waqtName} in ${cityName}`}
                  </span>
                </div>
                {info?.isPrayer && (
                  <div className="text-center pt-6 sm:pt-0 sm:px-6">
                    <span className="text-xs font-bold block mb-3 uppercase tracking-[0.18em] text-accent">
                      End Time
                    </span>
                    <div className="flex items-baseline justify-center tabular-nums">
                      <span className="text-4xl sm:text-5xl md:text-6xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight">
                        {loading ? '...' : endParts.main}
                      </span>
                      {!loading && endParts.meridiem && (
                        <span className="text-lg sm:text-2xl font-semibold text-softgray dark:text-[#9CAE9E] ml-1.5">
                          {endParts.meridiem}
                        </span>
                      )}
                    </div>
                    <span className="text-softgray dark:text-[#9CAE9E] text-xs sm:text-sm block mt-3 font-medium">
                      Before {info.endsAt === 'Fajr' ? 'next Fajr' : info.endsAt}
                      {windowDuration && <span className="ml-2 text-primary-600 dark:text-emerald-400 font-semibold">· {windowDuration} window</span>}
                    </span>
                  </div>
                )}
              </div>

              {waqtStatus.state === 'active' && (
                <div className="px-6 sm:px-10 pb-6">
                  <div className="h-1.5 w-full bg-gray-100 dark:bg-[#17201D] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary-500 to-accent rounded-full transition-all duration-1000"
                      style={{ width: `${Math.round(waqtStatus.progress * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </motion.div>

        {/* Action Pills */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <Link
            href={cityPrayerTimesPath(countryName, cityName)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.08] text-sm font-semibold text-primary-700 dark:text-emerald-300 hover:border-primary-300 dark:hover:border-emerald-400/40 shadow-sm transition-all"
          >
            <i className="fa-regular fa-clock"></i> All Prayer Times in {cityName}
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-700 dark:bg-primary-600 text-sm font-semibold text-white hover:bg-primary-600 dark:hover:bg-primary-500 shadow-sm transition-all"
          >
            <i className="fa-solid fa-arrow-left text-xs"></i> Back to Dashboard
          </Link>
        </div>
      </section>

      {/* 3. OTHER PRAYERS (internal links) */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-16">
        <h2 className="text-xl sm:text-2xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight text-center mb-6 sm:mb-8">
          Other Prayer Times in {cityName} {selectedIso ? `on ${when}` : 'Today'}
        </h2>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {otherPrayers.map((w, idx) => (
            <motion.li
              key={w}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + idx * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                href={waqtTimePath(w, countryName, cityName)}
                className="block h-full bg-white dark:bg-[#121816] border border-gray-100 dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 text-center hover:border-primary-300 dark:hover:border-emerald-400/35 dark:hover:bg-[#17201D] hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 group"
              >
                <div className="w-9 h-9 mx-auto mb-2.5 rounded-xl bg-primary-50 dark:bg-emerald-950/60 text-primary-600 dark:text-emerald-400 flex items-center justify-center">
                  <i className={`${iconByWaqt[w] || 'fa-regular fa-clock'} text-sm`}></i>
                </div>
                <span className="block text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] mb-1">
                  {WAQT_INFO[w].name} in {cityName}
                </span>
                <span className="block font-bold text-base sm:text-lg tabular-nums text-primary-700 dark:text-[#F0F4F2] group-hover:text-primary-600 dark:group-hover:text-emerald-300 transition-colors">
                  {loading ? '...' : formatTime(shownData?.timings?.[WAQT_INFO[w].name] ?? '--:--', userSettings.timeFormat)}
                </span>
              </Link>
            </motion.li>
          ))}
        </ul>
      </section>

      {/* 4. FAQ */}
      <FaqList heading={`${waqtName} Time in ${cityName}: FAQs`} faqs={faqs} />
    </div>
  );
}
