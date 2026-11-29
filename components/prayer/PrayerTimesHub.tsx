"use client";
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from '@/components/LocaleLink';
import HijriDateLink from '@/components/HijriDateLink';
import SettingsModal from '@/components/SettingsModal';
import { formatTime } from '@/utils/time';
import { fetchPrayerTimes, primePrayerCache, RateLimitError, type PrayerQuery } from '@/utils/prayerApi';
import { getDefaultMethodForCountry, getJuristicLabel, getMethodLabel, getTimePartsInZone } from '@/utils/prayerMethods';
import { cityPrayerTimesPath, waqtTimePath } from '@/utils/routes';

interface PrayerTimesHubProps {
  initialPrayerData: any;
  initialSettings: any;
  hasGeoHeader?: boolean;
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

const POPULAR_CITIES = [
  { city: 'Makkah', country: 'Saudi Arabia' },
  { city: 'Dhaka', country: 'Bangladesh' },
  { city: 'London', country: 'United Kingdom' },
  { city: 'New York', country: 'United States' },
  { city: 'Istanbul', country: 'Turkey' },
  { city: 'Jakarta', country: 'Indonesia' },
  { city: 'Dubai', country: 'United Arab Emirates' },
  { city: 'Toronto', country: 'Canada' },
  { city: 'Kuala Lumpur', country: 'Malaysia' },
  { city: 'Islamabad', country: 'Pakistan' },
];

export default function PrayerTimesHub({ initialPrayerData, initialSettings, hasGeoHeader = false }: PrayerTimesHubProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [prayerData, setPrayerData] = useState<any>(initialPrayerData);
  const [loading, setLoading] = useState(!initialPrayerData);
  const [gpsLocation, setGpsLocation] = useState<string | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [userSettings, setUserSettings] = useState<any>(
    initialSettings || {
      locationType: 'auto',
      country: 'Bangladesh',
      city: 'Dhaka',
      timeFormat: '12',
      juristicMethod: '',
      calculationMethod: '',
      tune: '',
    }
  );
  const [timer, setTimer] = useState({ current: '', next: '', remaining: '', nextTime: '', endTime: '', isGap: false });

  useState(() => {
    if (typeof window !== 'undefined' && initialPrayerData && initialSettings) {
      primePrayerCache(
        {
          ...(initialSettings.latitude != null && initialSettings.longitude != null
            ? { latitude: initialSettings.latitude, longitude: initialSettings.longitude }
            : { city: initialSettings.city, country: initialSettings.country }),
          school: initialSettings.juristicMethod || undefined,
          method: initialSettings.calculationMethod || undefined,
          tune: initialSettings.tune || undefined,
        },
        initialPrayerData
      );
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('islamic-website-settings');
      if (saved) setUserSettings(JSON.parse(saved));
    } catch {
      /* ignore */
    } finally {
      setSettingsLoaded(true);
    }
  }, []);

  const handleSettingsSave = (newSettings: any) => {
    setUserSettings(newSettings);
    try {
      localStorage.setItem('islamic-website-settings', JSON.stringify(newSettings));
      const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
      document.cookie = `user-settings=${JSON.stringify(newSettings)};expires=${expires};path=/;SameSite=Lax`;
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (!settingsLoaded) return;

    const load = async () => {
      const method = {
        school: userSettings.juristicMethod || undefined,
        method: userSettings.calculationMethod || undefined,
        tune: userSettings.tune || undefined,
      };
      const byCity: PrayerQuery = { city: userSettings.city, country: userSettings.country, ...method };
      let query: PrayerQuery = byCity;
      let usedAuto = false;

      setLoading(true);
      try {
        if (userSettings.locationType === 'auto') {
          if ('geolocation' in navigator) {
            try {
              const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000, enableHighAccuracy: false });
              });
              query = {
                latitude: Math.round(pos.coords.latitude * 100) / 100,
                longitude: Math.round(pos.coords.longitude * 100) / 100,
                ...method,
              };
              usedAuto = true;
            } catch {
              /* fallback below */
            }
          }
          if (!usedAuto && hasGeoHeader) {
            query = {
              ...(initialSettings?.latitude != null && initialSettings?.longitude != null
                ? { latitude: initialSettings.latitude, longitude: initialSettings.longitude }
                : { city: initialSettings.city, country: initialSettings.country }),
              ...method,
            };
            usedAuto = true;
          }
          if (!usedAuto) {
            try {
              const cachedIp = sessionStorage.getItem('auto-ip-location');
              let ipData = cachedIp ? JSON.parse(cachedIp) : null;
              if (!ipData) {
                const res = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(3000) });
                if (res.ok) {
                  const raw = await res.json();
                  if (raw?.success && raw.latitude != null && raw.longitude != null) {
                    ipData = {
                      latitude: Math.round(Number(raw.latitude) * 100) / 100,
                      longitude: Math.round(Number(raw.longitude) * 100) / 100,
                      city: raw.city,
                      country: raw.country,
                    };
                    sessionStorage.setItem('auto-ip-location', JSON.stringify(ipData));
                  }
                }
              }
              if (ipData?.latitude != null && ipData?.longitude != null) {
                query = { latitude: ipData.latitude, longitude: ipData.longitude, ...method };
                usedAuto = true;
              }
            } catch {
              /* fallback to default */
            }
          }
        }

        const json = await fetchPrayerTimes(query);
        setPrayerData(json);
        if (usedAuto && json?.city) {
          setGpsLocation(`${json.city}${json.country ? `, ${json.country}` : ''}`);
        }
      } catch (err) {
        if (!(err instanceof RateLimitError)) console.error('Error loading prayer times:', err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [userSettings, settingsLoaded, hasGeoHeader, initialSettings]);

  useEffect(() => {
    if (!prayerData?.timings) return;

    const minusOneMinute = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      let total = h * 60 + m - 1;
      if (total < 0) total += 24 * 60;
      return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    };

    const tick = () => {
      const { hour, minute, second } = getTimePartsInZone(prayerData.timezone);
      const nowSec = hour * 3600 + minute * 60 + second;
      const timings = prayerData.timings;
      const names = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
      const list = names
        .map((name) => {
          const str = timings[name];
          if (!str) return null;
          const [h, m] = str.split(':').map(Number);
          return { name, timeStr: str, sec: h * 3600 + m * 60 };
        })
        .filter(Boolean) as { name: string; timeStr: string; sec: number }[];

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
      let nextPrayer = list[nextIdx];
      let diff = nextPrayer.sec - nowSec;
      if (nowSec >= list[list.length - 1].sec) {
        curIdx = list.length - 1;
        nextPrayer = list[0];
        diff = 24 * 3600 - nowSec + nextPrayer.sec;
      }
      const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
      const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const ss = String(diff % 60).padStart(2, '0');
      const currentName = curIdx >= 0 ? list[curIdx].name : 'Isha';
      const isGap = currentName === 'Sunrise';
      const endRaw = currentName === 'Asr' ? timings.Sunset || nextPrayer.timeStr : nextPrayer.timeStr;

      setTimer({
        current: currentName,
        next: nextPrayer.name,
        remaining: `${hh}:${mm}:${ss}`,
        nextTime: formatTime(nextPrayer.timeStr, userSettings.timeFormat),
        endTime: isGap ? '' : formatTime(minusOneMinute(endRaw), userSettings.timeFormat),
        isGap,
      });
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [prayerData, userSettings.timeFormat]);

  const countryName = prayerData?.country || userSettings.country || 'Bangladesh';
  const cityName = prayerData?.city || userSettings.city || 'Dhaka';
  const backendMethod = typeof prayerData?.method === 'string' ? prayerData.method : prayerData?.method?.name;
  const methodLabel =
    !userSettings.calculationMethod && backendMethod
      ? backendMethod
      : getMethodLabel(countryName, userSettings.calculationMethod || getDefaultMethodForCountry(countryName).method);
  const juristicLabel = getJuristicLabel(countryName, userSettings.juristicMethod);

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-20 transition-colors duration-300">
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSettingsSave}
        currentSettings={userSettings}
        detectedLocation={gpsLocation || undefined}
      />

      {/* 1. HEADER */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50/70 via-white to-white dark:from-[#0E1E19] dark:via-[#0D1412] dark:to-[#0B0F0E] pt-10 sm:pt-14 pb-20 sm:pb-24 text-center border-b border-gray-100 dark:border-white/[0.06]">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full text-primary-700 dark:text-emerald-300 opacity-[0.035] dark:opacity-[0.045] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="hub-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M32 4 L60 32 L32 60 L4 32 Z" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="32" cy="32" r="6" fill="none" stroke="currentColor" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hub-grid)" />
        </svg>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-medium mb-6">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">Prayer Times</span>
          </nav>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] mb-4 tracking-tight"
          >
            Prayer Times Today in {cityName}
          </motion.h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-sm sm:text-base md:text-lg mb-7 max-w-2xl mx-auto">
            Accurate Fajr, Dhuhr, Asr, Maghrib, and Isha timings using{' '}
            <span className="text-primary-700 dark:text-emerald-300 font-semibold">{methodLabel}</span> ({juristicLabel}).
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

      {/* 2. LIVE SCHEDULE CARD */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white/95 dark:bg-[#121816]/95 backdrop-blur-xl rounded-3xl shadow-[0_14px_40px_rgba(0,0,0,0.07),inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden mb-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 py-4 sm:py-5 border-b border-black/[0.05] dark:border-white/[0.07]">
            <div className="flex items-center gap-3">
              <span className="w-1.5 h-5 bg-accent rounded-full" aria-hidden="true"></span>
              <h2 className="text-primary-700 dark:text-[#F0F4F2] font-bold text-sm sm:text-base">
                {timer.isGap ? `Upcoming: ${timer.next}` : `Current: ${timer.current || '...'}`}
              </h2>
              {!timer.isGap && timer.endTime && (
                <span className="hidden sm:inline text-xs text-softgray dark:text-[#9CAE9E]">
                  · Ends at {timer.endTime}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {timer.remaining && (
                <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/70 dark:border-emerald-500/30 px-3 py-1 rounded-full tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
                  <span>{timer.next} in {timer.remaining}</span>
                </span>
              )}
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="text-xs font-semibold text-softgray dark:text-[#9CAE9E] hover:text-primary-700 dark:hover:text-emerald-300 bg-gray-50 dark:bg-[#17201D] px-3 py-1 rounded-lg border border-gray-100 dark:border-white/[0.07] transition-colors"
              >
                Settings
              </button>
            </div>
          </div>

          <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {SCHEDULE.map(({ name, arabic, icon, prayer }) => {
              const isNow = timer.current === name && prayer;
              const rawTime = prayerData?.timings?.[name];
              return (
                <li key={name}>
                  <Link
                    href={waqtTimePath(name, countryName, cityName)}
                    className={`flex items-center justify-between gap-3 px-4 sm:px-8 py-4 sm:py-5 transition-colors group ${
                      isNow ? 'bg-primary-50/70 dark:bg-emerald-950/40' : 'hover:bg-primary-50/40 dark:hover:bg-[#17201D]/80'
                    }`}
                  >
                    <span className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                      <span
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isNow
                            ? 'bg-primary-700 text-white dark:bg-emerald-500 dark:text-[#0B0F0E]'
                            : prayer
                              ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-600 dark:text-emerald-400'
                              : 'bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#61736A]'
                        }`}
                      >
                        <i className={icon}></i>
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                        <span
                          className={`font-bold text-base sm:text-lg ${
                            isNow
                              ? 'text-primary-800 dark:text-emerald-300'
                              : prayer
                                ? 'text-charcoal dark:text-[#F0F4F2]'
                                : 'text-softgray dark:text-[#9CAE9E]'
                          } group-hover:text-primary-700 dark:group-hover:text-emerald-300 transition-colors`}
                        >
                          {name}
                        </span>
                        <span dir="rtl" lang="ar" className="hidden sm:inline font-arabic text-base text-softgray/80 dark:text-[#9CAE9E]/70">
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
                      <span
                        className={`font-bold text-base sm:text-xl tracking-tight tabular-nums whitespace-nowrap ${
                          isNow
                            ? 'text-primary-800 dark:text-emerald-300'
                            : prayer
                              ? 'text-primary-700 dark:text-[#F0F4F2]'
                              : 'text-softgray dark:text-[#9CAE9E]'
                        }`}
                      >
                        {loading ? '...' : formatTime(rawTime || '--:--', userSettings.timeFormat)}
                      </span>
                      <i className="fa-solid fa-chevron-right text-xs text-gray-300 dark:text-white/20 group-hover:text-primary-500 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all"></i>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </motion.div>

        {/* 3. TIMETABLE & DIRECTORY SHORTCUTS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-14">
          <Link
            href="/prayer-times/monthly"
            className="flex items-center gap-4 bg-white dark:bg-[#121816] border border-gray-100 dark:border-white/[0.08] rounded-2xl p-5 hover:border-primary-300 dark:hover:border-emerald-400/35 dark:hover:bg-[#17201D] transition-all group"
          >
            <span className="w-11 h-11 rounded-xl bg-primary-50 dark:bg-emerald-950/60 text-primary-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <i className="fa-regular fa-calendar text-lg"></i>
            </span>
            <span>
              <span className="block font-bold text-charcoal dark:text-[#F0F4F2] group-hover:text-primary-700 dark:group-hover:text-emerald-300">Monthly Calendar</span>
              <span className="block text-xs text-softgray dark:text-[#9CAE9E]">30-day timetable</span>
            </span>
          </Link>
          <Link
            href="/prayer-times/yearly"
            className="flex items-center gap-4 bg-white dark:bg-[#121816] border border-gray-100 dark:border-white/[0.08] rounded-2xl p-5 hover:border-primary-300 dark:hover:border-emerald-400/35 dark:hover:bg-[#17201D] transition-all group"
          >
            <span className="w-11 h-11 rounded-xl bg-primary-50 dark:bg-emerald-950/60 text-primary-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <i className="fa-regular fa-calendar-days text-lg"></i>
            </span>
            <span>
              <span className="block font-bold text-charcoal dark:text-[#F0F4F2] group-hover:text-primary-700 dark:group-hover:text-emerald-300">Yearly Schedule</span>
              <span className="block text-xs text-softgray dark:text-[#9CAE9E]">Full annual view</span>
            </span>
          </Link>
          <Link
            href="/countries"
            className="flex items-center gap-4 bg-white dark:bg-[#121816] border border-gray-100 dark:border-white/[0.08] rounded-2xl p-5 hover:border-primary-300 dark:hover:border-emerald-400/35 dark:hover:bg-[#17201D] transition-all group"
          >
            <span className="w-11 h-11 rounded-xl bg-primary-50 dark:bg-emerald-950/60 text-primary-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <i className="fa-solid fa-earth-asia text-lg"></i>
            </span>
            <span>
              <span className="block font-bold text-charcoal dark:text-[#F0F4F2] group-hover:text-primary-700 dark:group-hover:text-emerald-300">Browse by Country</span>
              <span className="block text-xs text-softgray dark:text-[#9CAE9E]">All cities worldwide</span>
            </span>
          </Link>
        </div>

        {/* 4. POPULAR CITIES */}
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight text-center mb-5">
            Popular Cities Worldwide
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {POPULAR_CITIES.map((item) => (
              <Link
                key={`${item.country}-${item.city}`}
                href={cityPrayerTimesPath(item.country, item.city)}
                className="px-4 py-2 rounded-full bg-white dark:bg-[#121816] border border-gray-200/80 dark:border-white/[0.08] text-xs sm:text-sm font-semibold text-charcoal dark:text-[#F0F4F2] hover:border-primary-400 dark:hover:border-emerald-400/40 hover:text-primary-700 dark:hover:text-emerald-300 transition-colors shadow-sm"
              >
                {item.city}, <span className="text-softgray dark:text-[#9CAE9E] font-normal">{item.country}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
