// Ramadan dates for a place, computed locally (no API): the Umm al-Qura calendar in the
// place's time zone, shifted by its country's moon-sighting adjustment (utils/countries.ts).
// All dates are estimates; the actual start follows local moon sighting.
import { COUNTRIES } from '@/utils/countries';
import { gregorianOf, islamicDate, isoToDate, dateToIso } from '@/utils/hijri';

const DAY_MS = 86_400_000;
const RAMADAN = 9;

export interface RamadanDate {
  key: string;
  name: string;
  /** Hijri day it falls on, e.g. "1 Ramadan" or "Evening of 20 Ramadan". */
  note: string;
  icon: string;
  iso: string;
  /** "February 9, 2027" */
  gregorian: string;
  /** "Tue, February 9, 2027" */
  gregorianWeekday: string;
  /** Days from today in the place's time zone; negative = passed. */
  daysLeft: number;
}

export interface RamadanCycle {
  /** Hijri year of the Ramadan shown (the current one, or the next one). */
  hijriYear: number;
  /** Gregorian year the first fast falls in, e.g. 2027 for Ramadan 1448. */
  year: number;
  /** Today in the place: "2026-12-05" */
  todayIso: string;
  /** Ramadan day number today (1-30), or null outside Ramadan. */
  dayOfRamadan: number | null;
  firstFast: RamadanDate;
  eid: RamadanDate;
  /** Shab-e-Barat, first fast, last ten nights, 27th night, Eid ul-Fitr. */
  keyDates: RamadanDate[];
  /** Odd nights of the last ten (21-29), each on the evening before its Hijri day. */
  oddNights: { night: number; iso: string; label: string }[];
}

const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });

/**
 * The Ramadan to show for a place today: the current one while it runs, otherwise the next.
 * From Eid ul-Fitr on, that is next year's Ramadan.
 */
export function ramadanCycle(timeZone: string, adjustDays = 0, now = new Date()): RamadanCycle | null {
  const today = islamicDate(timeZone, adjustDays, now);
  const hijriYear = today.month > RAMADAN ? today.year + 1 : today.year;
  const todayMs = isoToDate(today.isoDate).getTime();

  const at = (key: string, name: string, note: string, icon: string, month: number, day: number): RamadanDate | null => {
    const g = gregorianOf(hijriYear, month, day, adjustDays);
    if (!g) return null;
    return {
      key, name, note, icon,
      iso: dateToIso(g),
      gregorian: fmt(g, { month: 'long', day: 'numeric', year: 'numeric' }),
      gregorianWeekday: fmt(g, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' }),
      daysLeft: Math.round((g.getTime() - todayMs) / DAY_MS),
    };
  };
  // A night in Islam begins at sunset, so "night N" is the evening before Hijri day N.
  const evening = (key: string, name: string, month: number, night: number, icon: string) =>
    at(key, name, `Evening of ${night - 1} ${month === RAMADAN ? 'Ramadan' : "Sha'ban"}`, icon, month, night - 1);

  const firstFast = at('first-fast', 'First fast', '1 Ramadan', 'fa-regular fa-moon', RAMADAN, 1);
  const eid = at('eid', 'Eid ul-Fitr', '1 Shawwal', 'fa-solid fa-mosque', RAMADAN + 1, 1);
  if (!firstFast || !eid) return null;

  const keyDates = [
    evening('shab-e-barat', 'Shab-e-Barat', RAMADAN - 1, 15, 'fa-regular fa-star'),
    firstFast,
    evening('last-ten', 'Last ten nights begin', RAMADAN, 21, 'fa-regular fa-clock'),
    evening('27th-night', '27th night of Ramadan', RAMADAN, 27, 'fa-solid fa-star-and-crescent'),
    eid,
  ].filter((d): d is RamadanDate => d != null);

  const oddNights = [21, 23, 25, 27, 29].flatMap((night) => {
    const g = gregorianOf(hijriYear, RAMADAN, night - 1, adjustDays);
    return g ? [{ night, iso: dateToIso(g), label: fmt(g, { month: 'short', day: 'numeric' }) }] : [];
  });

  return {
    hijriYear,
    year: Number(firstFast.iso.slice(0, 4)),
    todayIso: today.isoDate,
    dayOfRamadan: today.month === RAMADAN ? today.day : null,
    firstFast,
    eid,
    keyDates,
    oddNights,
  };
}

/** Milliseconds between UTC and `timeZone` at `date` (positive east of Greenwich). */
const tzOffsetMs = (timeZone: string, date: Date) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(date)
      .map((x) => [x.type, Number(x.value)])
  );
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - date.getTime();
};

/** Epoch ms of 00:00 on an ISO day ("2027-02-09") in `timeZone`. */
export const startOfDayIn = (iso: string, timeZone: string) => {
  const utcMidnight = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
  try {
    return utcMidnight - tzOffsetMs(timeZone, new Date(utcMidnight));
  } catch {
    return utcMidnight;
  }
};

/** Expected first fast in every listed country, for the "start date by country" list. */
export const ramadanByCountry = (now = new Date()) =>
  COUNTRIES.flatMap((c) => {
    const cycle = ramadanCycle(c.timezone, c.hijriAdjust, now);
    return cycle ? [{ country: c.name, city: c.city, firstFast: cycle.firstFast, dayOfRamadan: cycle.dayOfRamadan }] : [];
  });
