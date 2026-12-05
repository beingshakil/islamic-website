// Search-intent copy for prayer time pages: titles, meta descriptions, FAQs.
// Shared by server (metadata + JSON-LD) and client (visible text), so what search
// engines read in the schema always matches what visitors see on the page.
import { formatTime } from '@/utils/time';

export type Timings = Record<string, string>;

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

interface WaqtInfo {
  name: string;
  /** Extra keyword intent for the title, e.g. Sehri/Iftar. */
  titleSuffix: string;
  /** Timing key whose start ends this waqt. */
  endsAt: string;
  fard: number | null;
  isPrayer: boolean;
}

export const WAQT_INFO: Record<string, WaqtInfo> = {
  fajr: { name: 'Fajr', titleSuffix: 'Fajr Namaz & Sehri End Time', endsAt: 'Sunrise', fard: 2, isPrayer: true },
  dhuhr: { name: 'Dhuhr', titleSuffix: 'Zuhr Namaz Time', endsAt: 'Asr', fard: 4, isPrayer: true },
  asr: { name: 'Asr', titleSuffix: 'Asr Namaz Time', endsAt: 'Sunset', fard: 4, isPrayer: true },
  maghrib: { name: 'Maghrib', titleSuffix: 'Maghrib Namaz & Iftar Time', endsAt: 'Isha', fard: 3, isPrayer: true },
  isha: { name: 'Isha', titleSuffix: 'Isha Namaz Time', endsAt: 'Fajr', fard: 4, isPrayer: true },
};

const minusOneMinute = (t?: string) => {
  if (!t || !/^\d{1,2}:\d{2}/.test(t)) return t ?? '--:--';
  const [h, m] = t.split(':').map(Number);
  let total = h * 60 + m - 1;
  if (total < 0) total += 24 * 60;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

/** Start and end (one minute before the next period) of a waqt, formatted. */
export const waqtRange = (waqt: string, timings: Timings | null | undefined, timeFormat = '12') => {
  const info = WAQT_INFO[waqt];
  if (!info || !timings) return { start: '--:--', end: '--:--' };
  return {
    start: formatTime(timings[info.name] ?? '--:--', timeFormat),
    end: info.isPrayer ? formatTime(minusOneMinute(timings[info.endsAt]), timeFormat) : '--:--',
  };
};

const t = (timings: Timings | null | undefined, key: string, fmt = '12') => formatTime(timings?.[key] ?? '--:--', fmt);

// ---------- City page (/countries/{country}/prayer-times-{city}) ----------

export const cityTitle = (city: string) => `${city} Prayer Times Today – Namaz & Azan Time`;

export const cityDescription = (city: string, country: string, timings?: Timings | null) =>
  timings
    ? `Today's prayer times in ${city}, ${country}: Fajr ${t(timings, 'Fajr')}, Dhuhr ${t(timings, 'Dhuhr')}, Asr ${t(timings, 'Asr')}, Maghrib ${t(timings, 'Maghrib')}, Isha ${t(timings, 'Isha')}. See the full namaz schedule now.`
    : `Accurate prayer times in ${city}, ${country} today: Fajr, Dhuhr, Asr, Maghrib & Isha namaz and azan times with Sehri & Iftar. Check today's schedule now.`;

// Answers and summary paragraphs mark their per-city values with **bold**: <RichText>
// renders them bold, and faqSchema strips the markers for JSON-LD.

/** Calculation methods offered in settings (API method id -> name). */
export const CALCULATION_METHODS: Record<string, string> = {
  '1': 'University of Islamic Sciences, Karachi',
  '2': 'Islamic Society of North America (ISNA)',
  '3': 'Muslim World League',
  '4': 'Umm Al-Qura University, Makkah',
  '5': 'Egyptian General Authority of Survey',
  '7': 'Institute of Geophysics, University of Tehran',
  '8': 'Gulf Region',
  '9': 'Kuwait',
  '10': 'Qatar',
  '11': 'Majlis Ugama Islam Singapura, Singapore',
  '12': 'Union Organization islamic de France',
  '13': 'Diyanet İşleri Başkanlığı, Turkey',
};

/** The method most mosques in a country follow, where there is a clear national standard. */
const COUNTRY_STANDARD_METHOD: Record<string, string> = {
  bangladesh: '1', pakistan: '1', india: '1', afghanistan: '1',
  'united states': '2', canada: '2',
  'saudi arabia': '4', egypt: '5', iran: '7', kuwait: '9', qatar: '10',
  singapore: '11', france: '12', turkey: '13',
};

const DAY = 24 * 60;
const toMin = (hhmm?: string) => {
  const m = hhmm?.match(/^(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const fromMin = (min: number) => {
  const v = ((Math.floor(min) % DAY) + DAY) % DAY;
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
};
/** 110 -> "1h 50m", 45 -> "45m" */
export const formatDuration = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h}h ${m}m` : `${m}m`;
};

/**
 * Times derived from the day's timings, as "HH:MM" (24h), or null if timings are missing.
 * The night runs from sunset to Fajr (today's Fajr stands in for tomorrow's).
 *  - midnight: Islamic midnight, halfway through the night (end of Isha)
 *  - tahajjud: start of the last third of the night
 *  - zawaal: solar noon, halfway between sunrise and sunset
 */
export const derivedTimes = (timings?: Timings | null) => {
  const fajr = toMin(timings?.Fajr);
  const sunrise = toMin(timings?.Sunrise);
  const sunset = toMin(timings?.Sunset ?? timings?.Maghrib);
  if (fajr == null || sunrise == null || sunset == null) return null;
  const night = fajr + DAY - sunset;
  return {
    midnight: fromMin(sunset + night / 2),
    tahajjud: fromMin(sunset + (night * 2) / 3),
    zawaal: fromMin((sunrise + sunset) / 2),
    dayLength: sunset - sunrise,
  };
};

export type CurrentWaqt =
  | { kind: 'in'; name: string; endsAt: string; remaining: number }
  | { kind: 'between'; next: string; startsAt: string; remaining: number };

/**
 * Which prayer's time it is at `nowMin` (minutes since midnight in the city's time zone).
 * Between prayers (after sunrise, after Islamic midnight) it returns the next prayer.
 */
/**
 * The five daily prayers with start and end ("HH:MM", 24h), or [] if timings are missing.
 * Ends: Fajr at sunrise, Dhuhr at Asr, Asr at sunset, Maghrib at Isha, Isha at Islamic midnight.
 */
export const prayerWindows = (timings?: Timings | null) => {
  const d = derivedTimes(timings);
  const keys = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  if (!d || keys.some((k) => toMin(timings?.[k]) == null)) return [];
  const tm = timings!;
  return [
    { name: 'Fajr', start: tm.Fajr, end: tm.Sunrise },
    { name: 'Dhuhr', start: tm.Dhuhr, end: tm.Asr },
    { name: 'Asr', start: tm.Asr, end: tm.Sunset ?? tm.Maghrib },
    { name: 'Maghrib', start: tm.Maghrib, end: tm.Isha },
    { name: 'Isha', start: tm.Isha, end: d.midnight },
  ].map((w) => ({ ...w, start: w.start.slice(0, 5), end: w.end.slice(0, 5) }));
};

export const currentWaqt = (timings: Timings | null | undefined, nowMin: number): CurrentWaqt | null => {
  const list = prayerWindows(timings);
  if (!list.length) return null;

  const windows: [string, number, number][] = list.map(({ name, start, end }) => {
    const s = toMin(start)!;
    let e = toMin(end)!;
    if (e < s) e += DAY; // Isha can end after 00:00
    return [name, s, e];
  });
  for (const [name, start, end] of windows) {
    // The Isha window can run past midnight, so also test "now" as a time of the previous day.
    for (const now of [nowMin, nowMin + DAY]) {
      if (now >= start && now < end) return { kind: 'in', name, endsAt: fromMin(end), remaining: end - now };
    }
  }
  const [next, start] = windows
    .map(([name, st]) => [name, st, (st - nowMin + DAY) % DAY] as const)
    .sort((a, b) => a[2] - b[2])[0];
  return { kind: 'between', next, startsAt: fromMin(start), remaining: (start - nowMin + DAY) % DAY };
};

export const cityFaqs = (opts: { city: string; timings?: Timings | null; timeFormat?: string }) => {
  const { city, timings, timeFormat = '12' } = opts;
  const v = (k: string) => t(timings, k, timeFormat);
  const d = derivedTimes(timings);
  const dv = (k: 'midnight' | 'tahajjud' | 'zawaal') => formatTime(d?.[k] ?? '--:--', timeFormat);
  const sunset = timings?.Sunset ? v('Sunset') : v('Maghrib');
  return [
    {
      q: `What are the Islamic Prayer Times in ${city} today?`,
      a: `Today's Islamic Prayer Times in **${city}** are Fajr **${v('Fajr')}**, Dhuhr **${v('Dhuhr')}**, Asr **${v('Asr')}**, Maghrib **${v('Maghrib')}**, and Isha **${v('Isha')}**. Sunrise is at **${v('Sunrise')}** and sunset is at **${sunset}**.`,
    },
    {
      q: `What is the Fajr time in ${city}?`,
      a: `Today's Fajr Namaz time in **${city}** starts at **${v('Fajr')}** and ends at **${v('Sunrise')}** (Sunrise). Fajr prayer consists of 2 Sunnah and 2 Fardh Rakats.`,
    },
    {
      q: `What is the Asr Namaz time in ${city}?`,
      a: `Today's Asr time in **${city}** starts at **${v('Asr')}** and ends at **${sunset}**. It is recommended to pray Asr before the sun turns yellowish. Asr prayer consists of 4 Sunnah and 4 Fardh Rakats.`,
    },
    {
      q: `What is the Maghrib time in ${city}?`,
      a: `Today's Maghrib time in **${city}** starts at **${v('Maghrib')}** and ends at **${v('Isha')}**. Maghrib prayer begins immediately after sunset and should be performed before the twilight disappears. The Maghrib prayer consists of 3 Fardh, 2 Sunnah, and 2 Nafl Rakats.`,
    },
    {
      q: `What is the Isha time in ${city} today?`,
      a: `The Isha Namaz time in **${city}** today starts at **${v('Isha')}** and ends at **${dv('midnight')}** (Islamic midnight). It is recommended to pray Isha before midnight. Isha prayer consists of 4 Sunnah, 4 Fardh, 2 Sunnah, 2 Nafl, 3 Witr, and 2 Nafl Rakats.`,
    },
    {
      q: `What is the Tahajjud time in ${city} today?`,
      a: `The Tahajjud Namaz time in **${city}** today starts at **${dv('tahajjud')}** and ends at **${v('Fajr')}** (before Fajr at **${v('Fajr')}**). The recommended time is the last third of the night.`,
    },
    {
      q: `What are the forbidden times for prayer in ${city}?`,
      a: `There are three specific times when offering Prayer is prohibited (Haram). In **${city}**, you should avoid praying during: Sunrise (**${v('Sunrise')}**), Zawaal (when the sun is at its highest, **${dv('zawaal')}**), and Sunset (**${sunset}**).`,
    },
    {
      q: `What is the difference between Shafi and Hanafi Asr times?`,
      a: `The main difference lies in the start time of the Asr prayer. According to the **Hanafi** school, Asr begins when the shadow of an object is twice its length. In the **Shafi**, Maliki, and Hanbali schools, Asr begins when the shadow is equal to the length of the object. Consequently, Hanafi Asr time is usually later than the others.`,
    },
  ];
};

/** "Today's Islamic Prayer Times in {city}" summary: two paragraphs with **bold** values. */
export const citySummary = (opts: {
  city: string;
  country: string;
  timings?: Timings | null;
  timeFormat?: string;
  methodId: string;
  /** "December 5, 2026" */
  date?: string;
  /** "24 Jumada al-Thani 1448" */
  hijri?: string;
  timezone?: string;
  location?: { latitude: number; longitude: number } | null;
  /** Only known in the browser (the server-rendered page is cached), so optional. */
  current?: CurrentWaqt | null;
}) => {
  const { city, country, timings, timeFormat = '12', methodId, date, hijri, timezone, location, current } = opts;
  const v = (k: string) => t(timings, k, timeFormat);
  const f = (hhmm: string) => formatTime(hhmm, timeFormat);
  const d = derivedTimes(timings);
  const sunset = timings?.Sunset ? v('Sunset') : v('Maghrib');

  const now = !current
    ? ''
    : current.kind === 'in'
      ? ` The current Islamic Prayer Time in **${city}** is **${current.name}**, which ends at **${f(current.endsAt)}** (remaining **${formatDuration(current.remaining)}**).`
      : ` There is no obligatory prayer in **${city}** right now; the next prayer is **${current.next}** at **${f(current.startsAt)}** (in **${formatDuration(current.remaining)}**).`;
  const intro =
    `Looking for Today's Islamic Prayer Time **${city}**?${now} Here are Today's **${city}** Namaz Times: ` +
    `Fajr **${v('Fajr')}**, Dhuhr **${v('Dhuhr')}**, Asr **${v('Asr')}**, Maghrib **${v('Maghrib')}**, and Isha **${v('Isha')}**. ` +
    `Daily Islamic Prayer Times helps the Muslim ummah to connect with Islam. Find the correct Azan Times, including weekly Salat timings and a detailed monthly Salat timetable.`;

  const place = location
    ? `**${city}** is located at latitude **${location.latitude}** and longitude **${location.longitude}**${timezone ? ` in the **${timezone}** timezone` : ''}. `
    : timezone
      ? `**${city}** is in the **${timezone}** timezone. `
      : '';
  const methodName = CALCULATION_METHODS[methodId] ?? CALCULATION_METHODS['1'];
  const method = COUNTRY_STANDARD_METHOD[country.toLowerCase()] === methodId
    ? `The Islamic Prayer Times are calculated using the **${methodName}** method, which is the most widely followed calculation method in **${country}**. `
    : `The Islamic Prayer Times are calculated using the **${methodName}** method. `;
  const today = date ? `Today on **${date}**${hijri ? ` (**${hijri} AH** Hijri)` : ''}, the` : 'Today the';
  const sun = `${today} sunrise in **${city}** is at **${v('Sunrise')}** and sunset is at **${sunset}**.` +
    (d ? ` The duration between sunrise and sunset is **${formatDuration(d.dayLength)}**.` : '');

  return [intro, place + method + sun];
};

// ---------- Single prayer page (/countries/{country}/{waqt}-time-{city}) ----------

export const waqtTitle = (waqt: string, city: string) => {
  const info = WAQT_INFO[waqt];
  return `${info.name} Time in ${city} Today – ${info.titleSuffix}`;
};

export const waqtDescription = (waqt: string, city: string, country: string, timings?: Timings | null) => {
  const info = WAQT_INFO[waqt];
  if (!timings) {
    return `Accurate ${info.name} time in ${city}, ${country} today: ${info.name} namaz start and end time. Check today's full prayer schedule now.`;
  }
  const { start, end } = waqtRange(waqt, timings);
  if (!info.isPrayer) return `${info.name} in ${city}, ${country} today is at ${start}. Check today's Fajr, Dhuhr, Asr, Maghrib & Isha times now.`;
  return `${info.name} time in ${city} today starts at ${start} and ends at ${end}. Check accurate ${info.name} namaz times and today's full prayer schedule now.`;
};

export const waqtFaqs = (opts: { waqt: string; city: string; country: string; timings?: Timings | null; timeFormat?: string }) => {
  const { waqt, city, country, timings, timeFormat = '12' } = opts;
  const info = WAQT_INFO[waqt];
  if (!info?.isPrayer) return [];
  const { start, end } = waqtRange(waqt, timings, timeFormat);

  const faqs = [
    {
      q: `When does ${info.name} start in ${city} today?`,
      a: `${info.name} prayer time in ${city}, ${country} starts at ${start} today.`,
    },
    {
      q: `When does ${info.name} end in ${city}?`,
      a: `${info.name} ends at ${end} today, just before ${info.endsAt === 'Fajr' ? 'the next Fajr' : info.endsAt} begins. It is best to pray early in its time.`,
    },
    {
      q: `How many rakats are in ${info.name} prayer?`,
      a: `${info.name} has ${info.fard} fard (obligatory) rakats. Sunnah prayers before or after it vary by school of thought.`,
    },
    {
      q: `Can ${info.name} be prayed after its time ends?`,
      a: `Prayers should be performed within their time. If ${info.name} is missed for a valid reason, it should be made up (qada) as soon as possible.`,
    },
  ];

  if (waqt === 'fajr') {
    faqs.splice(2, 0, { q: `When does Sehri end in ${city} today?`, a: `Sehri (suhoor) in ${city} must end before Fajr begins at ${start}. Many people stop eating a few minutes earlier to be safe.` });
  }
  if (waqt === 'maghrib') {
    faqs.splice(2, 0, { q: `What time is Iftar in ${city} today?`, a: `Iftar in ${city} is at ${start}, when Maghrib begins after sunset.` });
  }
  return faqs;
};
