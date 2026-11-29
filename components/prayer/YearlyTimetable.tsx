"use client";
import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import Link from '@/components/LocaleLink';
import SettingsModal from '@/components/SettingsModal';
import { formatTime } from '@/utils/time';
import { getDefaultMethodForCountry, getJuristicLabel, getMethodLabel } from '@/utils/prayerMethods';
import type { MonthlyDayRow } from '@/components/prayer/MonthlyTimetable';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const cleanTiming = (val?: string) => (val ? val.replace(/\s*\([^)]*\)/g, '').trim() : '--:--');

export default function YearlyTimetable() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null); // null = 12-month overview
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
  const [monthsData, setMonthsData] = useState<Record<number, MonthlyDayRow[]>>({});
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
        /* use default */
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

    const loadYearly = async () => {
      setLoading(true);
      setError(null);
      const todayNow = new Date();
      const todayY = todayNow.getFullYear();
      const todayM = todayNow.getMonth() + 1;
      const todayD = todayNow.getDate();

      const normalizeMonth = (m: number, days: any[]): MonthlyDayRow[] =>
        days.map((item, idx) => {
          const dayNum = Number(item?.date?.gregorian?.day || item?.day || idx + 1);
          const hijri = item?.date?.hijri;
          const hijriStr = hijri ? `${hijri.day} ${hijri.month?.en || ''} ${hijri.year || ''}`.trim() : item?.hijriDate || '';
          const raw = item?.timings || {};
          return {
            day: dayNum,
            readableDate: item?.date?.readable || item?.readableDate || `${dayNum} ${MONTHS[m - 1]} ${year}`,
            hijriDate: hijriStr,
            weekday: item?.date?.gregorian?.weekday?.en || item?.weekday || '',
            isToday: year === todayY && m === todayM && dayNum === todayD,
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
        const params = new URLSearchParams({ year: String(year) });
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

        let result: Record<number, MonthlyDayRow[]> | null = null;

        if (apiUrl) {
          try {
            const res = await fetch(`${apiUrl}/prayer-times/yearly?${params.toString()}`);
            if (res.ok) {
              const json = await res.json();
              const rawMonths = json?.months || json?.data || json;
              if (rawMonths && typeof rawMonths === 'object') {
                const parsed: Record<number, MonthlyDayRow[]> = {};
                for (let m = 1; m <= 12; m++) {
                  const arr = rawMonths[m] || rawMonths[String(m)];
                  if (Array.isArray(arr) && arr.length > 0) parsed[m] = normalizeMonth(m, arr);
                }
                if (Object.keys(parsed).length > 0) {
                  result = parsed;
                  if (active) {
                    setApiMeta({
                      city: json.city,
                      country: json.country,
                      method: typeof json.method === 'string' ? json.method : json.method?.name,
                      school: json.school,
                    });
                  }
                }
              }
            }
          } catch {
            /* fallback below */
          }
        }

        if (!result) {
          const defaults = getDefaultMethodForCountry(userSettings.country);
          const method = userSettings.calculationMethod || defaults.method;
          const school = userSettings.juristicMethod || defaults.school;
          const aladhanUrl = coords
            ? `https://api.aladhan.com/v1/calendar/${year}?latitude=${coords.latitude}&longitude=${coords.longitude}&method=${method}&school=${school}`
            : `https://api.aladhan.com/v1/calendarByCity/${year}?city=${encodeURIComponent(userSettings.city || 'Dhaka')}&country=${encodeURIComponent(userSettings.country || 'Bangladesh')}&method=${method}&school=${school}`;
          const res = await fetch(aladhanUrl);
          if (!res.ok) throw new Error('Could not load yearly schedule.');
          const json = await res.json();
          if (json?.data && typeof json.data === 'object') {
            const parsed: Record<number, MonthlyDayRow[]> = {};
            for (let m = 1; m <= 12; m++) {
              const arr = json.data[String(m)];
              if (Array.isArray(arr)) parsed[m] = normalizeMonth(m, arr);
            }
            result = parsed;
          }
        }

        if (active) {
          setMonthsData(result || {});
          setLoading(false);
        }
      } catch (err: any) {
        if (active) {
          setError(err?.message || 'Could not load yearly prayer times.');
          setLoading(false);
        }
      }
    };

    loadYearly();
    return () => {
      active = false;
    };
  }, [year, coords, userSettings, settingsLoaded]);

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

  const activeMonthRows = selectedMonth ? monthsData[selectedMonth] || [] : [];

  return (
    <div className="bg-background dark:bg-[#0B0F0E] print:bg-white min-h-screen print:min-h-0 pb-20 print:pb-0 transition-colors duration-300">
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSettingsSave}
        currentSettings={userSettings}
        detectedLocation={gpsLocation || undefined}
      />

      {/* HEADER */}
      <section className="no-print relative overflow-hidden bg-gradient-to-b from-primary-50/70 via-white to-white dark:from-[#0E1E19] dark:via-[#0D1412] dark:to-[#0B0F0E] pt-10 sm:pt-14 pb-16 sm:pb-20 text-center border-b border-gray-100 dark:border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-medium mb-6">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <Link href="/prayer-times" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Prayer Times</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">Yearly Schedule</span>
          </nav>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] mb-3 tracking-tight"
          >
            {year} Yearly Prayer Schedule
          </motion.h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-sm sm:text-base mb-6 max-w-2xl mx-auto">
            Annual Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha calendar for {cityName}, {countryName} · {methodLabel} ({juristicLabel}).
          </p>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
            <div className="inline-flex items-center gap-1 bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.08] rounded-full p-1 shadow-sm">
              <button
                onClick={() => setYear((y) => y - 1)}
                aria-label="Previous year"
                className="w-9 h-9 rounded-full flex items-center justify-center text-charcoal dark:text-[#F0F4F2] hover:bg-gray-100 dark:hover:bg-[#17201D] transition-colors"
              >
                <i className="fa-solid fa-chevron-left text-xs"></i>
              </button>
              <span className="px-4 text-sm font-bold text-charcoal dark:text-[#F0F4F2] tabular-nums">{year}</span>
              <button
                onClick={() => setYear((y) => y + 1)}
                aria-label="Next year"
                className="w-9 h-9 rounded-full flex items-center justify-center text-charcoal dark:text-[#F0F4F2] hover:bg-gray-100 dark:hover:bg-[#17201D] transition-colors"
              >
                <i className="fa-solid fa-chevron-right text-xs"></i>
              </button>
            </div>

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

          {/* Month Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-4xl mx-auto">
            <button
              onClick={() => setSelectedMonth(null)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                selectedMonth === null
                  ? 'bg-primary-700 text-white border-primary-700 dark:bg-primary-600'
                  : 'bg-white dark:bg-[#121816] text-charcoal dark:text-[#9CAE9E] border-gray-200 dark:border-white/[0.08] hover:border-primary-300'
              }`}
            >
              All 12 Months
            </button>
            {MONTHS.map((mName, idx) => {
              const mNum = idx + 1;
              const isSelected = selectedMonth === mNum;
              const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === mNum;
              return (
                <button
                  key={mName}
                  onClick={() => setSelectedMonth(mNum)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    isSelected
                      ? 'bg-primary-700 text-white border-primary-700 dark:bg-primary-600'
                      : isCurrentMonth
                        ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 border-primary-200 dark:border-emerald-500/30'
                        : 'bg-white dark:bg-[#121816] text-charcoal dark:text-[#9CAE9E] border-gray-200 dark:border-white/[0.08] hover:border-primary-300'
                  }`}
                >
                  {mName.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* BODY */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 print:mt-0 print:px-[9mm] print:py-[8mm] print:max-w-none relative z-20">
        {loading ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-softgray dark:text-[#9CAE9E]">
            Loading {year} prayer schedule...
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-red-500">
            {error}
          </div>
        ) : selectedMonth === null ? (
          <>
            {/* Print-Only Yearly Summary Header */}
            <div className="hidden print:flex items-center justify-between rounded-xl bg-[#0F3D2E] text-white px-5 py-3 mb-3 border border-[#C8A96A]">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#DFCFAB]">Annual Prayer Overview</p>
                <h2 className="text-lg font-bold text-white">{year} · {cityName}, {countryName}</h2>
              </div>
              <div className="text-right text-[10px] text-white/85">
                <p className="font-semibold text-[#DFCFAB]">{methodLabel}</p>
                <p>{juristicLabel} · 1st &amp; 15th of each month</p>
              </div>
            </div>

            {/* 12-Month Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-3 print:gap-2.5">
              {MONTHS.map((mName, idx) => {
                const mNum = idx + 1;
                const mRows = monthsData[mNum] || [];
                const first = mRows[0];
                const mid = mRows[14];
                const last = mRows[mRows.length - 1];
                const samples = [first, mid, last].filter(Boolean);
                const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === mNum;

                return (
                  <motion.div
                    key={mName}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.025, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className={`bg-white/95 dark:bg-[#121816]/95 print:bg-white rounded-2xl print:rounded-lg border p-5 print:p-2.5 flex flex-col justify-between transition-all ${
                      isCurrentMonth
                        ? 'border-primary-300 dark:border-emerald-500/40 shadow-md print:border-[#0F3D2E]'
                        : 'border-black/[0.06] dark:border-white/[0.08] print:border-gray-300 shadow-sm print:shadow-none'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3 print:mb-1.5">
                        <h2 className="font-bold text-lg print:text-xs text-charcoal dark:text-[#F0F4F2] print:text-gray-900">
                          {mName}
                        </h2>
                        {isCurrentMonth && (
                          <span className="no-print text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent text-primary-900">
                            Current
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 print:space-y-1 text-xs print:text-[9px] tabular-nums">
                        <div className="grid grid-cols-6 text-[10px] print:text-[8px] font-bold uppercase tracking-wider text-softgray dark:text-[#61736A] pb-1 border-b border-black/[0.05] dark:border-white/[0.06]">
                          <span>Day</span>
                          <span>Fajr</span>
                          <span>Dhuhr</span>
                          <span>Asr</span>
                          <span>Magh</span>
                          <span>Isha</span>
                        </div>
                        {samples.map((s) => (
                          <div key={s.day} className="grid grid-cols-6 items-center text-charcoal dark:text-[#F0F4F2] print:text-gray-800">
                            <span className="font-bold text-primary-700 dark:text-emerald-400">{s.day}</span>
                            <span>{formatTime(s.timings.Fajr, userSettings.timeFormat).replace(/\s?(AM|PM)/, '')}</span>
                            <span>{formatTime(s.timings.Dhuhr, userSettings.timeFormat).replace(/\s?(AM|PM)/, '')}</span>
                            <span>{formatTime(s.timings.Asr, userSettings.timeFormat).replace(/\s?(AM|PM)/, '')}</span>
                            <span>{formatTime(s.timings.Maghrib, userSettings.timeFormat).replace(/\s?(AM|PM)/, '')}</span>
                            <span>{formatTime(s.timings.Isha, userSettings.timeFormat).replace(/\s?(AM|PM)/, '')}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedMonth(mNum)}
                      className="no-print mt-4 w-full py-2 rounded-xl bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 hover:bg-primary-100 dark:hover:bg-emerald-900/50 text-xs font-semibold transition-colors"
                    >
                      View Full {mName} ({mRows.length} days) →
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </>
        ) : (
          /* Single Month Full View inside Yearly */
          <div>
            <div className="no-print flex items-center justify-between mb-4">
              <button
                onClick={() => setSelectedMonth(null)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.08] text-xs sm:text-sm font-semibold text-charcoal dark:text-[#F0F4F2] hover:border-primary-400"
              >
                <i className="fa-solid fa-arrow-left text-xs"></i> Back to All 12 Months
              </button>
              <span className="text-sm font-bold text-charcoal dark:text-[#F0F4F2]">
                {MONTHS[selectedMonth - 1]} {year}
              </span>
            </div>

            <div className="hidden print:flex items-center justify-between rounded-xl bg-[#0F3D2E] text-white px-4 py-2.5 mb-2 border border-[#C8A96A]">
              <div>
                <p className="text-[8.5px] font-bold uppercase tracking-[0.22em] text-[#DFCFAB]">Islamic Prayer Timetable</p>
                <h2 className="text-base font-bold text-white">{MONTHS[selectedMonth - 1]} {year} · {cityName}, {countryName}</h2>
              </div>
              <div className="text-right text-[9.5px] text-white/85">
                <p className="font-semibold text-[#DFCFAB]">{methodLabel}</p>
                <p>{juristicLabel}</p>
              </div>
            </div>

            <div className="hidden md:block print:block bg-white/95 dark:bg-[#121816]/95 print:bg-white rounded-3xl print:rounded-xl border border-black/[0.06] dark:border-white/[0.08] print:border-[1.5px] print:border-[#0F3D2E] overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/[0.06] dark:border-white/[0.08] print:border-[#0F3D2E] bg-gray-50/80 dark:bg-[#17201D] print:bg-[#0F3D2E] text-[11px] print:text-[9px] font-bold uppercase tracking-wider text-softgray dark:text-[#9CAE9E] print:text-[#DFCFAB]">
                    <th className="py-3.5 px-5 print:py-1.5 print:px-2.5">Date</th>
                    <th className="py-3.5 px-4 print:py-1.5 print:px-2">Hijri</th>
                    <th className="py-3.5 px-4 print:py-1.5 print:px-2">Fajr</th>
                    <th className="py-3.5 px-4 print:py-1.5 print:px-2">Sunrise</th>
                    <th className="py-3.5 px-4 print:py-1.5 print:px-2">Dhuhr</th>
                    <th className="py-3.5 px-4 print:py-1.5 print:px-2">Asr</th>
                    <th className="py-3.5 px-4 print:py-1.5 print:px-2">Maghrib</th>
                    <th className="py-3.5 px-5 print:py-1.5 print:px-2.5">Isha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] print:divide-gray-200 text-sm print:text-[10px] tabular-nums">
                  {activeMonthRows.map((r) => (
                    <tr key={r.day} className={r.isToday ? 'bg-primary-50/80 dark:bg-emerald-950/45 print:bg-[#E8F3EE] font-semibold' : ''}>
                      <td className="py-3 px-5 print:py-[3px] print:px-2.5 text-charcoal dark:text-[#F0F4F2] print:text-gray-900 whitespace-nowrap">
                        <span className="font-bold">{r.day}</span>{' '}
                        <span className="text-xs text-softgray dark:text-[#9CAE9E]">{r.weekday.slice(0, 3)}</span>
                      </td>
                      <td className="py-3 px-4 print:py-[3px] print:px-2 text-xs text-softgray dark:text-[#9CAE9E] print:text-gray-600">{r.hijriDate}</td>
                      <td className="py-3 px-4 print:py-[3px] print:px-2 text-charcoal dark:text-[#F0F4F2] print:text-gray-900">{formatTime(r.timings.Fajr, userSettings.timeFormat)}</td>
                      <td className="py-3 px-4 print:py-[3px] print:px-2 text-softgray dark:text-[#9CAE9E] print:text-gray-500">{formatTime(r.timings.Sunrise, userSettings.timeFormat)}</td>
                      <td className="py-3 px-4 print:py-[3px] print:px-2 text-charcoal dark:text-[#F0F4F2] print:text-gray-900">{formatTime(r.timings.Dhuhr, userSettings.timeFormat)}</td>
                      <td className="py-3 px-4 print:py-[3px] print:px-2 text-charcoal dark:text-[#F0F4F2] print:text-gray-900">{formatTime(r.timings.Asr, userSettings.timeFormat)}</td>
                      <td className="py-3 px-4 print:py-[3px] print:px-2 text-charcoal dark:text-[#F0F4F2] print:text-gray-900">{formatTime(r.timings.Maghrib, userSettings.timeFormat)}</td>
                      <td className="py-3 px-5 print:py-[3px] print:px-2.5 text-charcoal dark:text-[#F0F4F2] print:text-gray-900">{formatTime(r.timings.Isha, userSettings.timeFormat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden print:hidden space-y-3">
              {activeMonthRows.map((r) => (
                <div
                  key={r.day}
                  className={`rounded-2xl p-4 border ${
                    r.isToday
                      ? 'bg-primary-50/80 dark:bg-emerald-950/45 border-primary-300 dark:border-emerald-500/40'
                      : 'bg-white dark:bg-[#121816] border-gray-100 dark:border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-black/[0.05] dark:border-white/[0.06]">
                    <span className="font-bold text-charcoal dark:text-[#F0F4F2]">
                      {r.day} {MONTHS[selectedMonth - 1].slice(0, 3)} <span className="text-xs font-normal text-softgray dark:text-[#9CAE9E]">{r.weekday}</span>
                    </span>
                    <span className="text-[11px] text-primary-700 dark:text-emerald-300">{r.hijriDate}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                    {(['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const).map((p) => (
                      <div key={p} className="bg-gray-50/80 dark:bg-[#17201D] rounded-xl py-2 px-1">
                        <span className="block text-[10px] font-bold uppercase text-softgray dark:text-[#9CAE9E]">{p}</span>
                        <span className="block text-xs font-bold text-charcoal dark:text-[#F0F4F2] mt-0.5">
                          {formatTime(r.timings[p], userSettings.timeFormat)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
