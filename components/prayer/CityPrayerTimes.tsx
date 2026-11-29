"use client";
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link, { useLocale } from '@/components/LocaleLink';
import HijriDateLink from '@/components/HijriDateLink';
import { localizePath } from '@/utils/i18n';
import { useRouter } from 'next/navigation';
import SettingsModal from '@/components/SettingsModal';
import PrayerFetchStatus from '@/components/prayer/PrayerFetchStatus';
import { usePrayerTimes } from '@/utils/prayerApi';
import FaqList from '@/components/prayer/FaqList';
import { formatTime } from '@/utils/time';
import { cityPrayerTimesPath, fromSlug, toSlug, waqtTimePath } from '@/utils/routes';
import { cityFaqs, PRAYERS, WAQT_INFO } from '@/utils/prayerContent';
import { getJuristicLabel, getMethodLabel, getTimePartsInZone } from '@/utils/prayerMethods';

interface CityPrayerTimesProps {
  country: string; // slug, e.g. "bangladesh"
  city: string;    // slug, e.g. "dhaka"
  /** Server-fetched times (country default method), so they are in the initial HTML. */
  initialData?: any;
}

const SCHEDULE = [
  { name: 'Fajr', arabic: 'الفجر', icon: 'fa-regular fa-moon', prayer: true },
  { name: 'Sunrise', arabic: 'الشروق', icon: 'fa-regular fa-sun', prayer: false },
  { name: 'Dhuhr', arabic: 'الظهر', icon: 'fa-solid fa-sun', prayer: true },
  { name: 'Asr', arabic: 'العصر', icon: 'fa-solid fa-cloud-sun', prayer: true },
  { name: 'Sunset', arabic: 'الغروب', icon: 'fa-solid fa-cloud-moon', prayer: false },
  { name: 'Maghrib', arabic: 'المغرب', icon: 'fa-solid fa-cloud-sun-rain', prayer: true },
  { name: 'Isha', arabic: 'العشاء', icon: 'fa-solid fa-star-and-crescent', prayer: true },
];

export default function CityPrayerTimes({ country, city, initialData }: CityPrayerTimesProps) {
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

  const { data: prayerData, loading, error, retryIn, retry } = usePrayerTimes(
    settingsLoaded
      ? {
          city: cityName,
          country: countryName,
          school: userSettings.juristicMethod || undefined,
          method: userSettings.calculationMethod || undefined,
          tune: userSettings.tune || undefined,
        }
      : null,
    initialData ? { query: { city: cityName, country: countryName }, data: initialData } : null
  );

  const methodName = getMethodLabel(countryName, userSettings.calculationMethod);
  const juristicName = getJuristicLabel(countryName, userSettings.juristicMethod);
  const t = (name: string) => (loading ? '...' : formatTime(prayerData?.timings?.[name] || '--:--', userSettings.timeFormat));
  const faqs = cityFaqs({ city: cityName, country: countryName, timings: prayerData?.timings, methodName, juristicName, timeFormat: userSettings.timeFormat });

  const [liveState, setLiveState] = useState<{ current: string; next: string; remaining: string }>({
    current: '',
    next: '',
    remaining: '',
  });

  useEffect(() => {
    const timings = prayerData?.timings;
    if (!timings) return;

    const order = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    const tick = () => {
      const { hour, minute, second } = getTimePartsInZone(prayerData?.timezone);
      const nowSec = hour * 3600 + minute * 60 + second;
      const list = order
        .map((name) => {
          const str = timings[name];
          if (!str) return null;
          const [h, m] = str.split(':').map(Number);
          return { name, sec: h * 3600 + m * 60 };
        })
        .filter(Boolean) as { name: string; sec: number }[];

      if (!list.length) return;
      let curIdx = -1;
      let nextIdx = 0;
      for (let i = 0; i < list.length; i++) {
        if (nowSec >= list[i].sec) curIdx = i;
        else {
          nextIdx = i;
          break;
        }
      }
      let diff = list[nextIdx].sec - nowSec;
      let nextName = list[nextIdx].name;
      let curName = curIdx >= 0 ? list[curIdx].name : 'Isha';
      if (nowSec >= list[list.length - 1].sec) {
        curName = list[list.length - 1].name;
        nextName = list[0].name;
        diff = 24 * 3600 - nowSec + list[0].sec;
      }
      const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
      const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const ss = String(diff % 60).padStart(2, '0');
      setLiveState({ current: curName, next: nextName, remaining: `${hh}:${mm}:${ss}` });
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [prayerData?.timings, prayerData?.timezone]);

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
            <span className="text-gray-300 dark:text-white/15">|</span>
            <span className="flex items-center gap-2">
              <i className="fa-regular fa-calendar"></i> {prayerData?.readableDate || '...'}
            </span>
            <span className="text-gray-300 dark:text-white/15">|</span>
            <span className="flex items-center gap-2 text-primary-700 dark:text-emerald-300">
              <i className="fa-regular fa-moon"></i> <HijriDateLink country={countryName} fallback={prayerData?.hijriDate} />
            </span>
          </div>
        </div>
      </section>

      {/* 2. SCHEDULE */}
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
              Today&apos;s Prayer Schedule in {cityName}
            </h2>
            <div className="flex items-center gap-2">
              {liveState.next && liveState.remaining && (
                <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/70 dark:border-emerald-500/30 px-3 py-1 rounded-full tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
                  <span>{liveState.next} in {liveState.remaining}</span>
                </span>
              )}
              <span suppressHydrationWarning className="text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-semibold bg-gray-50 dark:bg-[#17201D] px-3 py-1 rounded-lg border border-gray-100 dark:border-white/[0.07]">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', ...(prayerData?.timezone ? { timeZone: prayerData.timezone } : {}) })}
              </span>
            </div>
          </div>

          {error || retryIn > 0 ? (
            <PrayerFetchStatus error={error} retryIn={retryIn} onRetry={retry} />
          ) : (
            <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {SCHEDULE.map(({ name, arabic, icon, prayer }) => {
                const isNow = liveState.current === name && prayer;
                return (
                  <li key={name}>
                    <Link
                      href={waqtTimePath(name, countryName, cityName)}
                      title={`${name} time in ${cityName} today`}
                      className={`flex items-center justify-between gap-3 px-4 sm:px-8 py-4 sm:py-5 transition-colors group ${
                        isNow
                          ? 'bg-primary-50/70 dark:bg-emerald-950/40'
                          : 'hover:bg-primary-50/40 dark:hover:bg-[#17201D]/80'
                      }`}
                    >
                      <span className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                        <span className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isNow
                            ? 'bg-primary-700 text-white dark:bg-emerald-500 dark:text-[#0B0F0E]'
                            : prayer
                              ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-600 dark:text-emerald-400'
                              : 'bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#61736A]'
                        }`}>
                          <i className={icon}></i>
                        </span>
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                          <span className={`font-bold text-base sm:text-lg ${
                            isNow
                              ? 'text-primary-800 dark:text-emerald-300'
                              : prayer
                                ? 'text-charcoal dark:text-[#F0F4F2]'
                                : 'text-softgray dark:text-[#9CAE9E]'
                          } group-hover:text-primary-700 dark:group-hover:text-emerald-300 transition-colors`}>
                            {name}
                          </span>
                          <span dir="rtl" lang="ar" className="hidden sm:inline font-arabic text-base sm:text-lg text-softgray/80 dark:text-[#9CAE9E]/70">
                            {arabic}
                          </span>
                          {isNow && (
                            <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-accent text-primary-900 shrink-0">
                              NOW
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="flex items-center gap-2.5 sm:gap-4 shrink-0">
                        <span className={`font-bold text-base sm:text-xl tracking-tight tabular-nums whitespace-nowrap ${
                          isNow
                            ? 'text-primary-800 dark:text-emerald-300'
                            : prayer
                              ? 'text-primary-700 dark:text-[#F0F4F2]'
                              : 'text-softgray dark:text-[#9CAE9E]'
                        }`}>
                          {t(name)}
                        </span>
                        <i className="fa-solid fa-chevron-right text-xs text-gray-300 dark:text-white/20 group-hover:text-primary-500 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all"></i>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.div>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <Link
            href="/countries"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.08] text-sm font-semibold text-primary-700 dark:text-emerald-300 hover:border-primary-300 dark:hover:border-emerald-400/40 shadow-sm transition-all"
          >
            <i className="fa-solid fa-earth-asia"></i> Prayer Times in Other Countries
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-700 dark:bg-primary-600 text-sm font-semibold text-white hover:bg-primary-600 dark:hover:bg-primary-500 shadow-sm transition-all"
          >
            <i className="fa-solid fa-arrow-left text-xs"></i> Back to Dashboard
          </Link>
        </div>
      </section>

      {/* 3. EACH PRAYER (internal links with keyword anchors) */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-16">
        <h2 className="text-xl sm:text-2xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight text-center mb-6 sm:mb-8">
          Namaz Times in {cityName} by Prayer
        </h2>
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {PRAYERS.map((w, idx) => (
            <li key={w} className={idx === PRAYERS.length - 1 ? 'col-span-2 sm:col-span-1' : ''}>
              <Link
                href={waqtTimePath(w, countryName, cityName)}
                className="block h-full bg-white dark:bg-[#121816] border border-gray-100 dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 text-center hover:border-primary-300 dark:hover:border-emerald-400/35 dark:hover:bg-[#17201D] hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 group"
              >
                <span className="block text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] mb-1">{WAQT_INFO[w].name} time {cityName}</span>
                <span className="block font-bold text-base sm:text-lg tabular-nums text-primary-700 dark:text-[#F0F4F2] group-hover:text-primary-600 dark:group-hover:text-emerald-300 transition-colors">{t(WAQT_INFO[w].name)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. FAQ */}
      <FaqList heading={`Prayer Times in ${cityName}: FAQs`} faqs={faqs} />

      {/* 5. ABOUT */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <h2 className="text-2xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight mb-4">
          About Salah Times in {cityName}, {countryName}
        </h2>
        <div className="space-y-4 text-base text-charcoal dark:text-[#9CAE9E] leading-relaxed">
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
