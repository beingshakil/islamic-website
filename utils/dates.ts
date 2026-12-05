// Calendar-day helpers for the date pickers on prayer pages. Days are ISO strings
// ("2026-12-05") so they compare and sort as text and never shift with time zones.

const DAY_MS = 86_400_000;

/** Today in a time zone (the city's), or in the browser's zone when none is given. */
export const todayIsoIn = (timeZone?: string, now = new Date()) => {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  }
};

const isoDate = (iso: string) => new Date(`${iso}T12:00:00Z`);

export const shiftIso = (iso: string, days: number) => new Date(isoDate(iso).getTime() + days * DAY_MS).toISOString().slice(0, 10);

/** The prayer API's date format: DD-MM-YYYY. */
export const apiDate = (iso: string) => iso.split('-').reverse().join('-');

/** "05 Dec 2026" */
export const shortDate = (iso: string) =>
  isoDate(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "Saturday, 5 December 2026" */
export const longDate = (iso: string) =>
  isoDate(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** "Saturday" */
export const weekday = (iso: string) => isoDate(iso).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
