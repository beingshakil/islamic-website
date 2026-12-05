// Ramadan calendar rows and summaries for /ramadan/iftar-sehri-time-{city}.
// Sehri ends at Fajr and iftar is at Maghrib (default calculation method).
import type { MonthlyPrayerData } from '@/utils/prayerServer';
import type { RamadanCycle } from '@/utils/ramadan';
import { formatTime } from '@/utils/time';

export interface RamadanRow {
  /** Ramadan day 1-30 */
  n: number;
  iso: string;
  /** "February 09" */
  label: string;
  weekday: string;
  fajr: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  /** Fasting minutes, Fajr to Maghrib. */
  fast: number;
}

const toMin = (t?: string) => {
  const m = t?.match(/^(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};
export const fastingMinutes = (fajr?: string, maghrib?: string) => toMin(maghrib) - toMin(fajr);

/** 725 -> "12 hours 5 minutes" */
export const longDuration = (min: number) => {
  if (!Number.isFinite(min)) return '--';
  const h = Math.floor(min / 60), m = min % 60;
  return `${h} hour${h === 1 ? '' : 's'} ${m} minute${m === 1 ? '' : 's'}`;
};

/** Months (year, month) the fasting days of a cycle fall in. */
export const ramadanMonths = (c: RamadanCycle) => {
  const out: { year: number; month: number }[] = [];
  for (const iso of [c.firstFast.iso, c.eid.iso]) {
    const year = Number(iso.slice(0, 4)), month = Number(iso.slice(5, 7));
    if (!out.some((o) => o.year === year && o.month === month)) out.push({ year, month });
  }
  return out;
};

/** One row per fasting day (first fast up to the day before Eid), from monthly API data. */
export const buildRamadanRows = (c: RamadanCycle, months: (MonthlyPrayerData | null)[]): RamadanRow[] => {
  const DAY = 86_400_000;
  const start = Date.parse(`${c.firstFast.iso}T12:00:00Z`);
  const days = Math.round((Date.parse(`${c.eid.iso}T12:00:00Z`) - start) / DAY);
  const rows: RamadanRow[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start + i * DAY);
    const month = months.find((m) => m?.year === d.getUTCFullYear() && m?.month === d.getUTCMonth() + 1);
    const t = month?.days.find((x) => x.day === d.getUTCDate())?.timings;
    if (!t) return []; // incomplete data: show nothing rather than a calendar with holes
    rows.push({
      n: i + 1,
      iso: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-US', { month: 'long', day: '2-digit', timeZone: 'UTC' }),
      weekday: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      fajr: t.Fajr, dhuhr: t.Dhuhr, asr: t.Asr, maghrib: t.Maghrib, isha: t.Isha,
      fast: fastingMinutes(t.Fajr, t.Maghrib),
    });
  }
  return rows;
};

/** Sehri, iftar and fasting-length ranges for each block of ten days. */
export const tenDaySummaries = (rows: RamadanRow[], timeFormat = '12') => {
  const f = (t: string) => formatTime(t.slice(0, 5), timeFormat);
  const blocks = [rows.slice(0, 10), rows.slice(10, 20), rows.slice(20)].filter((b) => b.length);
  return blocks.map((b, i) => {
    const first = b[0], last = b[b.length - 1];
    const fasts = b.map((r) => r.fast);
    return {
      title: ['1st 10 Days', '2nd 10 Days', '3rd 10 Days'][i],
      dates: `${first.label.replace(/ 0?/, ' ').slice(0, 3)} ${Number(first.iso.slice(8))} – ${last.label.slice(0, 3)} ${Number(last.iso.slice(8))}`,
      sehri: `${f(first.fajr)} – ${f(last.fajr)}`,
      iftar: `${f(first.maghrib)} – ${f(last.maghrib)}`,
      duration: `${longDuration(Math.min(...fasts))} – ${longDuration(Math.max(...fasts))}`,
    };
  });
};
