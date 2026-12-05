"use client";
import { useState } from 'react';
import { useMinutesNow } from '@/utils/useMinutesNow';
import RichText from '@/components/prayer/RichText';
import FaqAccordion from '@/components/prayer/FaqAccordion';
import { citySummary, currentWaqt, type Timings } from '@/utils/prayerContent';

interface CityPrayerInsightsProps {
  city: string;
  country: string;
  timings?: Timings | null;
  timeFormat: string;
  methodId: string;
  faqs: { q: string; a: string }[];
  /** IANA zone of the city, used for "the current prayer is ...". */
  timezone?: string;
  location?: { latitude: number; longitude: number } | null;
  /** "December 5, 2026" */
  date?: string;
  /** "24 Jumada al-Thani 1448" */
  hijri?: string;
}

export default function CityPrayerInsights({ city, country, timings, timeFormat, methodId, faqs, timezone, location, date, hijri }: CityPrayerInsightsProps) {
  const [expanded, setExpanded] = useState(false);
  const now = useMinutesNow(timezone);
  const paragraphs = citySummary({
    city, country, timings, timeFormat, methodId, date, hijri, timezone, location,
    current: now == null ? null : currentWaqt(timings, now),
  });

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
      {/* FAQs (native <details>: answers stay in the HTML while collapsed) */}
      <div>
        <h2 id="city-faq-heading" className="flex items-center justify-center gap-3 text-2xl md:text-3xl font-bold text-charcoal dark:text-white tracking-tight mb-8">
          <i className="fa-regular fa-comment-dots text-primary-600 dark:text-primary-400" aria-hidden="true"></i>
          Frequently Asked Questions
        </h2>
        <FaqAccordion faqs={faqs} />
      </div>

      {/* Today's summary (full text is in the HTML; "See More" only lifts the height cap) */}
      <div>
        <h2 className="text-2xl md:text-3xl font-bold text-charcoal dark:text-white tracking-tight text-center mb-8">
          Today&apos;s Islamic Prayer Times in {city}
        </h2>
        <div className="bg-white dark:bg-[#0A2B20] border border-gray-100 dark:border-primary-800/50 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.03)] px-6 py-8">
          <div id="city-summary" className={`relative overflow-hidden transition-[max-height] duration-300 ${expanded ? 'max-h-[2000px]' : 'max-h-[22rem]'}`}>
            <div className="space-y-4 text-base text-charcoal dark:text-gray-300 leading-relaxed text-justify">
              {paragraphs.map((p, i) => (
                <p key={i}><RichText text={p} /></p>
              ))}
            </div>
            {!expanded && (
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white dark:from-[#0A2B20] to-transparent pointer-events-none" aria-hidden="true"></div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            aria-controls="city-summary"
            className="mt-4 text-sm font-semibold text-primary-600 dark:text-primary-400 hover:underline"
          >
            {expanded ? 'See Less' : 'See More'}
          </button>
        </div>
      </div>
    </section>
  );
}
