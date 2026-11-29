"use client";
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Link from '@/components/LocaleLink';

export interface CountryCard {
  name: string;
  href: string;     // un-prefixed path; Link adds the language
  timezone: string; // "Asia/Dhaka"
  offset: string;   // "GMT+6"
}

const PAGE_SIZE = 20;

export default function CountryGrid({ countries }: { countries: CountryCard[] }) {
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () => (q ? countries.filter((c) => c.name.toLowerCase().includes(q) || c.timezone.toLowerCase().includes(q)) : countries),
    [countries, q]
  );
  // While searching, show every match; otherwise page through the list.
  const shown = q ? matches : matches.slice(0, visible);
  const hasMore = !q && visible < matches.length;
  const remainingCount = matches.length - visible;

  return (
    <>
      {/* Header: title left, search right */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10 sm:mb-12">
        <div>
          <span className="inline-flex items-center gap-2 text-primary-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-[0.2em] mb-3">
            <i className="fa-solid fa-earth-asia text-[11px]"></i> Global Directory
          </span>
          <h1 className="text-3xl md:text-4xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight mb-3">
            Worldwide Islamic Prayer Times
          </h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-sm sm:text-base md:text-lg">
            Find your country and get daily prayer times instantly
          </p>
        </div>

        <label className="relative w-full md:w-80 shrink-0">
          <span className="sr-only">Search Country</span>
          <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-sm text-softgray dark:text-[#61736A] pointer-events-none"></i>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search country or timezone..."
            className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-sm text-charcoal dark:text-[#F0F4F2] placeholder:text-softgray dark:placeholder:text-[#61736A] focus:outline-none focus:border-primary-400 dark:focus:border-emerald-400/50 focus:ring-4 focus:ring-primary-500/10 transition-all shadow-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-softgray hover:text-charcoal dark:text-[#9CAE9E] dark:hover:text-white transition-colors"
            >
              <i className="fa-solid fa-circle-xmark text-sm"></i>
            </button>
          )}
        </label>
      </div>

      {/* Country cards */}
      {shown.length > 0 ? (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {shown.map((c, idx) => (
            <motion.li
              key={c.href}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.02, 0.25), duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                href={c.href}
                className="flex items-center justify-between gap-3 h-full bg-white dark:bg-[#121816] border border-gray-100 dark:border-white/[0.08] rounded-2xl px-5 py-4 hover:border-primary-300 dark:hover:border-emerald-400/35 dark:hover:bg-[#17201D] hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:hover:shadow-none transition-all duration-300 group"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-emerald-950/60 border border-transparent dark:border-emerald-500/20 text-primary-600 dark:text-emerald-400 group-hover:bg-primary-600 dark:group-hover:bg-emerald-500 group-hover:text-white dark:group-hover:text-[#0B0F0E] flex items-center justify-center shrink-0 transition-colors">
                    <i className="fa-solid fa-location-dot text-sm"></i>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-base font-semibold text-charcoal dark:text-[#F0F4F2] group-hover:text-primary-700 dark:group-hover:text-emerald-300 transition-colors truncate">
                      {c.name}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-softgray dark:text-[#9CAE9E] mt-0.5 truncate">
                      {c.offset && (
                        <span className="font-semibold text-primary-700 dark:text-emerald-400 shrink-0 tabular-nums">
                          {c.offset}
                        </span>
                      )}
                      {c.offset && <span aria-hidden="true">·</span>}
                      <span className="truncate">{c.timezone}</span>
                    </span>
                  </span>
                </span>
                <i className="fa-solid fa-chevron-right text-[11px] text-gray-300 dark:text-white/20 group-hover:text-primary-500 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 shrink-0 transition-all"></i>
              </Link>
            </motion.li>
          ))}
        </ul>
      ) : (
        <div className="text-center py-16 bg-white/60 dark:bg-[#121816]/60 rounded-3xl border border-gray-100 dark:border-white/[0.06]">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-primary-50 dark:bg-emerald-950/60 text-primary-500 dark:text-emerald-400 flex items-center justify-center">
            <i className="fa-solid fa-earth-asia text-xl"></i>
          </div>
          <p className="text-softgray dark:text-[#9CAE9E] mb-3">
            No country found for &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-sm font-semibold text-primary-700 dark:text-emerald-400 hover:underline"
          >
            Clear search
          </button>
        </div>
      )}

      {hasMore && (
        <div className="text-center mt-12">
          <button
            onClick={() => setVisible((v) => v + PAGE_SIZE)}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-primary-700 dark:bg-primary-600 text-white text-sm font-semibold hover:bg-primary-600 dark:hover:bg-primary-500 shadow-[0_4px_20px_rgba(15,61,46,0.2)] dark:shadow-none transition-all"
          >
            Show More <span className="opacity-75">({remainingCount})</span>
          </button>
        </div>
      )}
    </>
  );
}
