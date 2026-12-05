"use client";
import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from '@/components/LocaleLink';
import HijriDateLink from '@/components/HijriDateLink';
import DateSwitcher from '@/components/DateSwitcher';
import { findCountryBySlug } from '@/utils/countries';
import { shortDate } from '@/utils/dates';
import { formatTime } from '@/utils/time';
import { cityPrayerTimesPath, toSlug, waqtTimePath } from '@/utils/routes';
import { getDefaultMethodForCountry, getTimePartsInZone } from '@/utils/prayerMethods';

interface PrayerHeroProps {
  prayerData: any;
  userSettings: any;
  timer: any;
  currentDate: any;
  onOpenSettings: () => void;
  calculationMethods: Record<string, string>;
  /** Day picked in the date control (null = today), and its times once loaded. */
  selectedIso: string | null;
  onDateChange: (iso: string | null) => void;
  dayData?: any;
  dayError?: string | null;
}

/** Only the five prayers have their own pages; sunrise and sunset are shown without links. */
const NON_PRAYER = ['Sunrise', 'Sunset'];

/** Apple Weather-inspired subtle animated SVG icon for the active prayer. */
function SkyGlyph({ prayerKey }: { prayerKey: string }) {
  if (prayerKey === 'Fajr' || prayerKey === 'Isha') {
    return (
      <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-8 sm:h-8 overflow-visible" fill="none">
        <path
          d="M28.5 11.5A12.5 12.5 0 1 0 38 31.2A10.2 10.2 0 1 1 28.5 11.5Z"
          className="fill-primary-600 dark:fill-amber-200 animate-[sky-float_6s_ease-in-out_infinite]"
        />
        <circle cx="35" cy="14" r="1.6" className="fill-amber-400 animate-[star-twinkle_3s_ease-in-out_infinite]" />
        <circle cx="39" cy="21" r="1.1" className="fill-primary-400 dark:fill-teal-200 animate-[star-twinkle_4s_ease-in-out_infinite_1s]" />
      </svg>
    );
  }
  if (prayerKey === 'Maghrib') {
    return (
      <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-8 sm:h-8 overflow-visible" fill="none">
        <path d="M12 30a12 12 0 0 1 24 0" className="fill-orange-400/90 animate-[sky-float_6s_ease-in-out_infinite]" />
        <line x1="8" y1="30" x2="40" y2="30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-primary-600 dark:text-primary-300" />
        <line x1="14" y1="35" x2="34" y2="35" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="text-primary-400/70" />
      </svg>
    );
  }
  if (prayerKey === 'Asr') {
    return (
      <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-8 sm:h-8 overflow-visible" fill="none">
        <g className="origin-[22px_22px] animate-[sun-spin_28s_linear_infinite]" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line key={deg} x1="22" y1="8" x2="22" y2="11" transform={`rotate(${deg} 22 22)`} />
          ))}
        </g>
        <circle cx="22" cy="22" r="7" className="fill-amber-400" />
        <path
          d="M36 33H20a5 5 0 0 1-.4-9.98A7 7 0 0 1 33 24a4.5 4.5 0 0 1 3 9Z"
          className="fill-white dark:fill-emerald-100/90 stroke-primary-200 dark:stroke-transparent animate-[sky-float_5s_ease-in-out_infinite]"
          strokeWidth="1"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-8 sm:h-8 overflow-visible" fill="none">
      <g className="origin-center animate-[sun-spin_26s_linear_infinite]" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line key={deg} x1="24" y1="7" x2="24" y2="11" transform={`rotate(${deg} 24 24)`} />
        ))}
      </g>
      <circle cx="24" cy="24" r="8" className="fill-amber-400" />
    </svg>
  );
}

export default function PrayerHero({ 
  prayerData, 
  userSettings, 
  timer, 
  currentDate, 
  onOpenSettings,
  calculationMethods,
  selectedIso,
  onDateChange,
  dayData,
  dayError,
}: PrayerHeroProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const calculateProgressRatio = () => {
    if (!prayerData?.timings || !mounted) return 0;

    const { hour, minute, second } = getTimePartsInZone(prayerData.timezone);
    const nowSeconds = hour * 3600 + minute * 60 + second;
    const [fH, fM] = prayerData.timings.Fajr.split(':');
    const [iH, iM] = prayerData.timings.Isha.split(':');
    const start = parseInt(fH, 10) * 3600 + parseInt(fM, 10) * 60;
    const end = parseInt(iH, 10) * 3600 + parseInt(iM, 10) * 60;
    if (end <= start) return 0;
    return Math.min(Math.max(0, (nowSeconds - start) / (end - start)), 1);
  };

  const progressRatio = calculateProgressRatio();
  // Quadratic Bezier point on arc M 20 62 Q 180 6 340 62
  const arcX = (1 - progressRatio) * (1 - progressRatio) * 20 + 2 * (1 - progressRatio) * progressRatio * 180 + progressRatio * progressRatio * 340;
  const arcY = (1 - progressRatio) * (1 - progressRatio) * 62 + 2 * (1 - progressRatio) * progressRatio * 6 + progressRatio * progressRatio * 62;

  const activePrayerKey = (timer.isGap ? timer.next : timer.current) || 'Dhuhr';

  const atmosphereMap: Record<string, { glow: string; sectionBg: string; sunGlow: string; icon: string; isDark: boolean }> = {
    Fajr: {
      glow: 'bg-teal-100/70 dark:bg-teal-900/40',
      sectionBg: 'from-[#0F2A36] via-[#1B4252] to-[#2B5B64]',
      sunGlow: 'bg-teal-300/20',
      icon: 'fa-regular fa-moon',
      isDark: true,
    },
    Sunrise: {
      glow: 'bg-amber-100/70 dark:bg-amber-500/10',
      sectionBg: 'from-[#FFF0D8] via-[#FFE5C2] to-[#F5FBF8] dark:from-[#1B1611] dark:via-[#111715] dark:to-[#0B0F0E]',
      sunGlow: 'bg-amber-300/45 dark:bg-amber-500/15',
      icon: 'fa-regular fa-sun',
      isDark: false,
    },
    Dhuhr: {
      glow: 'bg-emerald-100/70 dark:bg-emerald-500/10',
      sectionBg: 'from-[#D9F3EC] via-[#ECF9F4] to-[#FFFDF6] dark:from-[#0E1E19] dark:via-[#0D1512] dark:to-[#0B0F0E]',
      sunGlow: 'bg-yellow-200/55 dark:bg-emerald-400/10',
      icon: 'fa-solid fa-sun',
      isDark: false,
    },
    Asr: {
      glow: 'bg-amber-100/60 dark:bg-amber-500/10',
      sectionBg: 'from-[#FDF1D6] via-[#FAF6E4] to-[#F3F8F5] dark:from-[#1A1710] dark:via-[#111614] dark:to-[#0B0F0E]',
      sunGlow: 'bg-amber-300/45 dark:bg-amber-500/15',
      icon: 'fa-solid fa-cloud-sun',
      isDark: false,
    },
    Maghrib: {
      glow: 'bg-orange-100/70 dark:bg-orange-500/10',
      sectionBg: 'from-[#FCD6BF] via-[#F9E2CE] to-[#EDF3F0] dark:from-[#211316] dark:via-[#141418] dark:to-[#0B0F0E]',
      sunGlow: 'bg-orange-400/40 dark:bg-orange-500/15',
      icon: 'fa-solid fa-cloud-sun-rain',
      isDark: false,
    },
    Isha: {
      glow: 'bg-primary-100/70 dark:bg-emerald-500/10',
      sectionBg: 'from-[#071512] via-[#0B1B17] to-[#0B0F0E]',
      sunGlow: 'bg-emerald-300/15',
      icon: 'fa-solid fa-star-and-crescent',
      isDark: true,
    },
  };
  const activeAtmosphere = atmosphereMap[activePrayerKey] || atmosphereMap.Dhuhr;
  const isNightSky = activeAtmosphere.isDark;

  // Sun horizontal position (15% -> 85%) during daytime based on progress
  const sunLeftPercent = Math.round(15 + progressRatio * 70);
  const sunTopPx = Math.round(64 - Math.sin(progressRatio * Math.PI) * 44);

  const scheduleNames = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Sunset', 'Maghrib', 'Isha'];
  const currentScheduleIdx = scheduleNames.indexOf(timer.current);

  const formatLocalClock = (timezone?: string) => {
    const opts: Intl.DateTimeFormatOptions = {
      hour: '2-digit',
      minute: '2-digit',
      hour12: userSettings.timeFormat !== '24',
      ...(timezone ? { timeZone: timezone } : {}),
    };
    try {
      return new Intl.DateTimeFormat([], opts).format(new Date());
    } catch {
      return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  };

  const countryName = prayerData?.country || userSettings.country || 'Bangladesh';
  const cityName = prayerData?.city || userSettings.city || 'Dhaka';
  const timezone = findCountryBySlug(toSlug(countryName))?.timezone || prayerData?.timezone;
  // Today shows live highlights and the solar arc; another day just lists that day's times.
  const live = !selectedIso;
  const schedule = live ? prayerData : dayData;
  const backendMethod = typeof prayerData?.method === 'string'
    ? prayerData.method
    : prayerData?.method?.name;
  const effectiveMethodId = userSettings.calculationMethod || getDefaultMethodForCountry(countryName).method;
  const methodLabel = (!userSettings.calculationMethod && backendMethod)
    ? backendMethod
    : (calculationMethods[effectiveMethodId] || 'Muslim World League');
  const methodDisplay = /method/i.test(methodLabel) ? methodLabel : `${methodLabel} Method`;

  return (
    <section id="prayer" className="relative overflow-hidden py-6 sm:py-10 lg:py-16">
      {/* Section Background: Sun-brightness sky + animated sun/moon + clouds/stars + Islamic lattice */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className={`absolute inset-0 bg-gradient-to-b ${activeAtmosphere.sectionBg} transition-colors duration-1000`} />

        {/* Daytime: Animated Sun Orb + Rotating Rays + Drifting Clouds */}
        {!isNightSky && (
          <>
            <div
              className="absolute transition-all duration-1000"
              style={{ left: `${sunLeftPercent}%`, top: `${sunTopPx}px`, transform: 'translate(-50%, -50%)' }}
            >
              <div className={`w-36 h-36 sm:w-52 sm:h-52 rounded-full ${activeAtmosphere.sunGlow} blur-2xl animate-[sky-float_7s_ease-in-out_infinite]`} />
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 m-auto w-16 h-16 sm:w-24 sm:h-24 text-amber-400/45 dark:text-amber-300/25 animate-[sun-spin_45s_linear_infinite]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="50" cy="50" r="18" className="fill-amber-300/35 dark:fill-amber-300/15" stroke="none" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <line key={deg} x1="50" y1="10" x2="50" y2="20" transform={`rotate(${deg} 50 50)`} />
                ))}
              </svg>
            </div>

            {/* Drifting translucent clouds */}
            <svg
              viewBox="0 0 220 70"
              className="absolute top-6 left-[6%] w-36 sm:w-52 text-white/60 dark:text-white/5 animate-[cloud-drift_22s_ease-in-out_infinite]"
              fill="currentColor"
            >
              <path d="M35 55 H175 C190 55 200 45 200 34 C200 23 190 15 178 15 C175 6 164 0 152 0 C138 0 126 9 122 20 C116 14 106 11 95 13 C82 15 72 25 70 36 C65 34 58 34 52 36 C41 38 35 45 35 55 Z" />
            </svg>
            <svg
              viewBox="0 0 220 70"
              className="absolute top-16 right-[8%] w-32 sm:w-44 text-white/50 dark:text-white/5 animate-[cloud-drift_28s_ease-in-out_infinite_reverse]"
              fill="currentColor"
            >
              <path d="M35 55 H175 C190 55 200 45 200 34 C200 23 190 15 178 15 C175 6 164 0 152 0 C138 0 126 9 122 20 C116 14 106 11 95 13 C82 15 72 25 70 36 C65 34 58 34 52 36 C41 38 35 45 35 55 Z" />
            </svg>
          </>
        )}

        {/* Night / Dawn (Fajr & Isha): Floating Crescent Moon + Twinkling Stars */}
        {isNightSky && (
          <>
            <div className="absolute top-6 right-[8%] sm:right-[12%] animate-[sky-float_7s_ease-in-out_infinite]">
              <div className={`w-28 h-28 sm:w-40 sm:h-40 rounded-full ${activeAtmosphere.sunGlow} blur-2xl`} />
              <svg viewBox="0 0 64 64" className="absolute inset-0 m-auto w-12 h-12 sm:w-16 sm:h-16 text-amber-200/80" fill="currentColor">
                <path d="M38 10A22 22 0 1 0 54 42A18 18 0 1 1 38 10Z" />
              </svg>
            </div>
            <div className="absolute inset-x-0 top-0 h-56">
              <span className="absolute top-8 left-[10%] w-1.5 h-1.5 rounded-full bg-white/80 animate-[star-twinkle_3s_ease-in-out_infinite]" />
              <span className="absolute top-16 left-[24%] w-1 h-1 rounded-full bg-amber-200/90 animate-[star-twinkle_4s_ease-in-out_infinite_0.8s]" />
              <span className="absolute top-10 left-[42%] w-1.5 h-1.5 rounded-full bg-teal-200/80 animate-[star-twinkle_3.5s_ease-in-out_infinite_1.4s]" />
              <span className="absolute top-20 left-[58%] w-1 h-1 rounded-full bg-white/75 animate-[star-twinkle_4.2s_ease-in-out_infinite_0.4s]" />
              <span className="absolute top-12 right-[28%] w-1.5 h-1.5 rounded-full bg-amber-100/80 animate-[star-twinkle_3.2s_ease-in-out_infinite_1.9s]" />
              <span className="absolute top-24 right-[18%] w-1 h-1 rounded-full bg-white/70 animate-[star-twinkle_3.8s_ease-in-out_infinite_1.1s]" />
            </div>
          </>
        )}

        {/* Islamic geometric tile pattern faded at edges */}
        <svg
          className={`absolute inset-0 h-full w-full ${isNightSky ? 'text-primary-200 opacity-[0.06]' : 'text-primary-700 dark:text-primary-300 opacity-[0.04] dark:opacity-[0.06]'} [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]`}
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="islamic-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M32 4 L60 32 L32 60 L4 32 Z" fill="none" stroke="currentColor" strokeWidth="1" />
              <rect x="14" y="14" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="0.8" />
              <circle cx="32" cy="32" r="6" fill="none" stroke="currentColor" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#islamic-grid)" />
        </svg>

        {/* Subtle Mosque Horizon Silhouette at bottom */}
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className={`absolute bottom-0 inset-x-0 w-full h-16 sm:h-24 ${isNightSky ? 'text-black/30' : 'text-primary-800 dark:text-primary-200 opacity-[0.05] dark:opacity-[0.08]'}`}
          fill="currentColor"
        >
          <path d="M0,120 L0,100 L120,100 L120,76 C120,66 128,58 134,54 L134,36 L138,24 L142,36 L142,54 C148,58 156,66 156,76 L156,100 L260,100 L260,88 C260,72 280,58 300,52 C320,58 340,72 340,88 L340,100 L640,100 L640,82 C640,62 675,40 720,30 C765,40 800,62 800,82 L800,100 L820,100 L820,42 L826,22 L832,42 L832,100 L1100,100 L1100,84 C1100,70 1120,58 1140,52 C1160,58 1180,70 1180,84 L1180,100 L1290,100 L1290,60 L1295,42 L1300,60 L1300,100 L1440,100 L1440,120 Z" />
        </svg>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Page H1 (primary keyword) */}
        <h1 className={`text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-center sm:text-left mb-4 sm:mb-6 ${isNightSky ? 'text-white' : 'text-charcoal dark:text-white'}`}>
          Prayer Times in {cityName} Today
        </h1>

        {/* Breadcrumbs + Dates Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between items-center text-center sm:text-left gap-3 sm:gap-4 mb-6 sm:mb-10">
          <div className={`flex items-center justify-center sm:justify-start gap-2 text-sm font-medium ${isNightSky ? 'text-emerald-100' : 'text-primary-500 dark:text-primary-400'}`}>
            <i className="fa-solid fa-location-dot"></i>
            <span className="hover:opacity-80 cursor-pointer transition-opacity">{countryName}</span>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-60"></i>
            <Link href={cityPrayerTimesPath(countryName, cityName)} className={`font-bold transition-colors ${isNightSky ? 'text-white hover:text-emerald-200' : 'text-charcoal dark:text-white hover:text-primary-700 dark:hover:text-primary-300'}`}>{prayerData?.city || 'Dhaka'}</Link>
            <button 
              onClick={onOpenSettings}
              className="ml-3 w-7 h-7 bg-white dark:bg-[#0A2B20] shadow-sm border border-gray-100 dark:border-primary-800 hover:border-primary-300 dark:hover:border-primary-600 hover:text-primary-600 dark:hover:text-primary-400 rounded-full flex items-center justify-center transition-all text-softgray dark:text-gray-400" 
              title="Change location"
            >
              <i className="fa-solid fa-pen-to-square text-[11px]"></i>
            </button>
          </div>
          <div className="flex flex-row flex-wrap items-center justify-center sm:justify-end gap-2 sm:gap-5 text-[11px] sm:text-sm">
            <DateSwitcher country={countryName} value={selectedIso} onChange={onDateChange} timezone={timezone} />
            <span className={isNightSky ? 'text-white/30' : 'text-gray-300 dark:text-primary-800'}>|</span>
            <div className={`flex items-center gap-1.5 sm:gap-2 ${isNightSky ? 'text-emerald-100' : 'text-softgray dark:text-gray-400'}`}>
              <i className={`fa-regular fa-moon ${isNightSky ? 'text-emerald-300' : 'text-primary-400'}`}></i>
              <HijriDateLink country={countryName} iso={selectedIso} fallback={schedule?.hijriDate || prayerData?.hijriDate || currentDate.hijri} className={`font-medium ${isNightSky ? 'text-white' : 'text-charcoal dark:text-gray-200'}`} />
            </div>
          </div>
        </div>

        {/* Main Hero Grid: Countdown + Schedule */}
        <div className="grid lg:grid-cols-3 gap-5 sm:gap-8 items-stretch">
          
          {/* Current/Next Prayer Card */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-1 h-full"
          >
            <div className="bg-white/95 dark:bg-[#121816]/95 backdrop-blur-xl rounded-3xl shadow-[0_12px_36px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] p-6 sm:p-8 border border-black/[0.06] dark:border-white/[0.08] h-full flex flex-col justify-between relative overflow-hidden group transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
              {/* Time-of-day ambient glow */}
              <div className={`absolute -top-24 -right-24 w-52 h-52 ${activeAtmosphere.glow} rounded-full blur-3xl opacity-70 transition-colors duration-700 pointer-events-none`}></div>

              {/* Subtle 8-pointed Islamic geometric star watermark */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="absolute -bottom-8 -right-8 w-40 h-40 text-primary-700 dark:text-primary-300 opacity-[0.045] dark:opacity-[0.07] pointer-events-none select-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <rect x="22" y="22" width="76" height="76" rx="4" />
                <rect x="22" y="22" width="76" height="76" rx="4" transform="rotate(45 60 60)" />
                <circle cx="60" cy="60" r="22" />
                <circle cx="60" cy="60" r="8" />
              </svg>
              
              <div className="flex items-center justify-between gap-2 mb-5 sm:mb-6 relative z-10">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${timer.isGap ? 'bg-accent-400' : 'bg-primary-400'} opacity-75`}></span>
                    <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${timer.isGap ? 'bg-accent-500' : 'bg-primary-500'}`}></span>
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-primary-600 dark:text-primary-400">
                    {timer.isGap ? 'Upcoming Prayer' : 'Current Prayer'}
                  </span>
                </div>
                {!timer.isGap && timer.endTime && (
                  <span className="text-xs font-semibold text-softgray dark:text-gray-400">
                    Ends at {timer.endTime}
                  </span>
                )}
              </div>
              
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${cityName}-${activePrayerKey}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-center justify-between gap-3 mb-2 relative z-10"
                >
                  <p className="font-bold text-4xl sm:text-5xl text-charcoal dark:text-white tracking-tight">
                    {timer.isGap ? timer.next : (timer.current || '...')}
                  </p>
                  <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-primary-50/80 dark:bg-primary-900/40 border border-primary-100/70 dark:border-white/[0.06] flex items-center justify-center shrink-0">
                    <SkyGlyph prayerKey={activePrayerKey} />
                  </div>
                </motion.div>
              </AnimatePresence>
              <p className="text-softgray dark:text-gray-400 text-xs sm:text-sm mb-6 sm:mb-8 font-medium relative z-10">
                {cityName}, {countryName} · Local time {mounted ? formatLocalClock(prayerData?.timezone) : '--:--'}
              </p>
              
              <div className="bg-background/90 dark:bg-[#17201D]/90 rounded-2xl p-5 sm:p-6 border border-black/[0.04] dark:border-white/[0.07] mb-5 relative overflow-hidden z-10">
                <div className="absolute inset-0 bg-gradient-to-br from-transparent to-primary-50/30 dark:to-primary-900/20"></div>
                <p className="text-[11px] sm:text-xs text-softgray dark:text-gray-400 mb-2 uppercase tracking-widest font-bold relative z-10">
                  {timer.isGap ? `${timer.next} starts in` : `Remaining Until ${timer.next}`}
                </p>
                <p className="font-sans text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-charcoal dark:text-white relative z-10">
                  {timer.remaining ? (
                    <>
                      {timer.remaining.split(':')[0]}:{timer.remaining.split(':')[1]}
                      <span
                        key={timer.remaining.split(':')[2]}
                        className="inline-block text-xl sm:text-2xl text-softgray dark:text-gray-500 ml-1 animate-[tick-in_0.25s_cubic-bezier(0.22,1,0.36,1)]"
                      >
                        :{timer.remaining.split(':')[2]}
                      </span>
                    </>
                  ) : '--:--:--'}
                </p>
              </div>
              
              <div className="h-px w-full bg-gradient-to-r from-transparent via-black/[0.07] dark:via-white/[0.08] to-transparent mb-3 relative z-10" />
              <div className="flex items-center justify-between text-sm relative z-10">
                <span className="text-softgray dark:text-gray-400 font-medium">Next: <span className="text-charcoal dark:text-white font-bold">{timer.next}</span></span>
                {NON_PRAYER.includes(timer.next) ? (
                  <span className="text-softgray dark:text-gray-400 font-medium">
                    at <span className="text-charcoal dark:text-white font-bold">{timer.nextTime}</span>
                  </span>
                ) : (
                  <Link
                    href={waqtTimePath(timer.next || 'fajr', countryName, cityName)}
                    className="text-softgray dark:text-gray-400 font-medium hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                  >
                    at <span className="text-charcoal dark:text-white font-bold">{timer.nextTime}</span>
                  </Link>
                )}
              </div>
            </div>
          </motion.div>

          {/* Daily Prayer Schedule */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-2"
          >
            <div className="bg-white/95 dark:bg-[#121816]/95 backdrop-blur-xl rounded-3xl shadow-[0_12px_36px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] p-5 sm:p-8 border border-black/[0.06] dark:border-white/[0.08] h-full flex flex-col justify-between transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4 mb-6 sm:mb-8">
                <h2 className="font-bold text-xl sm:text-2xl text-charcoal dark:text-[#F0F4F2] tracking-tight">
                  {live ? <>Today&apos;s Prayer Schedule</> : `Prayer Schedule · ${shortDate(selectedIso)}`}
                </h2>
                <span className="self-start sm:self-auto text-[11px] sm:text-xs text-softgray dark:text-[#9CAE9E] font-semibold bg-gray-50 dark:bg-[#17201D] px-3 py-1.5 rounded-lg border border-gray-100 dark:border-white/[0.07]">
                  {prayerData?.city || 'Dhaka'} · {methodDisplay}
                </span>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4 mb-8 sm:mb-10">
                {scheduleNames.map((name, idx) => {
                  const isCurrent = live && timer.current === name;
                  const isNext = live && timer.next === name;
                  const isNonPrayer = NON_PRAYER.includes(name);
                  const isPast = live && currentScheduleIdx > idx && !isCurrent;
                  const isLastMobileFull = idx === scheduleNames.length - 1;
                  const time = schedule?.timings?.[name] || (live ? '--:--' : '...');
                  
                  const iconMap: any = {
                    Fajr: 'fa-regular fa-moon',
                    Sunrise: 'fa-regular fa-sun',
                    Dhuhr: 'fa-solid fa-cloud-sun',
                    Asr: 'fa-regular fa-sun',
                    Sunset: 'fa-solid fa-cloud-moon',
                    Maghrib: 'fa-solid fa-cloud-sun-rain',
                    Isha: 'fa-solid fa-star-and-crescent'
                  };

                  let badge = null;
                  if (isCurrent && !isNonPrayer) badge = "NOW";
                  else if (isNext && timer.isGap) badge = "NEXT";

                  // Sunrise and sunset have no page of their own: a plain card instead of a link.
                  const Card: any = isNonPrayer ? 'div' : Link;
                  const linkProps = isNonPrayer ? {} : { href: waqtTimePath(name, countryName, cityName) };

                  if (isCurrent || (isNext && timer.isGap)) {
                    return (
                      <Card key={name} {...linkProps} className={`${isLastMobileFull ? 'col-span-2 sm:col-span-1' : ''} rounded-2xl p-3.5 sm:p-4 text-center ${isCurrent && !isNonPrayer ? 'bg-primary-700 dark:bg-primary-600 shadow-lg shadow-primary-700/20 scale-[1.02] sm:scale-105' : 'bg-white dark:bg-[#061C14] border-2 border-primary-500 dark:border-primary-400'} block relative z-10 transition-transform duration-300`}>
                        <div className={`w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-2.5 sm:mb-3 rounded-xl ${isCurrent && !isNonPrayer ? 'bg-white/15 text-white' : 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'} flex items-center justify-center backdrop-blur-sm`}>
                          <i className={`${iconMap[name]} text-base sm:text-lg`}></i>
                        </div>
                        <p className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${isCurrent && !isNonPrayer ? 'text-primary-200' : 'text-primary-600 dark:text-primary-400'}`}>{name}</p>
                        <p className={`font-bold text-sm sm:text-base tabular-nums ${isCurrent && !isNonPrayer ? 'text-white' : 'text-charcoal dark:text-white'}`}>{formatTime(time, userSettings.timeFormat)}</p>
                        {badge && <span className={`absolute -top-2 -right-2 sm:-top-2.5 sm:-right-2.5 ${isCurrent && !isNonPrayer ? 'bg-accent text-primary-900' : 'bg-primary-600 text-white'} text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 sm:py-1 rounded-full shadow-sm`}>{badge}</span>}
                      </Card>
                    );
                  }

                  return (
                    <Card key={name} {...linkProps} className={`${isLastMobileFull ? 'col-span-2 sm:col-span-1' : ''} ${isPast ? 'opacity-65 hover:opacity-100' : ''} group rounded-2xl p-3.5 sm:p-4 text-center bg-gray-50 dark:bg-[#17201D]/80 border border-gray-100 dark:border-white/[0.06] hover:bg-white dark:hover:bg-[#1D2824] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary-900/10 hover:border-primary-500 dark:hover:border-emerald-400/40 transition-all duration-300`}>
                      <div className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-2.5 sm:mb-3 rounded-xl bg-gray-100/70 dark:bg-emerald-950/60 flex items-center justify-center text-primary-400 dark:text-emerald-400/80 group-hover:bg-primary-50 dark:group-hover:bg-emerald-900/50 group-hover:text-primary-600 dark:group-hover:text-emerald-300 transition-colors">
                        <i className={`${iconMap[name]} text-base sm:text-lg`}></i>
                      </div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-softgray dark:text-gray-400 group-hover:text-primary-600 dark:group-hover:text-primary-300 mb-1 transition-colors">{name}</p>
                      <p className="text-charcoal dark:text-white font-bold text-sm sm:text-base tabular-nums">{formatTime(time, userSettings.timeFormat)}</p>
                    </Card>
                  );
                })}
              </div>
              
              {dayError && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{dayError}</p>}
              {!live && (
                <p className="text-xs text-softgray dark:text-gray-400 font-semibold">
                  Showing prayer times for {shortDate(selectedIso)} in {cityName}.{' '}
                  <button type="button" onClick={() => onDateChange(null)} className="text-primary-600 dark:text-primary-400 hover:underline">Back to today</button>
                </p>
              )}
              {/* Curved Solar Arc Progress (today only) */}
              {live && (
              <div className="pt-1">
                <div className="relative w-full">
                  <svg viewBox="0 0 360 74" className="w-full h-14 sm:h-16 overflow-visible" aria-hidden="true">
                    <defs>
                      <linearGradient id="solarArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#3d7760" stopOpacity="0.4" />
                        <stop offset="50%" stopColor="#3d7760" stopOpacity="1" />
                        <stop offset="100%" stopColor="#d4af37" stopOpacity="0.8" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 20 62 Q 180 6 340 62"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeDasharray="4 4"
                      className="text-gray-200 dark:text-primary-900"
                    />
                    <path
                      d="M 20 62 Q 180 6 340 62"
                      fill="none"
                      stroke="url(#solarArcGrad)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - progressRatio}
                      className="transition-all duration-1000"
                    />
                    <circle cx="20" cy="62" r="3.5" className="fill-primary-500" />
                    <circle cx="340" cy="62" r="3.5" className="fill-primary-300 dark:fill-primary-700" />
                    {mounted && (
                      <g className="transition-all duration-1000">
                        <circle cx={arcX} cy={arcY} r="9" className="fill-primary-500/20 dark:fill-primary-400/25" />
                        <circle cx={arcX} cy={arcY} r="4.5" className="fill-primary-600 dark:fill-primary-400 stroke-white dark:stroke-[#0A2B20]" strokeWidth="2" />
                      </g>
                    )}
                  </svg>
                </div>
                <div className="flex items-center justify-between text-[11px] sm:text-xs text-softgray dark:text-gray-400 font-semibold -mt-1">
                  <span>Fajr {formatTime(prayerData?.timings?.Fajr || '04:57', userSettings.timeFormat)}</span>
                  <span className="text-charcoal dark:text-white font-bold">
                    {timer.current || '...'} <span className="text-primary-600 dark:text-primary-400 ml-1">· Now</span>
                  </span>
                  <span>Isha {formatTime(prayerData?.timings?.Isha || '19:52', userSettings.timeFormat)}</span>
                </div>
              </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
