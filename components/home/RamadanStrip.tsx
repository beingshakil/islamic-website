"use client";
import { useMemo } from 'react';
import Link from '@/components/LocaleLink';
import { findCountryBySlug } from '@/utils/countries';
import { ramadanCycle } from '@/utils/ramadan';
import { ramadanCityPath, ramadanPath, toSlug } from '@/utils/routes';
import { formatTime } from '@/utils/time';

interface RamadanStripProps {
  city: string;
  country: string;
  /** Today's timings for the visitor's location (Fajr = sehri ends, Maghrib = iftar). */
  timings?: Record<string, string> | null;
  timezone?: string;
  timeFormat?: string;
}

/** Home page shortcut to Ramadan: countdown, today's sehri/iftar, and links to the Ramadan pages. */
export default function RamadanStrip({ city, country, timings, timezone, timeFormat = '12' }: RamadanStripProps) {
  const c = findCountryBySlug(toSlug(country || ''));
  const tz = c?.timezone || timezone || 'UTC';
  const cycle = useMemo(() => ramadanCycle(tz, c?.hijriAdjust ?? 0), [tz, c?.hijriAdjust]);
  if (!cycle) return null;

  const t = (k: string) => (timings?.[k] ? formatTime(timings[k].slice(0, 5), timeFormat) : '--:--');
  const days = cycle.firstFast.daysLeft;
  const headline = cycle.dayOfRamadan
    ? `Ramadan day ${cycle.dayOfRamadan}`
    : days === 0 ? 'Ramadan starts today' : days === 1 ? 'First fast tomorrow' : `First fast in ${days} days`;
  const detail = cycle.dayOfRamadan
    ? `Eid ul-Fitr expected ${cycle.eid.gregorianWeekday}`
    : `Expected ${cycle.firstFast.gregorianWeekday}${c ? ` in ${c.name}` : ''}`;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" aria-labelledby="home-ramadan">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-600 to-primary-500 text-white px-6 py-7 md:px-10 md:py-8">
        <div className="absolute -right-12 -top-16 w-56 h-56 rounded-full bg-white/5" aria-hidden="true"></div>
        <div className="absolute right-40 -bottom-20 w-44 h-44 rounded-full bg-accent/10" aria-hidden="true"></div>

        <div className="relative flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-10">
          {/* Countdown */}
          <div className="flex items-center gap-4 lg:flex-1">
            <span className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-accent text-2xl shrink-0">
              <i className="fa-solid fa-moon" aria-hidden="true"></i>
            </span>
            <div>
              <p id="home-ramadan" className="text-xs font-semibold uppercase tracking-widest text-primary-100">
                Ramadan {cycle.year} · {cycle.hijriYear} AH
              </p>
              <p className="text-2xl md:text-3xl font-bold tracking-tight">{headline}</p>
              <p className="text-sm text-white/85">{detail}</p>
            </div>
          </div>

          {/* Today's sehri & iftar */}
          <div className="grid grid-cols-2 gap-3 lg:w-80">
            {[
              ['Sehri ends', t('Fajr'), 'fa-regular fa-sun'],
              ['Iftar', t('Maghrib'), 'fa-solid fa-moon'],
            ].map(([label, time, icon]) => (
              <div key={label} className="rounded-2xl bg-white/15 border border-white/15 px-4 py-3">
                <p className="text-xs text-white/85 flex items-center gap-1.5"><i className={`${icon} text-accent`} aria-hidden="true"></i> {label} today</p>
                <p className="text-xl font-bold tabular-nums">{time}</p>
              </div>
            ))}
          </div>

          {/* Links */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 lg:w-64 [&>a]:whitespace-nowrap">
            <Link
              href={ramadanCityPath(city)}
              className="inline-flex items-center justify-center gap-2 text-sm font-bold text-primary-900 bg-accent hover:bg-accent-light px-5 py-3 rounded-xl transition-colors"
            >
              <i className="fa-regular fa-clock" aria-hidden="true"></i> Sehri &amp; Iftar Time {city}
            </Link>
            <Link
              href={ramadanPath()}
              className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-white border border-white/25 hover:bg-white/10 px-5 py-3 rounded-xl transition-colors"
            >
              Ramadan {cycle.year} Countdown <i className="fa-solid fa-arrow-right text-xs" aria-hidden="true"></i>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
