"use client";
import Link from '@/components/LocaleLink';
import { useMinutesNow } from '@/utils/useMinutesNow';
import { currentWaqt, derivedTimes, formatDuration, prayerWindows, type Timings } from '@/utils/prayerContent';
import { waqtTimePath } from '@/utils/routes';
import { formatTime } from '@/utils/time';

const ICONS: Record<string, string> = {
  Fajr: 'fa-regular fa-moon',
  Dhuhr: 'fa-solid fa-sun',
  Asr: 'fa-solid fa-cloud-sun',
  Maghrib: 'fa-solid fa-cloud-moon',
  Isha: 'fa-solid fa-star-and-crescent',
};

const DAY = 24 * 60;
const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

interface PrayerScheduleProps {
  city: string;
  country: string;
  timings?: Timings | null;
  timeFormat: string;
  /** IANA zone of the city: "now" is the city's clock, not the visitor's. */
  timezone?: string;
  /** False for a day other than today: no current-prayer banner or highlights. */
  live?: boolean;
}

/**
 * Today's schedule: a live banner for the current (or next) prayer, the five prayers
 * with start/end times, and sunrise, sunset, midnight and Tahajjud underneath.
 * Highlights appear only in the browser; the server HTML has all the times.
 */
export default function PrayerSchedule({ city, country, timings, timeFormat, timezone, live = true }: PrayerScheduleProps) {
  const clock = useMinutesNow(timezone);
  const now = live ? clock : null;
  const windows = prayerWindows(timings);
  const extra = derivedTimes(timings);
  const status = now == null ? null : currentWaqt(timings, now);
  const f = (hhmm?: string) => (hhmm ? formatTime(hhmm, timeFormat) : '...');

  const currentName = status?.kind === 'in' ? status.name : null;
  const nextName = !status
    ? null
    : status.kind === 'between'
      ? status.next
      : windows[(windows.findIndex((w) => w.name === status.name) + 1) % windows.length]?.name ?? null;

  // Banner: how far through the current prayer we are.
  const active = windows.find((w) => w.name === currentName);
  let progress = 0;
  if (active && status?.kind === 'in') {
    const total = (toMin(active.end) - toMin(active.start) + DAY) % DAY || DAY;
    progress = Math.min(100, Math.max(0, ((total - status.remaining) / total) * 100));
  }

  const sun = [
    { label: 'Sunrise', time: timings?.Sunrise, icon: 'fa-solid fa-sun' },
    { label: 'Sunset', time: timings?.Sunset ?? timings?.Maghrib, icon: 'fa-solid fa-cloud-moon' },
    { label: 'Midnight', time: extra?.midnight, icon: 'fa-regular fa-clock' },
    { label: 'Tahajjud', time: extra?.tahajjud, icon: 'fa-solid fa-hands-praying' },
  ];

  return (
    <div className="p-5 sm:p-8 space-y-6">
      {/* Current / next prayer (today only) */}
      {live && (
      <div className="relative overflow-hidden rounded-2xl bg-dark-green-gradient text-white px-6 py-6 sm:px-8">
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/5" aria-hidden="true"></div>
        <div className="absolute right-16 -bottom-16 w-36 h-36 rounded-full bg-accent/10" aria-hidden="true"></div>
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-accent text-2xl shrink-0">
              <i className={ICONS[status?.kind === 'in' ? status.name : status?.next ?? 'Fajr'] ?? 'fa-solid fa-mosque'} aria-hidden="true"></i>
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary-300">
                {status?.kind === 'in' ? 'Current prayer' : 'Next prayer'} · {city}
              </p>
              <p className="text-3xl font-bold tracking-tight">
                {status ? (status.kind === 'in' ? status.name : status.next) : '...'}
              </p>
              <p className="text-sm text-primary-200">
                {status?.kind === 'in' && active
                  ? `${f(active.start)} – ${f(active.end)}`
                  : status?.kind === 'between'
                    ? `Starts at ${f(status.startsAt)}`
                    : 'Loading today’s times'}
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-300">
              {status?.kind === 'in' ? 'Ends in' : 'Starts in'}
            </p>
            <p className="text-3xl font-bold tracking-tight text-accent tabular-nums">
              {status ? formatDuration(status.remaining) : '--'}
            </p>
          </div>
        </div>
        {status?.kind === 'in' && (
          <div className="relative mt-5 h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-label={`${status.name} time elapsed`} aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${progress}%` }}></div>
          </div>
        )}
      </div>
      )}

      {/* Five daily prayers */}
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {(windows.length ? windows : ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((name) => ({ name, start: '', end: '' }))).map((w) => {
          const isNow = w.name === currentName;
          const isNext = w.name === nextName;
          return (
            <li key={w.name}>
              <Link
                href={waqtTimePath(w.name, country, city)}
                title={`${w.name} time in ${city} today`}
                className={`group relative flex lg:flex-col items-center lg:items-start gap-4 lg:gap-3 h-full rounded-2xl border px-5 py-4 lg:py-5 transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgb(0,0,0,0.06)] ${
                  isNow
                    ? 'bg-primary-700 border-primary-700 text-white dark:bg-primary-600 dark:border-primary-500'
                    : isNext
                      ? 'bg-white dark:bg-[#0A2B20] border-accent dark:border-accent/70'
                      : 'bg-white dark:bg-[#0A2B20] border-gray-100 dark:border-primary-800/50 hover:border-primary-200 dark:hover:border-primary-600'
                }`}
              >
                {(isNow || isNext) && (
                  <span className={`absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${isNow ? 'bg-accent text-primary-900' : 'bg-accent/15 text-accent-dark'}`}>
                    {isNow ? 'Now' : 'Next'}
                  </span>
                )}
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isNow ? 'bg-white/15 text-accent' : 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'}`}>
                  <i className={ICONS[w.name]} aria-hidden="true"></i>
                </span>
                <span className="flex-1 lg:flex-none">
                  <span className={`block font-semibold ${isNow ? 'text-primary-100' : 'text-softgray dark:text-gray-400'}`}>{w.name}</span>
                  <span className={`block text-2xl font-bold tracking-tight tabular-nums ${isNow ? 'text-white' : 'text-charcoal dark:text-white group-hover:text-primary-700 dark:group-hover:text-primary-300'}`}>
                    {f(w.start || undefined)}
                  </span>
                </span>
                <span className={`text-xs font-medium ${isNow ? 'text-primary-200' : 'text-softgray dark:text-gray-500'}`}>
                  Ends {f(w.end || undefined)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Sun and night times */}
      <ul className="grid grid-cols-2 md:grid-cols-4 gap-px bg-gray-100 dark:bg-primary-800/50 rounded-2xl overflow-hidden border border-gray-100 dark:border-primary-800/50">
        {sun.map(({ label, time, icon }) => (
          <li key={label} className="flex items-center gap-3 px-5 py-4 bg-gray-50/70 dark:bg-[#061C14]">
            <i className={`${icon} text-accent`} aria-hidden="true"></i>
            <span className="text-sm text-softgray dark:text-gray-400">{label}</span>
            <span className="ml-auto font-bold text-charcoal dark:text-white tabular-nums">{f(time)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
