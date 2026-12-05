"use client";
import { useEffect, useMemo, useState } from 'react';
import { HIJRI_MONTHS, HIJRI_MONTHS_AR, ISLAMIC_EVENTS, hijriMonthDays } from '@/utils/hijri';

export interface CalendarCountry {
  name: string;
  adjust: number;   // moon-sighting shift vs Umm al-Qura
  todayIso: string; // today's date in that country's time zone
  todayHijri: { year: number; month: number };
}

interface Props {
  countries: CalendarCountry[];
  initialCountry: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Monthly Hijri calendar with Gregorian dates, month navigation and a moon-sighting country selector. */
export default function IslamicCalendar({ countries, initialCountry }: Props) {
  const [countryName, setCountryName] = useState(initialCountry);
  const country = countries.find((c) => c.name === countryName) ?? countries[0];
  const [view, setView] = useState(country.todayHijri);
  const [apiHolidays, setApiHolidays] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    fetch(`${apiUrl}/calendar/today?country=${encodeURIComponent(country.name)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const hijriObj = json?.hijri && typeof json.hijri === 'object' ? json.hijri : null;
        const holidays = Array.isArray(json?.holidays)
          ? json.holidays
          : Array.isArray(hijriObj?.holidays)
            ? hijriObj.holidays
            : [];
        setApiHolidays(holidays);
      })
      .catch(() => {
        if (active) setApiHolidays([]);
      });
    return () => {
      active = false;
    };
  }, [country.name]);

  const days = useMemo(() => hijriMonthDays(view.year, view.month, country.adjust), [view, country.adjust]);
  const events = ISLAMIC_EVENTS.filter((e) => e.month === view.month);
  const eventOn = (day: number) => events.find((e) => e.day === day);

  const shift = (delta: number) =>
    setView(({ year, month }) => {
      const index = year * 12 + (month - 1) + delta;
      return { year: Math.floor(index / 12), month: (index % 12) + 1 };
    });

  const isCurrentMonth = view.year === country.todayHijri.year && view.month === country.todayHijri.month;
  const span = days.length
    ? `${days[0].gregorianMonth} ${days[0].gregorianDay} – ${days.at(-1)!.gregorianMonth} ${days.at(-1)!.gregorianDay}, ${days.at(-1)!.iso.slice(0, 4)}`
    : '';

  return (
    <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] shadow-[0_14px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.4)] overflow-hidden">
      {/* Clean Single Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-5 sm:px-7 py-5 border-b border-black/[0.06] dark:border-white/[0.07]">
        <div>
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight">
              {HIJRI_MONTHS[view.month - 1]} {view.year} AH
            </h2>
            <span lang="ar" className="font-arabic text-lg text-accent-dark dark:text-accent">
              {HIJRI_MONTHS_AR[view.month - 1]}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] mt-0.5">{span}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
          {/* Moon sighting selector */}
          <select
            aria-label="Moon sighting region"
            value={country.name}
            onChange={(e) => {
              const next = countries.find((c) => c.name === e.target.value);
              if (!next) return;
              setCountryName(next.name);
              setView(next.todayHijri);
            }}
            className="h-9 rounded-xl border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-[#17201D] text-xs sm:text-sm font-medium text-charcoal dark:text-[#F0F4F2] px-3 focus:outline-none focus:border-primary-400 max-w-[190px] sm:max-w-none"
          >
            {countries.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}{c.adjust === 0 ? '' : ` (${c.adjust > 0 ? '+' : '−'}${Math.abs(c.adjust)}d)`}
              </option>
            ))}
          </select>

          {/* Month navigation */}
          <div className="inline-flex items-center gap-1 bg-gray-100 dark:bg-[#17201D] p-1 rounded-xl border border-black/[0.04] dark:border-white/[0.06]">
            <button
              onClick={() => shift(-1)}
              className="w-7 h-7 rounded-lg text-charcoal dark:text-[#F0F4F2] hover:bg-white dark:hover:bg-[#222E2A] transition-colors flex items-center justify-center"
              aria-label="Previous Hijri month"
            >
              <i className="fa-solid fa-chevron-left text-[11px]"></i>
            </button>
            <button
              onClick={() => setView(country.todayHijri)}
              disabled={isCurrentMonth}
              className="px-2.5 h-7 rounded-lg text-xs font-semibold text-primary-700 dark:text-emerald-300 disabled:opacity-45 hover:bg-white dark:hover:bg-[#222E2A] transition-colors"
            >
              Today
            </button>
            <button
              onClick={() => shift(1)}
              className="w-7 h-7 rounded-lg text-charcoal dark:text-[#F0F4F2] hover:bg-white dark:hover:bg-[#222E2A] transition-colors flex items-center justify-center"
              aria-label="Next Hijri month"
            >
              <i className="fa-solid fa-chevron-right text-[11px]"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Minimalist Calendar Grid */}
      <div className="p-3 sm:p-6">
        <div className="grid grid-cols-7 mb-2">
          {WEEKDAYS.map((w) => (
            <div
              key={w}
              className={`text-center text-[11px] font-bold uppercase tracking-wider py-2 ${
                w === 'Fri' ? 'text-primary-600 dark:text-emerald-400' : 'text-softgray dark:text-[#61736A]'
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        <ol
          className="grid grid-cols-7 border-t border-l border-black/[0.06] dark:border-white/[0.07] rounded-2xl overflow-hidden"
          aria-label={`${HIJRI_MONTHS[view.month - 1]} ${view.year} days`}
        >
          {days.length > 0 &&
            Array.from({ length: days[0].weekday }).map((_, i) => (
              <li
                key={`blank-${i}`}
                aria-hidden="true"
                className="min-h-[58px] sm:min-h-[82px] border-r border-b border-black/[0.06] dark:border-white/[0.07] bg-gray-50/40 dark:bg-[#0E1311]"
              />
            ))}

          {days.map((d) => {
            const isToday = d.iso === country.todayIso;
            const isFriday = d.weekday === 5;
            const ev = eventOn(d.hijriDay);
            const showGregMonth = d.gregorianDay === 1 || d.hijriDay === 1;

            return (
              <li
                key={d.iso}
                title={ev ? `${ev.name} (${ev.note})` : undefined}
                className={`relative min-h-[58px] sm:min-h-[82px] border-r border-b border-black/[0.06] dark:border-white/[0.07] p-1.5 sm:p-2.5 flex flex-col justify-between transition-colors ${
                  isToday
                    ? 'bg-primary-50/80 dark:bg-emerald-950/45'
                    : isFriday
                      ? 'bg-gray-50/50 dark:bg-[#141C19]'
                      : 'bg-white dark:bg-[#121816] hover:bg-gray-50/70 dark:hover:bg-[#17201D]'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full text-sm sm:text-base font-bold tabular-nums leading-none ${
                      isToday
                        ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] shadow-sm'
                        : isFriday
                          ? 'text-primary-700 dark:text-emerald-300'
                          : 'text-charcoal dark:text-[#F0F4F2]'
                    }`}
                  >
                    {d.hijriDay}
                  </span>
                  {ev && <span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 mr-0.5 shrink-0" aria-hidden="true" />}
                </div>

                <div className="flex items-end justify-between gap-1">
                  {ev ? (
                    <span className="hidden md:block text-[10px] font-medium text-accent-dark dark:text-accent truncate">
                      {ev.name}
                    </span>
                  ) : (
                    <span />
                  )}
                  <time
                    dateTime={d.iso}
                    className={`text-[10px] sm:text-xs tabular-nums shrink-0 ${
                      isToday ? 'font-semibold text-primary-700 dark:text-emerald-300' : 'text-softgray dark:text-[#9CAE9E]'
                    }`}
                  >
                    {d.gregorianDay}
                    {showGregMonth ? ` ${d.gregorianMonth}` : ''}
                    <span className="hidden sm:inline">{!showGregMonth ? ` ${d.gregorianMonth}` : ''}</span>
                  </time>
                </div>

                {isToday && <span className="sr-only">(today)</span>}
              </li>
            );
          })}

          {days.length > 0 &&
            Array.from({ length: (7 - ((days[0].weekday + days.length) % 7)) % 7 }).map((_, i) => (
              <li
                key={`trail-${i}`}
                aria-hidden="true"
                className="min-h-[58px] sm:min-h-[82px] border-r border-b border-black/[0.06] dark:border-white/[0.07] bg-gray-50/40 dark:bg-[#0E1311]"
              />
            ))}
        </ol>

        {(events.length > 0 || apiHolidays.length > 0) && (
          <ul className="mt-4 flex flex-wrap gap-2 text-xs">
            {events.map((e) => (
              <li key={e.name} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 text-accent-dark dark:text-accent border border-accent/25">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                {e.note}: {e.name}
              </li>
            ))}
            {apiHolidays.map((h) => (
              <li key={h} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 border border-primary-200 dark:border-emerald-500/30">
                {h}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
