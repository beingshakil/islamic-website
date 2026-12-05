// Copy for /{lang}/ramadan. Shared by server (metadata + JSON-LD) and client (visible text).
// Per-place values are marked **bold** (rendered by RichText, stripped by faqSchema).
import type { RamadanCycle, RamadanDate } from '@/utils/ramadan';

export const ramadanTitle = (year: number) => `Ramadan ${year}: Start Date, Countdown, Sehri & Iftar Times`;

/** Same for every visitor: the range of expected first fasts across countries. */
export const ramadanDescription = (c: RamadanCycle, earliest: RamadanDate, latest: RamadanDate) => {
  const start = earliest.iso === latest.iso ? earliest.gregorian : `${earliest.gregorian.replace(/, \d{4}$/, '')} or ${latest.gregorian}`;
  return c.dayOfRamadan
    ? `Ramadan ${c.year} (${c.hijriYear} AH) is underway. Eid ul-Fitr countdown, today's sehri & iftar times, start date by country, Laylatul Qadr nights and iftar dua.`
    : `Ramadan ${c.year} (${c.hijriYear} AH) is expected to begin on ${start}, depending on moon sighting. Countdown, sehri & iftar times, start date by country and key dates.`;
};

export interface SacredText {
  label: string;
  arabic: string;
  translation: string;
  source: string;
  grade?: string;
}

export const IFTAR_DUA: SacredText = {
  label: 'Dua',
  arabic: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ',
  translation: 'The thirst is gone, the veins are moistened and the reward is confirmed, if Allah wills.',
  source: 'Sunan Abu Dawud 2357',
  grade: 'Hasan',
};

export const FASTING_VERSE: SacredText = {
  label: 'Quran',
  arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِنْ قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ',
  translation: 'O you who believe, fasting is prescribed for you as it was prescribed for those before you, so that you may become mindful of Allah.',
  source: 'Surah Al-Baqarah 2:183',
};

export const RAMADAN_HADITH: SacredText[] = [
  {
    label: 'Hadith',
    arabic: 'مَنْ صَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ',
    translation: 'Whoever fasts Ramadan out of faith and seeking reward, his previous sins will be forgiven.',
    source: 'Sahih al-Bukhari 38',
    grade: 'Sahih',
  },
  {
    label: 'Hadith',
    arabic: 'إِذَا دَخَلَ شَهْرُ رَمَضَانَ فُتِّحَتْ أَبْوَابُ السَّمَاءِ وَغُلِّقَتْ أَبْوَابُ جَهَنَّمَ وَسُلْسِلَتِ الشَّيَاطِينُ',
    translation: 'When the month of Ramadan begins, the gates of heaven are opened, the gates of Hell are closed and the devils are chained.',
    source: 'Sahih al-Bukhari 1899',
    grade: 'Sahih',
  },
];

export const LAYLATUL_QADR_HADITH: SacredText = {
  label: 'Hadith',
  arabic: 'تَحَرَّوْا لَيْلَةَ الْقَدْرِ فِي الْوِتْرِ مِنَ الْعَشْرِ الْأَوَاخِرِ مِنْ رَمَضَانَ',
  translation: 'Seek Laylatul Qadr in the odd nights of the last ten nights of Ramadan.',
  source: 'Sahih al-Bukhari 2017',
  grade: 'Sahih',
};

export const LAYLATUL_QADR_DUA: SacredText = {
  label: 'Dua',
  arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
  translation: 'O Allah, You are Pardoning and You love to pardon, so pardon me.',
  source: "Jami' at-Tirmidhi 3513",
  grade: 'Sahih',
};

export const ramadanFaqs = (opts: { cycle: RamadanCycle; city: string; country: string; sehri: string; iftar: string }) => {
  const { cycle: c, city, country, sehri, iftar } = opts;
  return [
    {
      q: `When does Ramadan ${c.year} begin?`,
      a: c.dayOfRamadan
        ? `Ramadan ${c.hijriYear} AH is underway: today is day **${c.dayOfRamadan}** of Ramadan in **${country}**, and Eid ul-Fitr is expected on **${c.eid.gregorian}**. The countdown and country list are estimates from the Islamic calendar; follow the announcement of the moon-sighting authority in your country.`
        : `Ramadan ${c.hijriYear} AH is expected to begin with the first fast on **${c.firstFast.gregorianWeekday}** in **${country}**. The countdown and country list are estimates from the Islamic calendar. Dates may change following local moon-sighting announcements, so follow the relevant authority in your country for the final announcement.`,
    },
    {
      q: 'Why does Ramadan begin on different days in different countries?',
      a: 'Ramadan begins when the new crescent moon is sighted, and countries follow different moon-sighting decisions. Some follow Saudi Arabia, others rely on a local sighting that often comes a day later, so the first fast can differ by one day between countries.',
    },
    {
      q: 'How can I find suhoor and iftar times for my city?',
      a: `Suhoor (sehri) ends at Fajr and iftar is at Maghrib. Today in **${city}**, sehri ends at **${sehri}** and iftar is at **${iftar}**. Tap your location at the top of this page to change the city, or open your city's prayer times page for the full schedule.`,
    },
    {
      q: 'Does Ramadan always last 30 days?',
      a: 'No. Ramadan lasts 29 or 30 days, like every month of the Islamic calendar. It ends when the Shawwal crescent is sighted after the 29th fast; if it is not seen, Ramadan completes 30 days and Eid ul-Fitr follows.',
    },
    {
      q: "What do today's suhoor and iftar times mean before Ramadan?",
      a: "They are today's calculated fasting times: sehri ends at Fajr and iftar is at Maghrib. They are useful for voluntary (nafl) fasts such as Mondays and Thursdays, but they are not the upcoming Ramadan timetable, because Fajr and Maghrib shift a little every day.",
    },
    {
      q: 'Is the 27th night definitely Laylatul Qadr?',
      a: 'No. The Prophet ﷺ said to seek Laylatul Qadr in the odd nights of the last ten nights of Ramadan (Sahih al-Bukhari 2017). The 27th night is widely hoped for, but it is not a confirmed date, so worship on all of the last ten nights.',
    },
  ];
};

// ---------- City page (/ramadan/iftar-sehri-time-{city}) ----------

export const ramadanCityTitle = (city: string, year: number) => `Sehri & Iftar Time ${city} Today – Ramadan ${year} Calendar`;

export const ramadanCityDescription = (city: string, country: string, year: number, sehri?: string, iftar?: string) =>
  sehri && iftar
    ? `Today's sehri time in ${city} ends at ${sehri} and iftar is at ${iftar}. Ramadan ${year} calendar for ${city}, ${country} with sehri & iftar for every fasting day.`
    : `Sehri & iftar time in ${city}, ${country} today, with a live iftar countdown and the full Ramadan ${year} calendar for every fasting day.`;

export const SEHRI_NIYYAH: SacredText = {
  label: 'Dua for Sehri',
  arabic: 'وَبِصَوْمِ غَدٍ نَّوَيْتُ مِنْ شَهْرِ رَمَضَانَ',
  translation: 'I intend to keep the fast for tomorrow in the month of Ramadan.',
  source: 'Intention (niyyah), commonly recited; the intention in the heart is enough',
};

export const IFTAR_DUA_SHORT: SacredText = {
  label: 'Dua for Iftar',
  arabic: 'اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ',
  translation: 'O Allah, for You I fasted and with Your provision I break my fast.',
  source: 'Sunan Abu Dawud 2358',
  grade: "Da'if",
};

export const MOON_SIGHTING_DUA: SacredText = {
  label: 'Dua after Seeing the Crescent Moon',
  arabic: 'اللَّهُمَّ أَهِلَّهُ عَلَيْنَا بِالْيُمْنِ وَالْإِيمَانِ وَالسَّلَامَةِ وَالْإِسْلَامِ رَبِّي وَرَبُّكَ اللَّهُ',
  translation: 'O Allah, bring it over us with blessing and faith, and security and Islam. My Lord and your Lord is Allah.',
  source: "Jami' at-Tirmidhi 3451",
};

interface CityPageValues {
  city: string;
  country: string;
  cycle: RamadanCycle;
  /** Today's times, formatted ("5:06 AM"), or "--:--". */
  sehri: string;
  iftar: string;
  times: { fajr: string; dhuhr: string; asr: string; maghrib: string; isha: string };
  /** "12 hours 5 minutes" */
  fastToday: string;
  methodName: string;
}

export const ramadanCityFaqs = (v: CityPageValues) => {
  const { city, cycle: c, sehri, iftar, times: t } = v;
  return [
    {
      q: `What is today's iftar time in ${city}?`,
      a: `According to the ${v.methodName} method, today's iftar time in **${city}** is at **${iftar}** (Maghrib). Time may vary by 1–2 minutes depending on your local area.`,
    },
    {
      q: `What is today's Sehri time in ${city}?`,
      a: `Today's sehri in **${city}** ends at **${sehri}**, when Fajr begins. Finish eating a few minutes earlier to be safe.`,
    },
    {
      q: 'What is the niyyat (intention) for fasting in Ramadan?',
      a: `The intention for fasting is made in the heart before Fajr. Many people also say: "Wa bi-sawmi ghadin nawaytu min shahri Ramadan" (I intend to keep the fast for tomorrow in the month of Ramadan). Saying it aloud is not required.`,
    },
    {
      q: `What are the 5 prayer times for ${city}?`,
      a: `Today's prayer times in **${city}** are Fajr **${t.fajr}**, Dhuhr **${t.dhuhr}**, Asr **${t.asr}**, Maghrib **${t.maghrib}**, and Isha **${t.isha}**.`,
    },
    {
      q: `When will Ramadan ${c.year} start in ${city}?`,
      a: c.dayOfRamadan
        ? `Ramadan ${c.year} has started: today is day **${c.dayOfRamadan}** of Ramadan in **${city}**.`
        : `Ramadan ${c.year} is expected to start in **${city}** with the first fast on **${c.firstFast.gregorianWeekday}**, subject to the local moon-sighting announcement.`,
    },
    {
      q: `How long is the fasting duration in ${city} today?`,
      a: `Today's fast in **${city}** lasts **${v.fastToday}**, from sehri (Fajr, **${sehri}**) to iftar (Maghrib, **${iftar}**).`,
    },
    {
      q: `When is Eid ul-Fitr ${c.year} in ${city}?`,
      a: `Eid ul-Fitr in **${city}** is expected on **${c.eid.gregorianWeekday}** (1 Shawwal ${c.hijriYear}), depending on the sighting of the Shawwal moon.`,
    },
  ];
};

/** "Ramadan Timetable" paragraphs (bold = per-city values). */
export const ramadanCitySummary = (v: CityPageValues & {
  lastFast?: string;
  fastingDays: number;
  timezone?: string;
  utcOffset?: string;
  coords?: string;
  qibla?: { bearing: number; direction: string; distanceKm: number } | null;
}) => {
  const { city, cycle: c, times: t } = v;
  const p1 =
    `In **${city}**, Ramadan **${c.year}** is estimated to begin on **${c.firstFast.gregorian}**` +
    (v.lastFast ? ` and end on **${v.lastFast}**` : '') +
    `. This calculated calendar contains **${v.fastingDays}** fasting days; the observed month may have 29 or 30 days. ` +
    `Dates remain provisional until the local moon-sighting announcement.` +
    (v.timezone ? ` (**${v.timezone}${v.utcOffset ? `, ${v.utcOffset}` : ''}**)` : '');
  const p2 =
    `Today's fasting in **${city}** is **${v.fastToday}**. Sehri ends at **${v.sehri}** and iftar is at **${v.iftar}**. ` +
    `Today's 5 prayer times in **${city}** are Fajr **${t.fajr}**, Dhuhr **${t.dhuhr}**, Asr **${t.asr}**, Maghrib **${t.maghrib}**, and Isha **${t.isha}**.`;
  const p3 = v.coords
    ? `**${city}** is located at **${v.coords}**.` +
      (v.qibla ? ` The Qibla direction from **${city}** is **${v.qibla.bearing}°** (${v.qibla.direction}). The distance to Makkah is about **${v.qibla.distanceKm.toLocaleString('en-US')} km**.` : '') +
      ` Times are calculated with the **${v.methodName}** method.`
    : `Times are calculated with the **${v.methodName}** method.`;
  return [p1, p2, p3];
};
