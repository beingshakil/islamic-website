import type { Metadata } from 'next';
import Link from '@/components/LocaleLink';
import JsonLd from '@/components/seo/JsonLd';
import FaqList from '@/components/prayer/FaqList';
import IslamicCalendar, { type CalendarCountry } from '@/components/calendar/IslamicCalendar';
import { COUNTRIES } from '@/utils/countries';
import { HIJRI_MONTHS, HIJRI_MONTHS_AR, hijriOf, isoToDate, islamicDate, islamicEventsForYear } from '@/utils/hijri';
import { calendarDescription, calendarFaqs, calendarTitle, hijriYearSpan } from '@/utils/calendarContent';
import { calendarPath, islamicDatePath } from '@/utils/routes';
import { DEFAULT_LOCALE, hasLocale, LOCALES, localizePath } from '@/utils/i18n';
import { pageMetadata } from '@/utils/seo';
import { breadcrumbSchema, faqSchema, graph, webPageSchema } from '@/utils/schema';

// /{lang}/calendar — Islamic (Hijri) calendar. Computed on the server, no API call.
export const revalidate = 300;

// Reference calendar for the page heading and key-dates table.
const BASE_COUNTRY = 'Saudi Arabia';
const BASE_TZ = 'Asia/Riyadh';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const today = islamicDate(BASE_TZ);
  return pageMetadata({
    lang,
    path: calendarPath(),
    title: calendarTitle(today.year),
    description: calendarDescription(today.year, today),
    absoluteTitle: true,
  });
}

export default async function CalendarPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const L = (p: string) => localizePath(locale, p);

  const today = islamicDate(BASE_TZ);

  // Sync Today's Hijri display with backend /api/calendar/today when available
  let apiToday: { hijri?: string; hijriArabic?: string; weekday?: string; holidays?: string[] } | null = null;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (apiUrl) {
    try {
      const res = await fetch(`${apiUrl}/calendar/today?country=${encodeURIComponent(BASE_COUNTRY)}`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const json = await res.json();
        const hijriObj = json?.hijri && typeof json.hijri === 'object' ? json.hijri : null;
        apiToday = {
          hijri: typeof json?.hijri === 'string' ? json.hijri : (hijriObj?.formatted || json?.hijriDate),
          hijriArabic: json?.hijriArabic || hijriObj?.formattedArabic,
          weekday: json?.weekday,
          holidays: Array.isArray(json?.holidays)
            ? json.holidays
            : (Array.isArray(hijriObj?.holidays) ? hijriObj.holidays : []),
        };
      }
    } catch {
      /* fallback to local computation */
    }
  }

  const year = today.year;
  const span = hijriYearSpan(year);
  const events = islamicEventsForYear(year, today.isoDate);
  const faqs = calendarFaqs(year, today, today.isoDate);
  const path = L(calendarPath());

  const countries: CalendarCountry[] = COUNTRIES.map((c) => {
    const d = islamicDate(c.timezone, 0);
    const h = hijriOf(isoToDate(d.isoDate), c.hijriAdjust ?? 0);
    return { name: c.name, adjust: c.hijriAdjust ?? 0, todayIso: d.isoDate, todayHijri: { year: h.year, month: h.month } };
  });

  const schema = graph(
    webPageSchema({
      path,
      name: calendarTitle(year),
      description: calendarDescription(year, today),
      inLanguage: LOCALES[locale].hreflang,
      dateModified: today.isoDate,
    }),
    breadcrumbSchema([
      { name: 'Home', path: L('/') },
      { name: 'Islamic Calendar', path },
    ]),
    faqSchema(faqs),
  );

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-24 transition-colors duration-300">
      <JsonLd data={schema} />

      {/* 1. HEADER */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50/70 via-white to-white dark:from-[#0E1E19] dark:via-[#0D1412] dark:to-[#0B0F0E] pt-10 sm:pt-14 pb-16 sm:pb-20 text-center border-b border-gray-100 dark:border-white/[0.06]">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full text-primary-700 dark:text-emerald-300 opacity-[0.035] dark:opacity-[0.045] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="cal-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M32 4 L60 32 L32 60 L4 32 Z" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="32" cy="32" r="6" fill="none" stroke="currentColor" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#cal-grid)" />
        </svg>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-xs sm:text-sm text-charcoal dark:text-[#9CAE9E] mb-5">
            <Link href="/" className="text-gray-400 hover:text-primary-600 dark:hover:text-emerald-300 transition-colors" aria-label="Home">
              <i className="fa-solid fa-house text-xs"></i>
            </Link>
            <i className="fa-solid fa-chevron-right text-[9px] text-gray-400" aria-hidden="true"></i>
            <span aria-current="page" className="dark:text-[#F0F4F2] font-semibold">Islamic Calendar</span>
          </nav>

          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/70 border border-primary-100 dark:border-emerald-500/20 text-xs font-bold uppercase tracking-[0.18em] text-primary-700 dark:text-emerald-300 mb-4">
            <i className="fa-regular fa-moon text-[11px]"></i> {year} AH · Hijri Calendar
          </span>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight leading-tight">
            Islamic Calendar {year} AH
          </h1>
          <p className="mt-4 text-sm sm:text-base md:text-lg text-softgray dark:text-[#9CAE9E] max-w-2xl mx-auto">
            Hijri calendar for {span.startYear}–{span.endYear} with Gregorian dates for every day, plus Ramadan, Eid and other important Islamic dates.
          </p>

          <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm md:text-base bg-white/95 dark:bg-[#121816]/95 backdrop-blur-md border border-gray-200/80 dark:border-white/[0.08] rounded-full px-5 sm:px-6 py-2.5 shadow-sm">
            <span className="font-semibold text-charcoal dark:text-[#F0F4F2]">Today:</span>
            <span className="font-bold text-primary-700 dark:text-emerald-300">{apiToday?.hijri || `${today.hijri} AH`}</span>
            <span className="text-gray-300 dark:text-white/15" aria-hidden="true">|</span>
            <time dateTime={today.isoDate} className="text-charcoal dark:text-[#9CAE9E]">{apiToday?.weekday || today.weekday}, {today.gregorianLong}</time>
            <span className="text-gray-300 dark:text-white/15" aria-hidden="true">|</span>
            <span lang="ar" dir="rtl" className="font-arabic text-base sm:text-lg text-charcoal/80 dark:text-[#F0F4F2]">{apiToday?.hijriArabic || today.hijriArabic}</span>
          </div>
        </div>
      </section>

      {/* 2. MONTHLY CALENDAR */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20" aria-label="Hijri month calendar">
        <IslamicCalendar countries={countries} initialCountry={BASE_COUNTRY} />
        <p className="mt-3 text-xs text-softgray dark:text-gray-500 text-center">
          Based on the Umm al-Qura calendar. Islamic months begin with the sighting of the new moon, so dates can differ by a day locally.
          Choose your country under &ldquo;Moon sighting&rdquo; to adjust.
        </p>
      </section>

      {/* 3. KEY DATES */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <h2 className="text-2xl md:text-3xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight text-center mb-2">
          Important Islamic Dates {year} AH ({span.startYear}–{span.endYear})
        </h2>
        <p className="text-center text-softgray dark:text-[#9CAE9E] mb-8">Ramadan, Eid al-Fitr, Eid al-Adha and other key days with their expected Gregorian dates.</p>

        <div className="overflow-x-auto bg-white dark:bg-[#121816] rounded-2xl border border-gray-100 dark:border-white/[0.08]">
          <table className="w-full text-left text-sm md:text-base">
            <thead className="bg-primary-50/60 dark:bg-[#17201D] text-charcoal dark:text-[#F0F4F2]">
              <tr>
                <th scope="col" className="px-5 py-4 font-bold">Event</th>
                <th scope="col" className="px-5 py-4 font-bold">Hijri Date</th>
                <th scope="col" className="px-5 py-4 font-bold">Gregorian Date (expected)</th>
                <th scope="col" className="px-5 py-4 font-bold text-right">Days Left</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/[0.06]">
              {events.map((e) => (
                <tr key={e.name} className={e.daysLeft < 0 ? 'text-softgray dark:text-[#61736A]' : 'text-charcoal dark:text-[#F0F4F2]'}>
                  <th scope="row" className="px-5 py-4 font-semibold">{e.name}</th>
                  <td className="px-5 py-4 whitespace-nowrap">{e.hijri}</td>
                  <td className="px-5 py-4 whitespace-nowrap"><time dateTime={e.iso}>{e.gregorian}</time></td>
                  <td className="px-5 py-4 text-right whitespace-nowrap tabular-nums">
                    {e.daysLeft > 0 ? <span className="font-bold text-primary-700 dark:text-emerald-400">{e.daysLeft} days</span> : e.daysLeft === 0 ? <span className="font-bold text-accent">Today</span> : 'Passed'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. MONTHS OF THE ISLAMIC YEAR */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <h2 className="text-2xl md:text-3xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight text-center mb-8">
          The 12 Months of the Islamic Calendar
        </h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {HIJRI_MONTHS.map((m, i) => {
            const isCur = i + 1 === today.month;
            return (
              <li key={m} className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 transition-colors ${isCur ? 'bg-primary-50/90 dark:bg-emerald-950/50 border-primary-300 dark:border-emerald-500/40' : 'bg-white dark:bg-[#121816] border-gray-100 dark:border-white/[0.08]'}`}>
                <span className="flex items-center gap-3 min-w-0">
                  <span className={`w-8 h-8 shrink-0 rounded-xl text-sm font-bold flex items-center justify-center tabular-nums ${isCur ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]' : 'bg-primary-50 dark:bg-[#17201D] text-primary-700 dark:text-emerald-300'}`}>
                    {i + 1}
                  </span>
                  <span className="font-semibold text-charcoal dark:text-[#F0F4F2] text-sm sm:text-base truncate">{m}</span>
                </span>
                <span dir="rtl" lang="ar" className="font-arabic text-base text-softgray dark:text-[#9CAE9E] shrink-0">
                  {HIJRI_MONTHS_AR[i]}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 5. ISLAMIC DATE BY COUNTRY (internal links) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <h2 className="text-2xl md:text-3xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight text-center mb-8">
          Islamic Date Today by Country
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {COUNTRIES.map((c) => {
            const d = islamicDate(c.timezone, c.hijriAdjust);
            return (
              <li key={c.name}>
                <Link
                  href={islamicDatePath(c.name)}
                  className="flex items-center justify-between gap-3 h-full bg-white dark:bg-[#121816] border border-gray-100 dark:border-white/[0.08] rounded-xl px-5 py-4 hover:border-primary-300 dark:hover:border-emerald-400/35 dark:hover:bg-[#17201D] transition-colors group"
                >
                  <span className="font-medium text-charcoal dark:text-[#F0F4F2] group-hover:text-primary-700 dark:group-hover:text-emerald-300">Islamic date {c.name}</span>
                  <span className="text-sm text-softgray dark:text-[#9CAE9E] shrink-0">{d.day} {d.monthName.split(' ')[0]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 6. FAQ */}
      <FaqList heading="Islamic Calendar: FAQs" faqs={faqs} />
    </div>
  );
}
