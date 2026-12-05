import type { Metadata } from 'next';
import { cache, Fragment } from 'react';
import { notFound } from 'next/navigation';
import Link from '@/components/LocaleLink';
import JsonLd from '@/components/seo/JsonLd';
import FaqAccordion from '@/components/prayer/FaqAccordion';
import RichText from '@/components/prayer/RichText';
import { DuaCard } from '@/components/ramadan/TextCard';
import RamadanCityHero from '@/components/ramadan/RamadanCityHero';
import CalendarActions from '@/components/ramadan/CalendarActions';
import { COUNTRIES, findListedCity, gmtOffset, majorCities } from '@/utils/countries';
import { formatCoords, geocodeCity, getCityLocation, qiblaFrom } from '@/utils/geo';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { CALCULATION_METHODS } from '@/utils/prayerContent';
import { getMonthlyPrayerTimes, getPrayerTimes } from '@/utils/prayerServer';
import { ramadanCycle } from '@/utils/ramadan';
import { buildRamadanRows, fastingMinutes, longDuration, ramadanMonths, tenDaySummaries } from '@/utils/ramadanCity';
import {
  IFTAR_DUA_SHORT, LAYLATUL_QADR_DUA, MOON_SIGHTING_DUA, SEHRI_NIYYAH,
  ramadanCityDescription, ramadanCityFaqs, ramadanCitySummary, ramadanCityTitle,
} from '@/utils/ramadanContent';
import { cityPrayerTimesPath, countryPath, fromSlug, parseRamadanCitySlug, ramadanCityPath, ramadanPath, toSlug } from '@/utils/routes';
import { breadcrumbSchema, cityPlaceSchema, faqSchema, graph, webPageSchema } from '@/utils/schema';
import { pageMetadata } from '@/utils/seo';
import { DEFAULT_METHOD } from '@/utils/site';
import { formatTime } from '@/utils/time';

// /{lang}/ramadan/iftar-sehri-time-{city}
// Today's sehri & iftar with a live countdown, the full Ramadan calendar, duas, other cities
// in the country and FAQs. The URL has no country: listed cities map to theirs
// (utils/countries.ts), any other city is geocoded. Re-rendered hourly.
export const revalidate = 3600;

type Params = Promise<{ lang: string; slug: string }>;

const METHOD_NAME = CALCULATION_METHODS[DEFAULT_METHOD.method];
const f = (t?: string) => (t ? formatTime(t.slice(0, 5), '12') : '--:--');

/** City, country and coordinates for a slug; shared by metadata and page (de-duplicated per request). */
const resolveCity = cache(async (slug: string) => {
  const citySlug = parseRamadanCitySlug(slug);
  if (!citySlug) return null;
  const listed = findListedCity(citySlug);
  if (listed) return { ...listed, citySlug, location: await getCityLocation(listed.city, listed.country) };
  const g = await geocodeCity(fromSlug(citySlug));
  if (!g) return null;
  return { city: g.name, country: g.country, citySlug, location: g };
});

const loadPage = cache(async (slug: string) => {
  const place = await resolveCity(slug);
  if (!place) return null;
  const { city, country, citySlug, location } = place;
  const countryInfo = COUNTRIES.find((c) => c.name.toLowerCase() === country.toLowerCase());

  const today = await getPrayerTimes(city, country, location);
  const timezone = location?.timezone || countryInfo?.timezone || today?.timezone || 'UTC';
  const adjust = countryInfo?.hijriAdjust ?? 0;
  const cycle = ramadanCycle(timezone, adjust);
  if (!cycle) return null;

  const others = majorCities(country).filter((c) => toSlug(c) !== citySlug).slice(0, 9);
  const [months, otherTimes] = await Promise.all([
    Promise.all(ramadanMonths(cycle).map((m) => getMonthlyPrayerTimes(city, country, m.year, m.month, location))),
    Promise.all(others.map((c) => getPrayerTimes(c, country))),
  ]);

  return {
    city, country, location, timezone, adjust, cycle, today,
    rows: buildRamadanRows(cycle, months),
    others: others.map((name, i) => ({ name, timings: otherTimes[i]?.timings })).filter((o) => o.timings),
  };
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  const d = await loadPage(slug);
  if (!d) return {};
  return pageMetadata({
    lang,
    path: ramadanCityPath(d.city),
    title: ramadanCityTitle(d.city, d.cycle.year),
    description: ramadanCityDescription(d.city, d.country, d.cycle.year, d.today ? f(d.today.timings.Fajr) : undefined, d.today ? f(d.today.timings.Maghrib) : undefined),
    absoluteTitle: true,
  });
}

export default async function RamadanCityPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const d = await loadPage(slug);
  if (!d) notFound();

  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);
  const { city, country, location, timezone, cycle, today, rows, others } = d;
  const tm = today?.timings;

  const sehri = f(tm?.Fajr);
  const iftar = f(tm?.Maghrib);
  const times = { fajr: f(tm?.Fajr), dhuhr: f(tm?.Dhuhr), asr: f(tm?.Asr), maghrib: f(tm?.Maghrib), isha: f(tm?.Isha) };
  const fastToday = longDuration(fastingMinutes(tm?.Fajr, tm?.Maghrib));
  const values = { city, country, cycle, sehri, iftar, times, fastToday, methodName: METHOD_NAME };
  const faqs = ramadanCityFaqs(values);

  const last = rows[rows.length - 1];
  const summary = ramadanCitySummary({
    ...values,
    fastingDays: rows.length || Math.round((Date.parse(cycle.eid.iso) - Date.parse(cycle.firstFast.iso)) / 86_400_000),
    lastFast: last ? new Date(`${last.iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : undefined,
    timezone,
    utcOffset: gmtOffset(timezone).replace('GMT', 'UTC'),
    coords: location ? formatCoords(location.latitude, location.longitude) : undefined,
    qibla: location ? qiblaFrom(location.latitude, location.longitude) : null,
  });
  const blocks = tenDaySummaries(rows);
  const csv = [
    ['Ramadan', 'Date', 'Day', 'Sehri ends (Fajr)', 'Dhuhr', 'Asr', 'Iftar (Maghrib)', 'Isha'],
    ...rows.map((r) => [String(r.n), r.iso, r.weekday, f(r.fajr), f(r.dhuhr), f(r.asr), f(r.maghrib), f(r.isha)]),
  ];
  const monthsLabel = rows.length
    ? [...new Set(rows.map((r) => new Date(`${r.iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })))].join(' – ') + ` ${cycle.year}`
    : '';
  const tiftar = tm?.Maghrib;
  const diff = (other?: string) => {
    if (!other || !tiftar) return null;
    const m = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
    return m(other) - m(tiftar);
  };

  const path = L(ramadanCityPath(city));
  const schema = graph(
    webPageSchema({
      path,
      name: ramadanCityTitle(city, cycle.year),
      description: ramadanCityDescription(city, country, cycle.year, tm ? sehri : undefined, tm ? iftar : undefined),
      inLanguage: LOCALES[locale].hreflang,
      dateModified: cycle.todayIso,
      about: cityPlaceSchema(city, country),
    }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: 'Ramadan', path: L(ramadanPath()) },
      { name: `Sehri & Iftar Time ${city}`, path },
    ]),
    faqSchema(faqs),
  );

  const section = 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8';
  const h2 = 'text-2xl md:text-3xl font-bold text-charcoal dark:text-white tracking-tight';
  const card = 'bg-white dark:bg-[#0A2B20] rounded-2xl border border-gray-100 dark:border-primary-800/50 shadow-[0_4px_20px_rgb(0,0,0,0.04)]';
  const th = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-softgray dark:text-gray-400';

  return (
    <div className="bg-background dark:bg-[#061C14] min-h-screen pb-20 transition-colors duration-300">
      <JsonLd data={schema} />

      {/* 1. HERO */}
      <section className="bg-primary-50/80 dark:bg-[#0A2B20]/60 pt-10 pb-14 border-b border-primary-100/60 dark:border-primary-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-center gap-2 text-sm text-softgray dark:text-gray-400 font-medium mb-4">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-primary-300">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] text-primary-300 dark:text-primary-600" aria-hidden="true"></i>
            <Link href={ramadanPath()} className="hover:text-primary-700 dark:hover:text-primary-300">Ramadan</Link>
            <i className="fa-solid fa-chevron-right text-[10px] text-primary-300 dark:text-primary-600" aria-hidden="true"></i>
            {COUNTRIES.some((c) => c.name === country)
              ? <Link href={countryPath(country)} className="hover:text-primary-700 dark:hover:text-primary-300">{country}</Link>
              : <span>{country}</span>}
            <i className="fa-solid fa-chevron-right text-[10px] text-primary-300 dark:text-primary-600" aria-hidden="true"></i>
            <span className="text-primary-700 dark:text-primary-300 font-semibold">{city}</span>
          </nav>

          <h1 className="text-3xl md:text-5xl font-bold text-charcoal dark:text-white tracking-tight leading-tight">
            <i className="fa-solid fa-moon text-accent text-2xl md:text-4xl mr-3 align-middle" aria-hidden="true"></i>
            Today Sehri &amp; Iftar Time {city}
          </h1>
          <RamadanCityHero
            city={city}
            country={country}
            timezone={timezone}
            adjust={d.adjust}
            coords={location ? { latitude: location.latitude, longitude: location.longitude } : null}
            todayIso={cycle.todayIso}
            todayTimings={tm ?? null}
          />
          <Link href={cityPrayerTimesPath(country, city)} className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 px-6 py-3 rounded-full transition-colors">
            <i className="fa-regular fa-clock" aria-hidden="true"></i> Prayer Times {city}
          </Link>
        </div>
      </section>

      {/* 2. RAMADAN CALENDAR */}
      <section className={`${section} pt-16`}>
        <div className="text-center">
          <h2 className={h2}>{city} Ramadan Calendar {cycle.year}</h2>
          {monthsLabel && <p className="mt-2 text-sm text-softgray dark:text-gray-400">{monthsLabel}</p>}
          <div className="mt-4">
            <CalendarActions title={`${city} Ramadan Calendar ${cycle.year}`} filename={`ramadan-${cycle.year}-${toSlug(city)}.csv`} rows={csv} />
          </div>
        </div>

        {rows.length ? (
          <>
            <div className={`${card} mt-8 overflow-x-auto`}>
              <table className="w-full min-w-[720px] text-sm">
                <caption className="sr-only">Sehri and iftar time in {city} for every day of Ramadan {cycle.year}</caption>
                <thead className="bg-gray-50/80 dark:bg-[#061C14] border-b border-gray-100 dark:border-primary-800/50">
                  <tr>
                    <th scope="col" className={th}><i className="fa-solid fa-moon" aria-hidden="true"></i><span className="sr-only">Ramadan day</span></th>
                    <th scope="col" className={th}>Date</th>
                    <th scope="col" className={`${th} text-primary-700 dark:text-primary-300`}>Sehri</th>
                    <th scope="col" className={th}>Dhuhr</th>
                    <th scope="col" className={th}>Asr</th>
                    <th scope="col" className={`${th} text-primary-700 dark:text-primary-300`}>Iftar</th>
                    <th scope="col" className={th}>Isha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-primary-800/50">
                  {rows.map((r) => {
                    const isToday = r.iso === cycle.todayIso;
                    return (
                      <Fragment key={r.iso}>
                        {(r.n === 11 || r.n === 21) && (
                          <tr className="bg-primary-50/70 dark:bg-primary-900/20">
                            <th scope="rowgroup" colSpan={7} className="px-4 py-2.5 text-center text-sm font-semibold text-primary-700 dark:text-primary-300">
                              {r.n === 11 ? '2nd 10 Days' : '3rd 10 Days'}
                            </th>
                          </tr>
                        )}
                        <tr className={isToday ? 'bg-accent/15' : 'hover:bg-gray-50/60 dark:hover:bg-primary-900/10'}>
                          <td className="px-4 py-3 font-semibold text-softgray tabular-nums">{String(r.n).padStart(2, '0')}</td>
                          <td className="px-4 py-3 text-charcoal dark:text-gray-200 whitespace-nowrap">
                            <time dateTime={r.iso}>{r.label}</time> <span className="text-softgray text-xs">{r.weekday}</span>
                            {isToday && <span className="ml-2 text-[10px] font-bold uppercase bg-accent text-primary-900 px-1.5 py-0.5 rounded">Today</span>}
                          </td>
                          <td className="px-4 py-3 font-semibold text-primary-700 dark:text-primary-300 tabular-nums whitespace-nowrap">{f(r.fajr)}</td>
                          <td className="px-4 py-3 text-charcoal dark:text-gray-300 tabular-nums whitespace-nowrap">{f(r.dhuhr)}</td>
                          <td className="px-4 py-3 text-charcoal dark:text-gray-300 tabular-nums whitespace-nowrap">{f(r.asr)}</td>
                          <td className="px-4 py-3 font-semibold text-primary-700 dark:text-primary-300 tabular-nums whitespace-nowrap">{f(r.maghrib)}</td>
                          <td className="px-4 py-3 text-charcoal dark:text-gray-300 tabular-nums whitespace-nowrap">{f(r.isha)}</td>
                        </tr>
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs text-softgray dark:text-gray-400 text-center max-w-3xl mx-auto leading-relaxed">
              <i className="fa-solid fa-thumbtack text-accent mr-1" aria-hidden="true"></i>
              Sehri ends at Fajr and iftar is at Maghrib. To be safe, finish sehri a few minutes earlier. Times may differ by 1–2 minutes depending on your exact location.
              Dates are estimated; the local moon-sighting announcement determines the final date.
            </p>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
              {blocks.map((b) => (
                <div key={b.title} className={`${card} p-5 text-sm`}>
                  <p className="flex justify-between font-semibold text-charcoal dark:text-white">
                    {b.title} <span className="text-xs font-medium text-softgray">{b.dates}</span>
                  </p>
                  <dl className="mt-3 divide-y divide-gray-100 dark:divide-primary-800/50">
                    {[['Sehri', b.sehri], ['Iftar', b.iftar], ['Duration', b.duration]].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 py-2">
                        <dt className="text-softgray dark:text-gray-400">{k}</dt>
                        <dd className="text-right text-charcoal dark:text-gray-200 font-medium">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className={`${card} mt-8 px-6 py-10 text-center text-softgray`}>
            The Ramadan {cycle.year} calendar for {city} could not be loaded right now. Please try again in a little while.
          </p>
        )}
      </section>

      {/* 3. DUAS */}
      <section className={`${section} pt-16`}>
        <h2 className={h2}>Dua for Ramadan</h2>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <DuaCard text={SEHRI_NIYYAH} icon="fa-solid fa-sun" />
          <DuaCard text={IFTAR_DUA_SHORT} icon="fa-solid fa-moon" />
          <DuaCard text={{ ...LAYLATUL_QADR_DUA, label: 'Dua for Laylatul Qadr' }} icon="fa-solid fa-star-and-crescent" />
          <DuaCard text={MOON_SIGHTING_DUA} icon="fa-regular fa-moon" />
        </div>
      </section>

      {/* 4. OTHER CITIES IN THE COUNTRY */}
      {others.length > 0 && (
        <section className={`${section} pt-16`}>
          <div className="text-center">
            <h2 className={h2}>Sehri Iftar Time {country}</h2>
            <p className="mt-2 text-softgray dark:text-gray-400">Today Sehri &amp; Iftar Time in {country}</p>
          </div>
          <ul className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {others.map((o) => {
              const delta = diff(o.timings?.Maghrib);
              return (
                <li key={o.name}>
                  <Link href={ramadanCityPath(o.name)} className={`${card} flex items-start gap-3 px-4 py-4 hover:border-primary-300 dark:hover:border-primary-600 transition-colors group`}>
                    <span className="w-9 h-9 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                      <i className="fa-solid fa-location-dot text-sm" aria-hidden="true"></i>
                    </span>
                    <span className="text-sm">
                      <span className="block font-semibold text-charcoal dark:text-white group-hover:text-primary-700 dark:group-hover:text-primary-300">{o.name} Sehri Iftar Time</span>
                      <span className="block text-softgray dark:text-gray-400">Sehri {f(o.timings?.Fajr)} · Iftar {f(o.timings?.Maghrib)}</span>
                      {delta != null && (
                        <span className="block text-xs text-softgray/80 dark:text-gray-500">
                          ({city} {delta === 0 ? 'same time' : `${delta > 0 ? '+' : '−'}${Math.abs(delta)} min`})
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-softgray dark:text-gray-400 text-center">
            <i className="fa-solid fa-thumbtack text-accent mr-1" aria-hidden="true"></i>
            The brackets show how many minutes earlier (−) or later (+) iftar is in that city than in {city}.{' '}
            <Link href={`${ramadanPath()}#ramadan-countries`} className="text-primary-600 dark:text-primary-400 font-semibold hover:underline">
              Ramadan start date by country <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true"></i>
            </Link>
          </p>
        </section>
      )}

      {/* 5. FAQ + TIMETABLE SUMMARY */}
      <section className={`${section} pt-16 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start`}>
        <div>
          <h2 className={`${h2} flex items-center gap-3`}>
            <i className="fa-regular fa-comment-dots text-primary-600 dark:text-primary-400" aria-hidden="true"></i>
            Frequently Asked Questions
          </h2>
          <div className="mt-6"><FaqAccordion faqs={faqs} openFirst /></div>
        </div>
        <div>
          <h2 className={h2}>{city} Ramadan Timetable {cycle.year}</h2>
          <div className={`${card} mt-6 px-6 py-7 space-y-4 text-base text-charcoal dark:text-gray-300 leading-relaxed`}>
            {summary.map((p, i) => <p key={i}><RichText text={p} /></p>)}
          </div>
        </div>
      </section>
    </div>
  );
}
