"use client";
import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link, { useLocale } from '@/components/LocaleLink';

export interface HadithCollection {
  id: string;
  name: string;
  bnName?: string;
  totalHadiths?: number;
}

export interface HadithSection {
  id: number | string;
  number?: number | string;
  name?: string;
  en?: string;
  bn?: string;
  title?: string;
  hadithCount?: number;
}

export interface HadithItem {
  number?: number | string;
  hadithNumber?: number | string;
  arabic?: string;
  en?: string | { text?: string; narrator?: string; grade?: string };
  bn?: string | { text?: string; narrator?: string; grade?: string };
  pronunciation?: { en?: string; bn?: string };
  section?: number | string;
  chapter?: string;
  reference?: string;
  grades?: Array<{ name?: string; grade?: string }>;
}

const SAVED_HADITHS_KEY = 'saved-hadiths-keys';

function extractHadithFields(h: HadithItem) {
  const enObj = typeof h.en === 'object' && h.en ? h.en : null;
  const bnObj = typeof h.bn === 'object' && h.bn ? h.bn : null;
  const enText = typeof h.en === 'string' ? h.en : enObj?.text || '';
  const bnText = typeof h.bn === 'string' ? h.bn : bnObj?.text || '';
  const enPron = h.pronunciation?.en || '';
  const bnPron = h.pronunciation?.bn || '';
  const raw = h as any;
  const num = h.hadithNumber ?? h.number ?? raw.hadithnumber ?? raw.id ?? '';
  return { num, enText, bnText, enPron, bnPron };
}

export default function HadithCollectionClient({
  initialCollections,
  initialSections,
  initialHadiths,
  initialPagination,
}: {
  initialCollections: HadithCollection[];
  initialSections: HadithSection[];
  initialHadiths: HadithItem[];
  initialPagination?: { total?: number; page?: number; pages?: number };
}) {
  const locale = useLocale();
  const [collections, setCollections] = useState<HadithCollection[]>(initialCollections);
  const [activeBook, setActiveBook] = useState<string>(initialCollections[0]?.id || 'bukhari');
  const [sections, setSections] = useState<HadithSection[]>(initialSections);
  const [activeSection, setActiveSection] = useState<string>(
    initialSections[0] ? String(initialSections[0].id ?? initialSections[0].number ?? 1) : '1'
  );
  const [isSectionOpen, setIsSectionOpen] = useState(false);
  const [sectionSearch, setSectionSearch] = useState('');
  const sectionRef = useRef<HTMLDivElement>(null);

  const [hadiths, setHadiths] = useState<HadithItem[]>(initialHadiths);
  const [page, setPage] = useState(initialPagination?.page || 1);
  const [totalPages, setTotalPages] = useState(initialPagination?.pages || 1);
  const [totalCount, setTotalCount] = useState(initialPagination?.total || initialHadiths.length);
  const [loading, setLoading] = useState(initialHadiths.length === 0);
  const [error, setError] = useState<string | null>(null);

  const [numberLookup, setNumberLookup] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [displayLang, setDisplayLang] = useState<'en' | 'bn' | 'both'>(locale === 'bn' ? 'bn' : 'both');
  const [selectedHadith, setSelectedHadith] = useState<HadithItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<string[]>([]);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_HADITHS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedKeys(parsed.map(String));
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (sectionRef.current && !sectionRef.current.contains(e.target as Node)) {
        setIsSectionOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (!selectedHadith) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedHadith(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedHadith]);

  // Fetch collections if SSR returned empty
  useEffect(() => {
    if (collections.length > 0) return;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    fetch(`${apiUrl}/hadiths/collections`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list = Array.isArray(json?.collections) ? json.collections : Array.isArray(json) ? json : [];
        if (list.length > 0) {
          setCollections(list);
          setActiveBook((prev) => prev || list[0].id);
        }
      })
      .catch(() => {});
  }, [collections.length]);

  // Fetch sections when activeBook changes
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || !activeBook) return;
    let active = true;
    fetch(`${apiUrl}/hadiths/${encodeURIComponent(activeBook)}/sections`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const list = Array.isArray(json?.sections) ? json.sections : Array.isArray(json) ? json : [];
        setSections(list);
        if (list.length > 0) {
          const firstId = String(list[0].id ?? list[0].number ?? 1);
          setActiveSection(firstId);
          setPage(1);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeBook]);

  // Fetch paginated hadiths for activeBook + activeSection + page
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || !activeBook || !activeSection) {
      setLoading(false);
      return;
    }
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          section: activeSection,
          page: String(page),
          limit: '10',
        });
        const res = await fetch(`${apiUrl}/hadiths/${encodeURIComponent(activeBook)}?${params.toString()}`);
        if (!res.ok) throw new Error(`Could not load hadiths (error ${res.status}).`);
        const json = await res.json();
        if (!active) return;
        const list = Array.isArray(json?.hadiths) ? json.hadiths : Array.isArray(json?.data) ? json.data : [];
        setHadiths(list);
        setTotalPages(json?.pagination?.pages || json?.pages || 1);
        setTotalCount(json?.pagination?.total || json?.total || list.length);
      } catch (err: any) {
        if (active) setError(err?.message || 'Could not load hadiths.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [activeBook, activeSection, page]);

  const handleNumberLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = numberLookup.trim();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!num || !apiUrl) return;
    setLookupLoading(true);
    try {
      const res = await fetch(`${apiUrl}/hadiths/${encodeURIComponent(activeBook)}/${encodeURIComponent(num)}`);
      if (!res.ok) {
        setError(`Hadith #${num} was not found in ${activeBookObj?.name || activeBook}.`);
        return;
      }
      const json = await res.json();
      setSelectedHadith(json?.hadith || json);
    } catch {
      setError(`Could not find Hadith #${num}.`);
    } finally {
      setLookupLoading(false);
    }
  };

  const openRandomHadith = async () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    setLookupLoading(true);
    try {
      const res = await fetch(`${apiUrl}/hadiths/${encodeURIComponent(activeBook)}/random`);
      if (res.ok) {
        const json = await res.json();
        setSelectedHadith(json?.hadith || json);
      }
    } catch {
      /* ignore */
    } finally {
      setLookupLoading(false);
    }
  };

  const makeKey = (h: HadithItem) => `${activeBook}:${extractHadithFields(h).num}`;

  const toggleSave = (h: HadithItem) => {
    const key = makeKey(h);
    setSavedKeys((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      try {
        localStorage.setItem(SAVED_HADITHS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const copyHadith = async (h: HadithItem) => {
    const { num, enText, bnText } = extractHadithFields(h);
    const bookLabel = activeBookObj?.name || activeBook;
    const text = [
      `${bookLabel} #${num}`,
      h.arabic,
      enText ? `English: ${enText}` : '',
      bnText ? `Bengali: ${bnText}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      const k = makeKey(h);
      setCopiedKey(k);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      /* ignore */
    }
  };

  const activeBookObj = collections.find((c) => c.id === activeBook);
  const sectionLabel = (s: HadithSection) => s.name || s.en || s.title || s.bn || `Section ${s.id ?? s.number}`;
  const activeSectionObj = sections.find((s) => String(s.id ?? s.number) === activeSection);

  const filteredSections = sections.filter((s) => {
    const q = sectionSearch.trim().toLowerCase();
    if (!q) return true;
    return sectionLabel(s).toLowerCase().includes(q) || String(s.id ?? s.number ?? '').includes(q);
  });

  const visibleHadiths = showSavedOnly ? hadiths.filter((h) => savedKeys.includes(makeKey(h))) : hadiths;

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-20 transition-colors duration-300">
      {/* HEADER */}
      <section className="relative bg-gradient-to-b from-primary-50/70 via-white to-white dark:from-[#0E1E19] dark:via-[#0D1412] dark:to-[#0B0F0E] pt-10 sm:pt-14 pb-10 text-center border-b border-gray-100 dark:border-white/[0.06]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-medium mb-5">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">Hadith Collection</span>
          </nav>

          <p dir="rtl" lang="ar" className="font-arabic text-3xl sm:text-4xl text-accent mb-2">
            الأَحَادِيثُ النَّبَوِيَّةُ
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] mb-3 tracking-tight"
          >
            Authentic Hadith Collections
          </motion.h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-sm sm:text-base max-w-xl mx-auto mb-6">
            Explore Sahih al-Bukhari, Sahih Muslim, and major Sunnah books in Arabic, English, and Bengali.
          </p>

          {/* Language Switcher */}
          <div className="inline-grid grid-cols-3 gap-1 p-1 rounded-2xl bg-gray-100 dark:bg-[#17201D] border border-black/[0.04] dark:border-white/[0.08] mb-7">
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
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  displayLang === tab.id
                    ? 'bg-white dark:bg-primary-700 text-primary-700 dark:text-white shadow-sm'
                    : 'text-softgray dark:text-[#9CAE9E] hover:text-charcoal dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 8 Collection Tabs */}
          {collections.length > 0 && (
            <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-2 mb-6 hide-scrollbar">
              {collections.map((col, idx) => {
                const isAct = col.id === activeBook;
                return (
                  <button
                    key={`${col.id}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveBook(col.id);
                      setPage(1);
                    }}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border whitespace-nowrap transition-all shrink-0 ${
                      isAct
                        ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500 shadow-sm'
                        : 'bg-white dark:bg-[#121816] text-charcoal dark:text-[#F0F4F2] border-gray-200 dark:border-white/[0.08] hover:border-primary-300 dark:hover:border-emerald-400/35'
                    }`}
                  >
                    {locale === 'bn' && col.bnName ? col.bnName : col.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Toolbar: Section Dropdown + Hadith # Lookup + Random + Saved */}
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-3 text-left">
            {/* Searchable Chapter/Section Dropdown */}
            <div ref={sectionRef} className="relative md:col-span-5">
              <button
                type="button"
                onClick={() => setIsSectionOpen((o) => !o)}
                className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-sm font-medium text-charcoal dark:text-[#F0F4F2] flex items-center justify-between gap-2 hover:border-primary-400 dark:hover:border-emerald-400/40 transition-colors shadow-sm"
              >
                <span className="truncate flex items-center gap-2">
                  <i className="fa-solid fa-book-open text-xs text-primary-600 dark:text-emerald-400 shrink-0"></i>
                  <span className="truncate">
                    {activeSectionObj ? `${activeSectionObj.id ?? activeSectionObj.number}. ${sectionLabel(activeSectionObj)}` : 'Select Chapter'}
                  </span>
                </span>
                <i className={`fa-solid fa-chevron-down text-[11px] text-softgray transition-transform ${isSectionOpen ? 'rotate-180' : ''}`}></i>
              </button>

              <AnimatePresence>
                {isSectionOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.09] rounded-2xl shadow-2xl z-50 overflow-hidden"
                  >
                    <div className="p-2.5 border-b border-black/[0.05] dark:border-white/[0.06]">
                      <input
                        type="text"
                        value={sectionSearch}
                        onChange={(e) => setSectionSearch(e.target.value)}
                        placeholder="Search chapters..."
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.07] text-xs text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-400"
                      />
                    </div>
                    <ul className="max-h-64 overflow-y-auto py-1.5">
                      {filteredSections.map((sec, idx) => {
                        const rawSec = sec as any;
                        const secId = String(sec.id ?? sec.number ?? rawSec.sectionNumber ?? rawSec.section ?? idx + 1);
                        const isAct = secId === activeSection;
                        return (
                          <li key={`${secId}-${idx}`}>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSection(secId);
                                setPage(1);
                                setIsSectionOpen(false);
                                setSectionSearch('');
                              }}
                              className={`w-full px-4 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                                isAct
                                  ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                                  : 'text-charcoal dark:text-[#F0F4F2] hover:bg-gray-50 dark:hover:bg-[#17201D]'
                              }`}
                            >
                              <span className="truncate">{secId}. {sectionLabel(sec)}</span>
                              {sec.hadithCount != null && (
                                <span className="text-[11px] text-softgray dark:text-[#9CAE9E] tabular-nums shrink-0">
                                  {sec.hadithCount}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                      {filteredSections.length === 0 && (
                        <li className="px-4 py-3 text-xs text-softgray text-center">No chapters found</li>
                      )}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Direct Hadith # Lookup */}
            <form onSubmit={handleNumberLookup} className="md:col-span-4 flex gap-2">
              <div className="relative flex-1">
                <i className="fa-solid fa-hashtag absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-softgray dark:text-[#61736A] pointer-events-none"></i>
                <input
                  type="number"
                  min={1}
                  value={numberLookup}
                  onChange={(e) => setNumberLookup(e.target.value)}
                  placeholder="Hadith # (e.g. 1)"
                  className="w-full h-11 pl-9 pr-3 rounded-2xl bg-white dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-sm text-charcoal dark:text-[#F0F4F2] placeholder:text-softgray dark:placeholder:text-[#61736A] focus:outline-none focus:border-primary-400 shadow-sm"
                />
              </div>
              <button
                type="submit"
                disabled={!numberLookup.trim() || lookupLoading}
                className="h-11 px-4 rounded-2xl bg-primary-700 dark:bg-primary-600 text-white text-xs font-semibold hover:bg-primary-600 disabled:opacity-45 transition-colors shrink-0"
              >
                Go
              </button>
            </form>

            {/* Random + Saved */}
            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="button"
                onClick={openRandomHadith}
                disabled={lookupLoading}
                className="flex-1 h-11 px-3 rounded-2xl bg-white dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] hover:border-primary-400 flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <i className="fa-solid fa-shuffle text-[11px] text-primary-600 dark:text-emerald-400"></i>
                Random
              </button>
              <button
                type="button"
                onClick={() => setShowSavedOnly((s) => !s)}
                className={`flex-1 h-11 px-3 rounded-2xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors shadow-sm ${
                  showSavedOnly
                    ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500'
                    : 'bg-white dark:bg-[#17201D] text-charcoal dark:text-[#F0F4F2] border-gray-200 dark:border-white/[0.08] hover:border-primary-400'
                }`}
              >
                <i className={`fa-${showSavedOnly ? 'solid' : 'regular'} fa-bookmark text-[11px]`}></i>
                Saved ({savedKeys.length})
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* HADITH LIST */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {activeBookObj && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h2 className="text-base sm:text-lg font-bold text-charcoal dark:text-[#F0F4F2]">
              {activeBookObj.name} {activeSectionObj ? `· ${sectionLabel(activeSectionObj)}` : ''}
            </h2>
            <span className="text-xs font-semibold text-softgray dark:text-[#9CAE9E] tabular-nums">
              {totalCount} hadiths
            </span>
          </div>
        )}

        {loading ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-softgray dark:text-[#9CAE9E]">
            Loading hadiths...
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-red-500">
            {error}
          </div>
        ) : visibleHadiths.length === 0 ? (
          <div className="bg-white/70 dark:bg-[#121816]/70 rounded-3xl border border-gray-100 dark:border-white/[0.08] p-12 text-center">
            <p className="text-softgray dark:text-[#9CAE9E] mb-3">
              {showSavedOnly ? 'No saved hadiths in this chapter.' : 'No hadiths found in this section.'}
            </p>
            {showSavedOnly && (
              <button
                type="button"
                onClick={() => setShowSavedOnly(false)}
                className="text-sm font-semibold text-primary-700 dark:text-emerald-400 hover:underline"
              >
                Show all hadiths
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {visibleHadiths.map((h, idx) => {
              const { num, enText, bnText } = extractHadithFields(h);
              const k = makeKey(h);
              const isSaved = savedKeys.includes(k);
              return (
                <article
                  key={`${k}-${idx}`}
                  className="bg-white dark:bg-[#121816] border border-gray-100 dark:border-white/[0.08] rounded-3xl p-5 sm:p-7 shadow-[0_6px_24px_rgba(0,0,0,0.04)] dark:shadow-none hover:border-primary-200 dark:hover:border-white/[0.14] transition-all"
                >
                  <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-black/[0.05] dark:border-white/[0.06]">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/70 border border-primary-100 dark:border-emerald-500/20 text-xs font-bold text-primary-700 dark:text-emerald-300 tabular-nums">
                      {activeBookObj?.name || activeBook} · #{num}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyHadith(h)}
                        className="h-8 px-3 rounded-full bg-gray-100 dark:bg-[#17201D] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] hover:bg-gray-200 dark:hover:bg-primary-900/50 flex items-center gap-1.5 transition-colors"
                      >
                        <i className={`fa-regular ${copiedKey === k ? 'fa-circle-check text-emerald-500' : 'fa-copy'}`}></i>
                        {copiedKey === k ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSave(h)}
                        aria-label={isSaved ? 'Remove bookmark' : 'Bookmark hadith'}
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-colors ${
                          isSaved
                            ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]'
                            : 'bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#61736A] hover:text-primary-600'
                        }`}
                      >
                        <i className={`fa-${isSaved ? 'solid' : 'regular'} fa-bookmark text-[11px]`}></i>
                      </button>
                    </div>
                  </div>

                  {h.arabic && (
                    <div className="rounded-2xl bg-primary-50/45 dark:bg-[#17201D] border border-primary-100/60 dark:border-white/[0.05] p-4 sm:p-5 mb-5">
                      <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-3xl text-charcoal dark:text-[#F0F4F2] leading-[2.1] text-right">
                        {h.arabic}
                      </p>
                    </div>
                  )}

                  <div className="space-y-4">
                    {displayLang !== 'bn' && enText && (
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent mb-1">
                          English
                        </p>
                        <p className="text-sm sm:text-base text-charcoal dark:text-[#F0F4F2] leading-relaxed">
                          {enText}
                        </p>
                      </div>
                    )}

                    {displayLang !== 'en' && bnText && (
                      <div className={displayLang === 'both' && enText ? 'pt-3 border-t border-black/[0.05] dark:border-white/[0.06]' : ''}>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-primary-700 dark:text-emerald-400 mb-1">
                          বাংলা
                        </p>
                        <p className="text-sm sm:text-base text-softgray dark:text-[#9CAE9E] leading-relaxed">
                          {bnText}
                        </p>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && !showSavedOnly && (
          <div className="mt-10 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-xl bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.08] text-xs sm:text-sm font-semibold text-charcoal dark:text-[#F0F4F2] disabled:opacity-40 hover:border-primary-400 transition-colors"
            >
              ← Previous
            </button>
            <span className="text-xs sm:text-sm font-semibold text-softgray dark:text-[#9CAE9E] tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-xl bg-primary-700 dark:bg-primary-600 text-xs sm:text-sm font-semibold text-white disabled:opacity-40 hover:bg-primary-600 transition-colors"
            >
              Next →
            </button>
          </div>
        )}
      </section>

      {/* RANDOM / LOOKUP MODAL */}
      <AnimatePresence>
        {selectedHadith && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setSelectedHadith(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto bg-white dark:bg-[#121816] border border-black/[0.06] dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl"
            >
              {(() => {
                const { num, enText, bnText } = extractHadithFields(selectedHadith);
                const k = makeKey(selectedHadith);
                return (
                  <>
                    <div className="flex items-center justify-between gap-2 pb-4 mb-6 border-b border-black/[0.06] dark:border-white/[0.07]">
                      <span className="px-3 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/70 border border-primary-100 dark:border-emerald-500/20 text-xs font-bold text-primary-700 dark:text-emerald-300 tabular-nums">
                        {activeBookObj?.name || activeBook} · #{num}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyHadith(selectedHadith)}
                          className="h-9 px-3.5 rounded-full bg-gray-100 dark:bg-[#17201D] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] flex items-center gap-1.5"
                        >
                          <i className={`fa-regular ${copiedKey === k ? 'fa-circle-check text-emerald-500' : 'fa-copy'}`}></i>
                          {copiedKey === k ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedHadith(null)}
                          aria-label="Close"
                          className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#9CAE9E] flex items-center justify-center"
                        >
                          <i className="fa-solid fa-xmark"></i>
                        </button>
                      </div>
                    </div>

                    {selectedHadith.arabic && (
                      <div className="rounded-2xl bg-primary-50/50 dark:bg-[#17201D] border border-primary-100/70 dark:border-white/[0.06] p-5 sm:p-6 mb-5">
                        <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-3xl text-charcoal dark:text-[#F0F4F2] leading-[2.1] text-right">
                          {selectedHadith.arabic}
                        </p>
                      </div>
                    )}

                    <div className="space-y-4">
                      {displayLang !== 'bn' && enText && (
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent mb-1">English</p>
                          <p className="text-sm sm:text-base text-charcoal dark:text-[#F0F4F2] leading-relaxed">{enText}</p>
                        </div>
                      )}
                      {displayLang !== 'en' && bnText && (
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-primary-700 dark:text-emerald-400 mb-1">বাংলা</p>
                          <p className="text-sm sm:text-base text-softgray dark:text-[#9CAE9E] leading-relaxed">{bnText}</p>
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
