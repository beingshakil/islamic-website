"use client";
import { useEffect, useState } from 'react';
import { formatTime } from '@/utils/time';

const DAY = 86_400;
const toSec = (t: string) => {
  const m = t.match(/^(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 : NaN;
};

/** Seconds since midnight in `timeZone`, every second. Null until mounted (the page HTML is cached). */
function useSecondsNow(timeZone?: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const read = () => {
      try {
        const p = Object.fromEntries(
          new Intl.DateTimeFormat('en-GB', { timeZone: timeZone || undefined, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' })
            .formatToParts(new Date()).map((x) => [x.type, Number(x.value)])
        );
        setNow(p.hour * 3600 + p.minute * 60 + p.second);
      } catch {
        const d = new Date();
        setNow(d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds());
      }
    };
    read();
    const id = setInterval(read, 1000);
    return () => clearInterval(id);
  }, [timeZone]);
  return now;
}

/**
 * Live countdown in the city's time zone: to iftar while fasting (with progress),
 * otherwise to the next sehri end. Tomorrow's Fajr is approximated by today's.
 */
export default function FastingCountdown({ fajr, maghrib, timezone, timeFormat = '12' }: { fajr?: string; maghrib?: string; timezone?: string; timeFormat?: string }) {
  const now = useSecondsNow(timezone);
  const start = fajr ? toSec(fajr) : NaN;
  const end = maghrib ? toSec(maghrib) : NaN;
  const valid = Number.isFinite(start) && Number.isFinite(end) && end > start;

  const fasting = valid && now != null && now >= start && now < end;
  const left = !valid || now == null ? null : fasting ? end - now : (start - now + DAY) % DAY;
  const progress = fasting ? Math.round(((now! - start) / (end - start)) * 100) : 0;
  const parts = left == null ? null : [Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60];

  return (
    <div className="rounded-2xl bg-white/70 dark:bg-[#0A2B20] border border-primary-100 dark:border-primary-800/50 px-6 py-6 text-center">
      <p className="flex items-center justify-center gap-2 text-lg font-semibold text-charcoal dark:text-white">
        <i className="fa-solid fa-hourglass-half text-accent" aria-hidden="true"></i>
        {now == null || fasting ? 'Iftar Remaining Time' : 'Sehri Remaining Time'}
      </p>
      <div className="mt-3 flex items-start justify-center gap-3" aria-live="off">
        {['Hours', 'Minutes', 'Seconds'].map((label, i) => (
          <div key={label} className="flex items-start gap-3">
            {i > 0 && <span className="text-2xl font-bold text-charcoal/30 dark:text-gray-600 leading-[1.3]" aria-hidden="true">:</span>}
            <div className="min-w-[3rem]">
              <p className="text-3xl md:text-4xl font-bold text-primary-600 dark:text-primary-400 tabular-nums leading-tight">
                {parts ? String(parts[i]).padStart(2, '0') : '--'}
              </p>
              <p className="text-[10px] font-semibold tracking-widest text-softgray uppercase mt-1">{label}</p>
            </div>
          </div>
        ))}
      </div>
      {valid && (
        <div className="mt-5 max-w-md mx-auto">
          <div className="flex justify-between text-xs text-softgray dark:text-gray-400 mb-1.5">
            <span><i className="fa-regular fa-sun mr-1 text-accent" aria-hidden="true"></i>{formatTime(fajr!, timeFormat)}</span>
            <span>{formatTime(maghrib!, timeFormat)}<i className="fa-solid fa-moon ml-1 text-accent" aria-hidden="true"></i></span>
          </div>
          <div className="h-2 rounded-full bg-primary-100 dark:bg-primary-900/50 overflow-hidden" role="progressbar" aria-label="Fasting completed" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-primary-500 transition-[width] duration-1000" style={{ width: `${progress}%` }}></div>
          </div>
          <p className="mt-2 text-xs text-primary-600 dark:text-primary-400">
            {now == null ? '\u00a0' : fasting ? `${progress}% fasting completed` : 'Not fasting now: counting down to the end of sehri'}
          </p>
        </div>
      )}
    </div>
  );
}
