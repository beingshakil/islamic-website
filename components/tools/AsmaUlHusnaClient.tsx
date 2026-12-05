"use client";
import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link, { useLocale } from '@/components/LocaleLink';

export interface AllahName {
  number: number;
  arabic: string;
  transliteration: string;
  en: {
    name: string;
    meaning: string;
  };
  bn: {
    pronunciation: string;
    name: string;
    meaning: string;
  };
}

const MEMORIZED_KEY = 'asma-ul-husna-memorized';

/** 8-pointed Islamic star (Rub el Hizb) number emblem */
function StarNumberBadge({ num, active = false }: { num: number; active?: boolean }) {
  return (
    <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
      <svg
        viewBox="0 0 40 40"
        className={`w-10 h-10 transition-colors ${
          active
            ? 'text-accent'
            : 'text-primary-600/25 dark:text-emerald-400/25 group-hover:text-accent/70'
        }`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <rect x="8" y="8" width="24" height="24" rx="2" className={active ? 'fill-accent/15' : 'fill-primary-50/70 dark:fill-emerald-950/50'} />
        <rect x="8" y="8" width="24" height="24" rx="2" transform="rotate(45 20 20)" className={active ? 'fill-accent/15' : 'fill-primary-50/70 dark:fill-emerald-950/50'} />
      </svg>
      <span className={`absolute text-[11px] font-bold tabular-nums ${active ? 'text-accent-dark dark:text-accent' : 'text-primary-700 dark:text-emerald-300'}`}>
        {num}
      </span>
    </div>
  );
}

export default function AsmaUlHusnaClient({ initialNames }: { initialNames: AllahName[] }) {
  const locale = useLocale();
  const [names, setNames] = useState<AllahName[]>(initialNames);
  const [loading, setLoading] = useState(initialNames.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [displayLang, setDisplayLang] = useState<'en' | 'bn' | 'both'>(locale === 'bn' ? 'bn' : 'en');
  const [selected, setSelected] = useState<AllahName | null>(null);
  const [copied, setCopied] = useState(false);
  const [memorized, setMemorized] = useState<number[]>([]);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [spotlightOffset, setSpotlightOffset] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(MEMORIZED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setMemorized(parsed);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const toggleMemorized = (num: number) => {
    setMemorized((prev) => {
      const next = prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num];
      try {
        localStorage.setItem(MEMORIZED_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    if (initialNames.length > 0) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;
        const res = await fetch(`${apiUrl}/99-names`);
        if (!res.ok) throw new Error(`Could not load 99 Names (error ${res.status}).`);
        const json = await res.json();
        if (active && Array.isArray(json?.names)) {
          setNames(json.names);
        }
      } catch (err: any) {
        if (active) setError(err?.message || 'Could not load 99 Names of Allah.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [initialNames.length]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
      if (e.key === 'ArrowRight') {
        const idx = names.findIndex((n) => n.number === selected.number);
        if (idx >= 0 && idx < names.length - 1) setSelected(names[idx + 1]);
      }
      if (e.key === 'ArrowLeft') {
        const idx = names.findIndex((n) => n.number === selected.number);
        if (idx > 0) setSelected(names[idx - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, names]);

  const memorizedSet = useMemo(() => new Set(memorized), [memorized]);

  const filtered = useMemo(() => {
    const base = showSavedOnly ? names.filter((n) => memorizedSet.has(n.number)) : names;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((n) => {
      return (
        String(n.number) === q ||
        n.arabic.includes(query.trim()) ||
        n.transliteration.toLowerCase().includes(q) ||
        n.en.name.toLowerCase().includes(q) ||
        n.en.meaning.toLowerCase().includes(q) ||
        n.bn.pronunciation.toLowerCase().includes(q) ||
        n.bn.name.toLowerCase().includes(q) ||
        n.bn.meaning.toLowerCase().includes(q)
      );
    });
  }, [names, query, showSavedOnly, memorizedSet]);

  const spotlight = useMemo(() => {
    if (names.length === 0) return null;
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return names[(dayOfYear + spotlightOffset) % names.length];
  }, [names, spotlightOffset]);

  const handleCopy = async (item: AllahName) => {
    const lines = [
      `${item.number}. ${item.arabic} (${item.transliteration})`,
      `${item.en.name} — ${item.en.meaning}`,
      `${item.bn.pronunciation} (${item.bn.name}) — ${item.bn.meaning}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const selectedIdx = selected ? names.findIndex((n) => n.number === selected.number) : -1;

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-20 transition-colors duration-300">
      {/* HEADER */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50/70 via-white to-white dark:from-[#0E1E19] dark:via-[#0D1412] dark:to-[#0B0F0E] pt-10 sm:pt-14 pb-12 sm:pb-16 text-center border-b border-gray-100 dark:border-white/[0.06]">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full text-primary-700 dark:text-emerald-300 opacity-[0.035] dark:opacity-[0.045] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="names-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M32 4 L60 32 L32 60 L4 32 Z" fill="none" stroke="currentColor" strokeWidth="1" />
              <circle cx="32" cy="32" r="6" fill="none" stroke="currentColor" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#names-grid)" />
        </svg>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-medium mb-6">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">99 Names of Allah</span>
          </nav>

          <p dir="rtl" lang="ar" className="font-arabic text-3xl sm:text-4xl text-accent mb-2">
            أَسْمَاءُ اللَّهِ الْحُسْنَىٰ
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] mb-3 tracking-tight"
          >
            99 Names of Allah (Asma ul Husna)
          </motion.h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-sm sm:text-base max-w-2xl mx-auto mb-8">
            Reflect on and memorize the 99 Beautiful Names of Allah with Arabic calligraphy, English, and Bengali meanings.
          </p>

          {/* Search, Language Switcher & Saved Filter */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-3xl mx-auto">
            <label className="relative w-full sm:flex-1">
              <span className="sr-only">Search 99 Names</span>
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-sm text-softgray dark:text-[#61736A] pointer-events-none"></i>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by number, Arabic, English, or বাংলা..."
                className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-sm text-charcoal dark:text-[#F0F4F2] placeholder:text-softgray dark:placeholder:text-[#61736A] focus:outline-none focus:border-primary-400 dark:focus:border-emerald-400/50 focus:ring-4 focus:ring-primary-500/10 transition-all shadow-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-softgray hover:text-charcoal dark:text-[#9CAE9E] dark:hover:text-white"
                >
                  <i className="fa-solid fa-circle-xmark text-sm"></i>
                </button>
              )}
            </label>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="inline-grid grid-cols-3 gap-1 p-1 rounded-2xl bg-gray-100 dark:bg-[#17201D] border border-black/[0.04] dark:border-white/[0.08] flex-1 sm:flex-initial">
                {(
                  [
                    { id: 'en', label: 'English' },
                    { id: 'bn', label: 'বাংলা' },
                    { id: 'both', label: 'Both' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDisplayLang(tab.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      displayLang === tab.id
                        ? 'bg-white dark:bg-primary-700 text-primary-700 dark:text-white shadow-sm'
                        : 'text-softgray dark:text-[#9CAE9E] hover:text-charcoal dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowSavedOnly((s) => !s)}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold border transition-all shrink-0 shadow-sm ${
                  showSavedOnly
                    ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500'
                    : 'bg-white dark:bg-[#17201D] text-charcoal dark:text-[#F0F4F2] border-gray-200 dark:border-white/[0.08] hover:border-primary-300'
                }`}
              >
                <i className={`fa-${showSavedOnly ? 'solid' : 'regular'} fa-bookmark text-[11px]`}></i>
                <span>Saved ({memorized.length})</span>
              </button>
            </div>
          </div>

          {/* Memorization Progress Bar */}
          {names.length > 0 && (
            <div className="mt-6 max-w-md mx-auto">
              <div className="flex items-center justify-between text-xs font-semibold text-softgray dark:text-[#9CAE9E] mb-1.5">
                <span className="flex items-center gap-1.5">
                  <i className="fa-regular fa-bookmark text-accent"></i>
                  Memorization Progress
                </span>
                <span className="tabular-nums text-primary-700 dark:text-emerald-300 font-bold">
                  {memorized.length} / {names.length}
                </span>
              </div>
              <div className="h-1.5 w-full bg-gray-200/80 dark:bg-[#17201D] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary-500 to-accent rounded-full transition-all duration-500"
                  style={{ width: `${Math.round((memorized.length / names.length) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* CONTENT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        {loading ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-softgray dark:text-[#9CAE9E]">
            Loading 99 Names of Allah...
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-red-500">
            {error}
          </div>
        ) : (
          <>
            {/* SPOTLIGHT CARD (shown when not searching and not filtering saved) */}
            {!query && !showSavedOnly && spotlight && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="mb-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F3D2E] via-[#0C3125] to-[#082219] dark:from-[#121E1A] dark:via-[#101815] dark:to-[#0C1210] border border-primary-700/30 dark:border-white/[0.08] p-6 sm:p-8 text-white shadow-[0_18px_50px_rgba(15,61,46,0.2)] dark:shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
              >
                {/* Faint Rub el Hizb watermark */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 120"
                  className="pointer-events-none absolute -right-10 -bottom-10 w-56 h-56 text-[#C8A96A] opacity-[0.07]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <rect x="20" y="20" width="80" height="80" rx="4" />
                  <rect x="20" y="20" width="80" height="80" rx="4" transform="rotate(45 60 60)" />
                  <circle cx="60" cy="60" r="24" />
                </svg>

                <div className="flex flex-wrap items-center justify-between gap-3 mb-5 relative z-10">
                  <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#DFCFAB]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C8A96A]" />
                    Name to Reflect On · #{spotlight.number}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSpotlightOffset((o) => o + 1)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors"
                    >
                      <i className="fa-solid fa-shuffle text-[10px]"></i> Next Name
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelected(spotlight)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#C8A96A] hover:bg-[#DFCFAB] text-xs font-bold text-[#0B0F0E] transition-colors"
                    >
                      Reflect
                    </button>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                  <div className="md:max-w-xl">
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-1">
                      {spotlight.transliteration}
                      {displayLang !== 'en' && (
                        <span className="ml-2.5 text-lg font-medium text-[#DFCFAB]">· {spotlight.bn.pronunciation}</span>
                      )}
                    </h2>
                    {displayLang !== 'bn' && (
                      <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed mt-1">
                        <span className="font-semibold text-[#DFCFAB]">{spotlight.en.name}</span> — {spotlight.en.meaning}
                      </p>
                    )}
                    {displayLang !== 'en' && (
                      <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed mt-1.5">
                        <span className="font-semibold text-[#DFCFAB]">{spotlight.bn.name}</span> — {spotlight.bn.meaning}
                      </p>
                    )}
                  </div>
                  <p dir="rtl" lang="ar" className="font-arabic text-5xl sm:text-6xl text-[#DFCFAB] leading-none shrink-0 text-right md:text-center">
                    {spotlight.arabic}
                  </p>
                </div>
              </motion.div>
            )}

            {/* GRID */}
            {filtered.length === 0 ? (
              <div className="bg-white/70 dark:bg-[#121816]/70 rounded-3xl border border-gray-100 dark:border-white/[0.08] p-12 text-center">
                <p className="text-softgray dark:text-[#9CAE9E] mb-3">
                  {showSavedOnly && !query
                    ? 'You have not saved any names yet. Tap the bookmark icon on any name to save it.'
                    : `No names matched “${query}”.`}
                </p>
                <div className="flex items-center justify-center gap-4">
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="text-sm font-semibold text-primary-700 dark:text-emerald-400 hover:underline"
                    >
                      Clear search
                    </button>
                  )}
                  {showSavedOnly && (
                    <button
                      type="button"
                      onClick={() => setShowSavedOnly(false)}
                      className="text-sm font-semibold text-primary-700 dark:text-emerald-400 hover:underline"
                    >
                      Show all 99 names
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map((item) => {
                  const isMem = memorizedSet.has(item.number);
                  return (
                    <li key={item.number}>
                      <div
                        onClick={() => setSelected(item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelected(item);
                          }
                        }}
                        className={`w-full h-full text-left rounded-2xl p-5 border transition-all duration-300 flex flex-col justify-between group cursor-pointer hover:-translate-y-0.5 ${
                          isMem
                            ? 'bg-primary-50/50 dark:bg-emerald-950/30 border-primary-200 dark:border-emerald-500/35'
                            : 'bg-white dark:bg-[#121816] border-gray-100 dark:border-white/[0.08] hover:border-primary-300 dark:hover:border-emerald-400/35 dark:hover:bg-[#17201D] hover:shadow-[0_10px_30px_rgba(0,0,0,0.06)] dark:hover:shadow-none'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <StarNumberBadge num={item.number} active={isMem} />
                            <p dir="rtl" lang="ar" className="font-arabic text-3xl sm:text-[38px] text-charcoal dark:text-[#F0F4F2] group-hover:text-primary-700 dark:group-hover:text-emerald-300 transition-colors leading-snug text-right">
                              {item.arabic}
                            </p>
                          </div>

                          <div className="h-px w-full bg-gradient-to-r from-transparent via-black/[0.06] dark:via-white/[0.08] to-transparent mb-3" />

                          <h2 className="text-base font-bold text-charcoal dark:text-[#F0F4F2] mb-1">
                            {item.transliteration}
                            {displayLang !== 'en' && (
                              <span className="ml-2 text-sm font-semibold text-primary-700 dark:text-emerald-400">
                                · {item.bn.pronunciation}
                              </span>
                            )}
                          </h2>

                          {displayLang !== 'bn' && (
                            <div className="mb-2">
                              <p className="text-xs font-semibold text-accent-dark dark:text-accent">{item.en.name}</p>
                              <p className="text-xs text-softgray dark:text-[#9CAE9E] mt-1 line-clamp-2 leading-relaxed">
                                {item.en.meaning}
                              </p>
                            </div>
                          )}

                          {displayLang !== 'en' && (
                            <div className={displayLang === 'both' ? 'pt-2 mt-2 border-t border-black/[0.05] dark:border-white/[0.06]' : ''}>
                              <p className="text-xs font-semibold text-primary-700 dark:text-emerald-300">{item.bn.name}</p>
                              <p className="text-xs text-softgray dark:text-[#9CAE9E] mt-1 line-clamp-2 leading-relaxed">
                                {item.bn.meaning}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 pt-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary-600 dark:text-emerald-400 opacity-80 group-hover:opacity-100">
                            Read meaning <i className="fa-solid fa-arrow-right text-[9px] group-hover:translate-x-0.5 transition-transform"></i>
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMemorized(item.number);
                            }}
                            title={isMem ? 'Marked as memorized' : 'Mark as memorized'}
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs transition-colors ${
                              isMem
                                ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]'
                                : 'bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#61736A] hover:text-primary-600 dark:hover:text-emerald-300'
                            }`}
                          >
                            <i className={`fa-${isMem ? 'solid' : 'regular'} fa-bookmark text-[10px]`}></i>
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </section>

      {/* DETAIL MODAL */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white dark:bg-[#121816] border border-black/[0.06] dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6 relative z-10">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/70 border border-primary-100 dark:border-emerald-500/20 text-xs font-bold text-primary-700 dark:text-emerald-300 tabular-nums">
                  Name #{selected.number} of 99
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleMemorized(selected.number)}
                    className={`h-9 px-3 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                      memorizedSet.has(selected.number)
                        ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]'
                        : 'bg-gray-100 dark:bg-[#17201D] text-charcoal dark:text-[#F0F4F2] hover:bg-gray-200 dark:hover:bg-primary-900/50'
                    }`}
                  >
                    <i className={`fa-${memorizedSet.has(selected.number) ? 'solid' : 'regular'} fa-bookmark`}></i>
                    {memorizedSet.has(selected.number) ? 'Memorized' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(selected)}
                    className="h-9 px-3 rounded-full bg-gray-100 dark:bg-[#17201D] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] hover:bg-gray-200 dark:hover:bg-primary-900/50 transition-colors flex items-center gap-1.5"
                  >
                    <i className={`fa-regular ${copied ? 'fa-circle-check text-emerald-500' : 'fa-copy'}`}></i>
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close"
                    className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#9CAE9E] hover:text-charcoal dark:hover:text-white flex items-center justify-center transition-colors"
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                </div>
              </div>

              <div className="text-center mb-6 relative z-10">
                <p dir="rtl" lang="ar" className="font-arabic text-5xl sm:text-6xl text-charcoal dark:text-[#F0F4F2] mb-3 leading-tight">
                  {selected.arabic}
                </p>
                <h2 className="text-2xl font-bold text-charcoal dark:text-[#F0F4F2]">
                  {selected.transliteration}
                </h2>
                <p className="text-sm font-semibold text-primary-700 dark:text-emerald-400 mt-1">
                  {selected.bn.pronunciation}
                </p>
              </div>

              <div className="space-y-3 relative z-10">
                <div className="rounded-2xl bg-gray-50 dark:bg-[#17201D] border border-black/[0.04] dark:border-white/[0.06] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent mb-1">
                    English · {selected.en.name}
                  </p>
                  <p className="text-sm text-charcoal dark:text-[#F0F4F2] leading-relaxed">
                    {selected.en.meaning}
                  </p>
                </div>

                <div className="rounded-2xl bg-gray-50 dark:bg-[#17201D] border border-black/[0.04] dark:border-white/[0.06] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary-700 dark:text-emerald-400 mb-1">
                    বাংলা · {selected.bn.name}
                  </p>
                  <p className="text-sm text-charcoal dark:text-[#F0F4F2] leading-relaxed">
                    {selected.bn.meaning}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 mt-6 pt-4 border-t border-black/[0.05] dark:border-white/[0.06] relative z-10">
                <button
                  type="button"
                  disabled={selectedIdx <= 0}
                  onClick={() => selectedIdx > 0 && setSelected(names[selectedIdx - 1])}
                  className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-[#17201D] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] disabled:opacity-40 hover:bg-gray-200 dark:hover:bg-primary-900/50 transition-colors"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  disabled={selectedIdx < 0 || selectedIdx >= names.length - 1}
                  onClick={() => selectedIdx < names.length - 1 && setSelected(names[selectedIdx + 1])}
                  className="px-4 py-2 rounded-xl bg-primary-700 dark:bg-primary-600 text-xs font-semibold text-white disabled:opacity-40 hover:bg-primary-600 transition-colors"
                >
                  Next →
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* FLOATING TOP / BOTTOM QUICK-SCROLL CONTROLS */}
      <div className="fixed bottom-5 right-5 z-40 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          title="Back to top"
          className="w-10 h-10 rounded-full bg-white/90 dark:bg-[#17201D]/95 backdrop-blur-md border border-gray-200 dark:border-white/[0.1] text-charcoal dark:text-[#F0F4F2] hover:text-primary-700 dark:hover:text-emerald-300 shadow-lg flex items-center justify-center transition-all hover:-translate-y-0.5"
        >
          <i className="fa-solid fa-arrow-up text-xs"></i>
        </button>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })}
          aria-label="Scroll to bottom"
          title="Jump to bottom"
          className="w-10 h-10 rounded-full bg-white/90 dark:bg-[#17201D]/95 backdrop-blur-md border border-gray-200 dark:border-white/[0.1] text-charcoal dark:text-[#F0F4F2] hover:text-primary-700 dark:hover:text-emerald-300 shadow-lg flex items-center justify-center transition-all hover:translate-y-0.5"
        >
          <i className="fa-solid fa-arrow-down text-xs"></i>
        </button>
      </div>
    </div>
  );
}
