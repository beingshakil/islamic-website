"use client";
import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import Link from '@/components/LocaleLink';
import SettingsModal from '@/components/SettingsModal';
import { formatTime } from '@/utils/time';
import { getDefaultMethodForCountry, getJuristicLabel, getMethodLabel } from '@/utils/prayerMethods';

export interface MonthlyDayRow {
  day: number;
  readableDate: string;
  hijriDate: string;
  weekday: string;
  isToday: boolean;
  timings: Record<string, string>;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const cleanTiming = (val?: string) => (val ? val.replace(/\s*\([^)]*\)/g, '').trim() : '--:--');

export default function MonthlyTimetable() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [gpsLocation, setGpsLocation] = useState<string | null>(null);
  const [userSettings, setUserSettings] = useState<any>({
    locationType: 'auto',
    country: 'Bangladesh',
    city: 'Dhaka',
    timeFormat: '12',
    juristicMethod: '',
    calculationMethod: '',
    tune: '',
  });
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [rows, setRows] = useState<MonthlyDayRow[]>([]);
  const [apiMeta, setApiMeta] = useState<{ city?: string; country?: string; method?: string; school?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!settingsLoaded || userSettings.locationType !== 'auto') {
      setCoords(null);
      return;
    }
    let active = true;
    const detect = async () => {
      if ('geolocation' in navigator) {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000, enableHighAccuracy: false });
          });
          if (active) {
            setCoords({
              latitude: Math.round(pos.coords.latitude * 100) / 100,
              longitude: Math.round(pos.coords.longitude * 100) / 100,
            });
          }
          return;
        } catch {
          /* fallback to IP */
        }
      }
      try {
        const cached = sessionStorage.getItem('auto-ip-location');
        let ip = cached ? JSON.parse(cached) : null;
        if (!ip) {
          const res = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(3000) });
          if (res.ok) {
            const raw = await res.json();
            if (raw?.success && raw.latitude != null && raw.longitude != null) {
              ip = {
                latitude: Math.round(Number(raw.latitude) * 100) / 100,
                longitude: Math.round(Number(raw.longitude) * 100) / 100,
                city: raw.city,
                country: raw.country,
              };
              sessionStorage.setItem('auto-ip-location', JSON.stringify(ip));
            }
          }
        }
        if (active && ip?.latitude != null && ip?.longitude != null) {
          setCoords({ latitude: ip.latitude, longitude: ip.longitude });
          if (ip.city) {
            setGpsLocation(`${ip.city}${ip.country ? `, ${ip.country}` : ''}`);
            setUserSettings((prev: any) => ({ ...prev, city: ip.city, country: ip.country || prev.country }));
          }
        }
      } catch {
        /* use default city */
      }
    };
    detect();
    return () => {
      active = false;
    };
  }, [settingsLoaded, userSettings.locationType]);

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
    let active = true;

    const loadMonthly = async () => {
      setLoading(true);
      setError(null);

      const todayNow = new Date();
      const isCurrentMonth = todayNow.getFullYear() === year && todayNow.getMonth() + 1 === month;
      const todayDay = todayNow.getDate();

      const normalizeAladhanDays = (days: any[]): MonthlyDayRow[] =>
        days.map((item, idx) => {
          const dayNum = Number(item?.date?.gregorian?.day || idx + 1);
          const hijri = item?.date?.hijri;
          const hijriStr = hijri ? `${hijri.day} ${hijri.month?.en || ''} ${hijri.year || ''}`.trim() : '';
          const raw = item?.timings || {};
          return {
            day: dayNum,
            readableDate: item?.date?.readable || `${dayNum} ${MONTHS[month - 1]} ${year}`,
            hijriDate: hijriStr,
            weekday: item?.date?.gregorian?.weekday?.en || '',
            isToday: isCurrentMonth && dayNum === todayDay,
            timings: {
              Fajr: cleanTiming(raw.Fajr),
              Sunrise: cleanTiming(raw.Sunrise),
              Dhuhr: cleanTiming(raw.Dhuhr),
              Asr: cleanTiming(raw.Asr),
              Maghrib: cleanTiming(raw.Maghrib),
              Isha: cleanTiming(raw.Isha),
            },
          };
        });

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;
        const params = new URLSearchParams({ month: String(month), year: String(year) });
        if (coords) {
          params.set('latitude', String(coords.latitude));
          params.set('longitude', String(coords.longitude));
        } else {
          params.set('city', userSettings.city || 'Dhaka');
          params.set('country', userSettings.country || 'Bangladesh');
        }
        if (userSettings.juristicMethod) params.set('school', userSettings.juristicMethod);
        if (userSettings.calculationMethod) params.set('method', userSettings.calculationMethod);
        if (userSettings.tune) params.set('tune', userSettings.tune);

        let loadedRows: MonthlyDayRow[] | null = null;

        if (apiUrl) {
          try {
            const res = await fetch(`${apiUrl}/prayer-times/monthly?${params.toString()}`);
            if (res.ok) {
              const json = await res.json();
              const list = Array.isArray(json) ? json : Array.isArray(json?.days) ? json.days : null;
              if (list && list.length > 0) {
                if (active && !Array.isArray(json)) {
                  setApiMeta({
                    city: json.city,
                    country: json.country,
                    method: typeof json.method === 'string' ? json.method : json.method?.name,
                    school: json.school,
                  });
                }
                loadedRows = list.map((d: any, idx: number) => {
                  if (d?.date?.gregorian) return normalizeAladhanDays([d])[0];
                  const dayNum = Number(d.day || idx + 1);
                  return {
                    day: dayNum,
                    readableDate: d.readableDate || `${dayNum} ${MONTHS[month - 1]} ${year}`,
                    hijriDate: d.hijriDate || '',
                    weekday: d.weekday || '',
                    isToday: isCurrentMonth && dayNum === todayDay,
                    timings: d.timings || {},
                  };
                });
              }
            }
          } catch {
            /* fall back below */
          }
        }

        if (!loadedRows) {
          const defaults = getDefaultMethodForCountry(userSettings.country);
          const method = userSettings.calculationMethod || defaults.method;
          const school = userSettings.juristicMethod || defaults.school;
          const aladhanUrl = coords
            ? `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${coords.latitude}&longitude=${coords.longitude}&method=${method}&school=${school}`
            : `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${encodeURIComponent(userSettings.city || 'Dhaka')}&country=${encodeURIComponent(userSettings.country || 'Bangladesh')}&method=${method}&school=${school}`;
          const res = await fetch(aladhanUrl);
          if (!res.ok) throw new Error('Could not load monthly schedule.');
          const json = await res.json();
          if (Array.isArray(json?.data)) {
            loadedRows = normalizeAladhanDays(json.data);
          }
        }

        if (active) {
          setRows(loadedRows || []);
          setLoading(false);
        }
      } catch (err: any) {
        if (active) {
          setError(err?.message || 'Could not load monthly prayer times.');
          setLoading(false);
        }
      }
    };

    loadMonthly();
    return () => {
      active = false;
    };
  }, [month, year, coords, userSettings, settingsLoaded]);

  const scrollToToday = () => {
    const targets = document.querySelectorAll<HTMLElement>('[data-today-row="true"]');
    for (const el of targets) {
      if (el.offsetParent !== null) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        break;
      }
    }
  };

  useEffect(() => {
    if (loading || rows.length === 0) return;
    if (!rows.some((r) => r.isToday)) return;
    const id = setTimeout(scrollToToday, 120);
    return () => clearTimeout(id);
  }, [loading, rows]);

  const jumpToCurrentMonth = () => {
    const t = new Date();
    const targetMonth = t.getMonth() + 1;
    const targetYear = t.getFullYear();
    if (month === targetMonth && year === targetYear) {
      scrollToToday();
    } else {
      setMonth(targetMonth);
      setYear(targetYear);
    }
  };

  const changeMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setMonth(m);
    setYear(y);
  };

  const cityName = apiMeta?.city || userSettings.city || 'Dhaka';
  const countryName = apiMeta?.country || userSettings.country || 'Bangladesh';
  const methodLabel = useMemo(
    () => (!userSettings.calculationMethod && apiMeta?.method ? apiMeta.method : getMethodLabel(countryName, userSettings.calculationMethod)),
    [countryName, userSettings.calculationMethod, apiMeta?.method]
  );
  const juristicLabel = useMemo(
    () => (!userSettings.juristicMethod && apiMeta?.school ? apiMeta.school : getJuristicLabel(countryName, userSettings.juristicMethod)),
    [countryName, userSettings.juristicMethod, apiMeta?.school]
  );

  return (
    <div className="bg-background dark:bg-[#0B0F0E] print:bg-white min-h-screen print:min-h-0 pb-20 print:pb-0 transition-colors duration-300">
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSettingsSave}
        currentSettings={userSettings}
        detectedLocation={gpsLocation || undefined}
      />

      {/* HEADER (hidden in print; print uses its own clean header above the table) */}
      <section className="no-print relative overflow-hidden bg-gradient-to-b from-primary-50/70 via-white to-white dark:from-[#0E1E19] dark:via-[#0D1412] dark:to-[#0B0F0E] pt-10 sm:pt-14 pb-16 sm:pb-20 text-center border-b border-gray-100 dark:border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-medium mb-6">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <Link href="/prayer-times" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Prayer Times</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">Monthly Calendar</span>
          </nav>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] mb-3 tracking-tight"
          >
            {MONTHS[month - 1]} {year} Prayer Timetable
          </motion.h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-sm sm:text-base mb-6 max-w-2xl mx-auto">
            Monthly Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha schedule for {cityName}, {countryName} · {methodLabel} ({juristicLabel}).
          </p>

          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="inline-flex items-center gap-1 bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.08] rounded-full p-1 shadow-sm">
              <button
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
                className="w-9 h-9 rounded-full flex items-center justify-center text-charcoal dark:text-[#F0F4F2] hover:bg-gray-100 dark:hover:bg-[#17201D] transition-colors"
              >
                <i className="fa-solid fa-chevron-left text-xs"></i>
              </button>
              <span className="px-3 text-sm font-bold text-charcoal dark:text-[#F0F4F2] min-w-[140px] text-center">
                {MONTHS[month - 1]} {year}
              </span>
              <button
                onClick={() => changeMonth(1)}
                aria-label="Next month"
                className="w-9 h-9 rounded-full flex items-center justify-center text-charcoal dark:text-[#F0F4F2] hover:bg-gray-100 dark:hover:bg-[#17201D] transition-colors"
              >
                <i className="fa-solid fa-chevron-right text-xs"></i>
              </button>
            </div>

            <button
              onClick={jumpToCurrentMonth}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-primary-50 dark:bg-emerald-950/60 border border-primary-200 dark:border-emerald-500/30 text-xs sm:text-sm font-semibold text-primary-700 dark:text-emerald-300 hover:bg-primary-100 dark:hover:bg-emerald-900/50 shadow-sm transition-colors"
            >
              <i className="fa-regular fa-calendar-check text-xs"></i>
              Today
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.08] text-xs sm:text-sm font-semibold text-charcoal dark:text-[#F0F4F2] hover:border-primary-400 dark:hover:border-emerald-400/40 shadow-sm transition-colors"
            >
              <i className="fa-solid fa-location-dot text-primary-500 dark:text-emerald-400"></i>
              {cityName}, {countryName}
              <i className="fa-solid fa-pen-to-square text-[11px] opacity-70"></i>
            </button>

            <button
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary-700 dark:bg-primary-600 text-xs sm:text-sm font-semibold text-white hover:bg-primary-600 transition-colors shadow-sm"
            >
              <i className="fa-solid fa-print text-xs"></i> Print
            </button>
          </div>
        </div>
      </section>

      {/* TABLE (Desktop + Print) + DAY CARDS (Mobile) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 print:mt-0 print:px-[9mm] print:py-[8mm] print:max-w-none print:h-[100vh] print:flex print:flex-col print:justify-between print:overflow-hidden print:break-inside-avoid relative z-20">
        {loading ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-softgray dark:text-[#9CAE9E]">
            Loading {MONTHS[month - 1]} schedule...
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-red-500">
            {error}
          </div>
        ) : (
          <>
            {/* Print-Only Ornamental Islamic Header */}
            <div className="hidden print:flex shrink-0 items-center justify-between rounded-xl bg-[#0F3D2E] text-white px-5 py-3 mb-2.5 border border-[#C8A96A]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/10 border border-[#C8A96A]/60 flex items-center justify-center text-[#DFCFAB]">
                  <i className="fa-solid fa-moon text-sm"></i>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#DFCFAB]">
                    Islamic Prayer Timetable
                  </p>
                  <h2 className="text-lg font-bold tracking-tight text-white leading-tight">
                    {MONTHS[month - 1]} {year} · {cityName}, {countryName}
                  </h2>
                </div>
              </div>
              <div className="text-right text-[10px] text-white/85 leading-snug">
                <p className="font-semibold text-[#DFCFAB]">{methodLabel}</p>
                <p>{juristicLabel} · {userSettings.timeFormat === '24' ? '24h' : '12h'} Format</p>
              </div>
            </div>

            {/* Desktop + Print Table */}
            <div className="hidden md:block print:flex print:flex-col print:flex-1 print:min-h-0 bg-white/95 dark:bg-[#121816]/95 print:bg-white backdrop-blur-xl rounded-3xl print:rounded-xl shadow-[0_14px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.45)] print:shadow-none border border-black/[0.06] dark:border-white/[0.08] print:border-[1.5px] print:border-[#0F3D2E] overflow-hidden">
              <div className="overflow-x-auto print:overflow-visible print:flex-1 print:h-full">
                <table className="w-full print:h-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-black/[0.06] dark:border-white/[0.08] print:border-[#0F3D2E] bg-gray-50/80 dark:bg-[#17201D] print:bg-[#0F3D2E] text-[11px] print:text-[9.5px] font-bold uppercase tracking-wider text-softgray dark:text-[#9CAE9E] print:text-[#DFCFAB]">
                      <th className="py-4 px-5 print:py-2 print:px-3">Date</th>
                      <th className="py-4 px-4 print:py-2 print:px-2.5">Hijri</th>
                      <th className="py-4 px-4 print:py-2 print:px-2.5">Fajr</th>
                      <th className="py-4 px-4 print:py-2 print:px-2.5">Sunrise</th>
                      <th className="py-4 px-4 print:py-2 print:px-2.5">Dhuhr</th>
                      <th className="py-4 px-4 print:py-2 print:px-2.5">Asr</th>
                      <th className="py-4 px-4 print:py-2 print:px-2.5">Maghrib</th>
                      <th className="py-4 px-5 print:py-2 print:px-3">Isha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] print:divide-gray-200 text-sm print:text-[10.5px] tabular-nums">
                    {rows.map((r) => {
                      const isFriday = r.weekday.toLowerCase().startsWith('fri');
                      return (
                        <tr
                          key={r.day}
                          data-today-row={r.isToday ? 'true' : undefined}
                          className={
                            r.isToday
                              ? 'bg-primary-50/80 dark:bg-emerald-950/45 print:bg-[#E8F3EE] font-semibold'
                              : isFriday
                                ? 'print:bg-[#FDF8EC] hover:bg-gray-50/70 dark:hover:bg-[#17201D]/60 transition-colors'
                                : 'print:even:bg-[#F8F6F1]/70 hover:bg-gray-50/70 dark:hover:bg-[#17201D]/60 transition-colors'
                          }
                        >
                          <td className="py-3.5 px-5 print:py-0 print:px-3 text-charcoal dark:text-[#F0F4F2] print:text-gray-900 whitespace-nowrap">
                            <span className="font-bold">{r.day}</span>{' '}
                            <span className={`text-xs print:text-[9.5px] ${isFriday ? 'print:text-[#9A742B] print:font-bold' : 'text-softgray dark:text-[#9CAE9E] print:text-gray-500'}`}>
                              {r.weekday.slice(0, 3)}
                            </span>
                            {r.isToday && (
                              <span className="no-print ml-2 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent text-primary-900">
                                Today
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 print:py-0 print:px-2.5 text-xs print:text-[9.5px] text-softgray dark:text-[#9CAE9E] print:text-gray-600 whitespace-nowrap">{r.hijriDate}</td>
                          <td className="py-3.5 px-4 print:py-0 print:px-2.5 text-charcoal dark:text-[#F0F4F2] print:text-gray-900 print:font-medium">{formatTime(r.timings.Fajr, userSettings.timeFormat)}</td>
                          <td className="py-3.5 px-4 print:py-0 print:px-2.5 text-softgray dark:text-[#9CAE9E] print:text-gray-500">{formatTime(r.timings.Sunrise, userSettings.timeFormat)}</td>
                          <td className="py-3.5 px-4 print:py-0 print:px-2.5 text-charcoal dark:text-[#F0F4F2] print:text-gray-900 print:font-medium">{formatTime(r.timings.Dhuhr, userSettings.timeFormat)}</td>
                          <td className="py-3.5 px-4 print:py-0 print:px-2.5 text-charcoal dark:text-[#F0F4F2] print:text-gray-900 print:font-medium">{formatTime(r.timings.Asr, userSettings.timeFormat)}</td>
                          <td className="py-3.5 px-4 print:py-0 print:px-2.5 text-charcoal dark:text-[#F0F4F2] print:text-gray-900 print:font-medium">{formatTime(r.timings.Maghrib, userSettings.timeFormat)}</td>
                          <td className="py-3.5 px-5 print:py-0 print:px-3 text-charcoal dark:text-[#F0F4F2] print:text-gray-900 print:font-medium">{formatTime(r.timings.Isha, userSettings.timeFormat)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Print-Only Minimal Footer Note (no URL, no timestamp) */}
            <div className="hidden print:flex shrink-0 items-center justify-between text-[9px] text-gray-500 mt-2 px-1">
              <span>Jumu&apos;ah rows highlighted in gold · Times may vary by ±1–2 minutes locally</span>
              <span className="font-semibold text-[#0F3D2E]">PrayerTimes</span>
            </div>

            {/* Mobile Stacked Cards (Zero Horizontal Cut-Off, hidden in print) */}
            <div className="md:hidden print:hidden space-y-3">
              {rows.map((r) => (
                <div
                  key={r.day}
                  data-today-row={r.isToday ? 'true' : undefined}
                  className={`rounded-2xl p-4 border ${
                    r.isToday
                      ? 'bg-primary-50/80 dark:bg-emerald-950/45 border-primary-300 dark:border-emerald-500/40'
                      : 'bg-white dark:bg-[#121816] border-gray-100 dark:border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-black/[0.05] dark:border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base text-charcoal dark:text-[#F0F4F2]">
                        {r.day} {MONTHS[month - 1].slice(0, 3)}
                      </span>
                      <span className="text-xs text-softgray dark:text-[#9CAE9E]">{r.weekday}</span>
                      {r.isToday && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent text-primary-900">
                          Today
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-primary-700 dark:text-emerald-300 font-medium">{r.hijriDate}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
                    {(['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const).map((p) => (
                      <div key={p} className="bg-gray-50/80 dark:bg-[#17201D] rounded-xl py-2 px-1">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-softgray dark:text-[#9CAE9E]">{p}</span>
                        <span className="block text-xs font-bold text-charcoal dark:text-[#F0F4F2] mt-0.5">
                          {formatTime(r.timings[p], userSettings.timeFormat)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
