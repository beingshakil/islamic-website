"use client";
import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link, { useLocale } from '@/components/LocaleLink';

export interface DuaCategory {
  id: number | string;
  en?: string;
  bn?: string;
  name?: string;
  duaCount?: number;
}

export interface DuaSegment {
  arabic?: string;
  transliteration?: string;
  translation?: string;
  pronunciation?: { en?: string; bn?: string } | string;
  en?: string | { title?: string; pronunciation?: string; transliteration?: string; translation?: string };
  bn?: string | { title?: string; pronunciation?: string; transliteration?: string; translation?: string };
  reference?: string;
}

export interface DuaItem {
  id: number | string;
  title?: string;
  titleBn?: string;
  arabic?: string;
  transliteration?: string;
  translation?: string;
  pronunciation?: { en?: string; bn?: string } | string;
  en?: string | { title?: string; pronunciation?: string; transliteration?: string; translation?: string };
  bn?: string | { title?: string; pronunciation?: string; transliteration?: string; translation?: string };
  reference?: string;
  category?: number | string | { id?: number | string; en?: string; bn?: string };
  segments?: DuaSegment[];
}

function extractLangFields(obj: DuaItem | DuaSegment) {
  const enObj = typeof obj.en === 'object' && obj.en ? obj.en : null;
  const bnObj = typeof obj.bn === 'object' && obj.bn ? obj.bn : null;
  const pronObj = typeof obj.pronunciation === 'object' && obj.pronunciation ? obj.pronunciation : null;

  const enText = typeof obj.en === 'string' ? obj.en : enObj?.translation || '';
  const bnText = typeof obj.bn === 'string' ? obj.bn : bnObj?.translation || obj.translation || '';

  const enPron = pronObj?.en || enObj?.pronunciation || enObj?.transliteration || '';
  const bnPron =
    pronObj?.bn ||
    bnObj?.pronunciation ||
    bnObj?.transliteration ||
    (typeof obj.pronunciation === 'string' ? obj.pronunciation : '') ||
    obj.transliteration ||
    '';

  return { enText, bnText, enPron, bnPron };
}

const SAVED_DUAS_KEY = 'saved-duas-ids';

export default function DuaCollectionClient({
  initialCategories,
  initialDuas,
  initialPagination,
}: {
  initialCategories: DuaCategory[];
  initialDuas: DuaItem[];
  initialPagination?: { total?: number; page?: number; pages?: number };
}) {
  const locale = useLocale();
  const [categories, setCategories] = useState<DuaCategory[]>(initialCategories);
  const [activeCategory, setActiveCategory] = useState<string>(
    initialCategories[0]?.id != null ? String(initialCategories[0].id) : ''
  );
  const [isCatOpen, setIsCatOpen] = useState(false);
  const [catSearch, setCatSearch] = useState('');
  const catDropdownRef = useRef<HTMLDivElement>(null);

  const [duas, setDuas] = useState<DuaItem[]>(initialDuas);
  const [page, setPage] = useState(initialPagination?.page || 1);
  const [totalPages, setTotalPages] = useState(initialPagination?.pages || 1);
  const [totalCount, setTotalCount] = useState(initialPagination?.total || initialDuas.length);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(initialDuas.length === 0);
  const [error, setError] = useState<string | null>(null);

  const [selectedDua, setSelectedDua] = useState<DuaItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [displayLang, setDisplayLang] = useState<'en' | 'bn' | 'both'>(locale === 'bn' ? 'bn' : 'both');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_DUAS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed.map(String));
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target as Node)) {
        setIsCatOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const toggleSave = (id: string | number) => {
    const key = String(id);
    setSavedIds((prev) => {
      const next = prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key];
      try {
        localStorage.setItem(SAVED_DUAS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (categories.length > 0) return;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    fetch(`${apiUrl}/duas/categories`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list = Array.isArray(json) ? json : Array.isArray(json?.categories) ? json.categories : [];
        if (list.length > 0) {
          setCategories(list);
          setActiveCategory((prev) => prev || String(list[0].id));
        }
      })
      .catch(() => {});
  }, [categories.length]);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) {
      setLoading(false);
      return;
    }
    let active = true;
    const loadDuas = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ page: String(page), limit: '12' });
        if (activeCategory && !debouncedSearch) params.set('category', activeCategory);
        if (debouncedSearch) params.set('search', debouncedSearch);

        const res = await fetch(`${apiUrl}/duas?${params.toString()}`);
        if (!res.ok) throw new Error(`Could not load duas (error ${res.status}).`);
        const json = await res.json();
        if (!active) return;

        const list = Array.isArray(json?.duas) ? json.duas : Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
        setDuas(list);
        setTotalPages(json?.pagination?.pages || json?.pages || 1);
        setTotalCount(json?.pagination?.total || json?.total || list.length);
      } catch (err: any) {
        if (active) setError(err?.message || 'Could not load duas.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDuas();
    return () => {
      active = false;
    };
  }, [activeCategory, page, debouncedSearch]);

  const openDuaDetail = async (item: DuaItem) => {
    setSelectedDua(item);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || item.id == null) return;
    setLoadingDetail(true);
    try {
      const res = await fetch(`${apiUrl}/duas/${item.id}`);
      if (res.ok) {
        const full = await res.json();
        setSelectedDua(full?.dua || full);
      }
    } catch {
      /* keep preview */
    } finally {
      setLoadingDetail(false);
    }
  };

  const openRandomDua = async () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    setLoadingDetail(true);
    try {
      const res = await fetch(`${apiUrl}/duas/random`);
      if (res.ok) {
        const json = await res.json();
        setSelectedDua(json?.dua || json);
      }
    } catch {
      /* ignore */
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (!selectedDua) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDua(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedDua]);

  const copyDua = async (d: DuaItem) => {
    const blocks = d.segments?.length ? d.segments : [d];
    const segText = blocks
      .map((s) => {
        const { enText, bnText, enPron, bnPron } = extractLangFields(s);
        return [
          s.arabic,
          enPron ? `Pronunciation (EN): ${enPron}` : '',
          enText ? `English: ${enText}` : '',
          bnPron ? `Pronunciation (BN): ${bnPron}` : '',
          bnText ? `Bengali: ${bnText}` : '',
        ]
          .filter(Boolean)
          .join('\n');
      })
      .join('\n\n---\n\n');
    const full = [d.title || d.titleBn, segText, d.reference ? `Reference: ${d.reference}` : ''].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(full);
      setCopiedId(String(d.id));
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      /* ignore */
    }
  };

  const catLabel = (c: DuaCategory) => {
    if (locale === 'bn' && c.bn) return c.bn;
    return c.en || c.name || c.bn || `Category ${c.id}`;
  };

  const activeCatObj = categories.find((c) => String(c.id) === activeCategory);
  const filteredCats = categories.filter((c) => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return true;
    return (c.en || '').toLowerCase().includes(q) || (c.bn || '').toLowerCase().includes(q) || (c.name || '').toLowerCase().includes(q);
  });

  const visibleDuas = showSavedOnly ? duas.filter((d) => savedIds.includes(String(d.id))) : duas;

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-20 transition-colors duration-300">
      {/* HEADER */}
      <section className="relative bg-gradient-to-b from-primary-50/70 via-white to-white dark:from-[#0E1E19] dark:via-[#0D1412] dark:to-[#0B0F0E] pt-10 sm:pt-14 pb-10 text-center border-b border-gray-100 dark:border-white/[0.06]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-medium mb-5">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">Dua Collection</span>
          </nav>

          <p dir="rtl" lang="ar" className="font-arabic text-3xl sm:text-4xl text-accent mb-2">
            حِصْنُ الْمُسْلِمِ
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] mb-3 tracking-tight"
          >
            Hisnul Muslim Duas
          </motion.h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-sm sm:text-base max-w-xl mx-auto mb-6">
            Browse 500+ authentic daily supplications across {categories.length || 18} categories with Arabic, English, and Bengali.
          </p>

          {/* Language Switcher */}
          <div className="inline-grid grid-cols-3 gap-1 p-1 rounded-2xl bg-gray-100 dark:bg-[#17201D] border border-black/[0.04] dark:border-white/[0.08] mb-6">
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

          {/* Unified Toolbar: Search + Category Dropdown + Random / Saved */}
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-3 text-left">
            {/* Search */}
            <label className="relative md:col-span-5">
              <span className="sr-only">Search Duas</span>
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-sm text-softgray dark:text-[#61736A] pointer-events-none"></i>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search duas..."
                className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-sm text-charcoal dark:text-[#F0F4F2] placeholder:text-softgray dark:placeholder:text-[#61736A] focus:outline-none focus:border-primary-400 dark:focus:border-emerald-400/50 transition-all shadow-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-softgray hover:text-charcoal dark:text-[#9CAE9E] dark:hover:text-white"
                >
                  <i className="fa-solid fa-circle-xmark text-sm"></i>
                </button>
              )}
            </label>

            {/* Category Dropdown */}
            <div ref={catDropdownRef} className="relative md:col-span-4">
              <button
                type="button"
                onClick={() => setIsCatOpen((o) => !o)}
                className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-sm font-medium text-charcoal dark:text-[#F0F4F2] flex items-center justify-between gap-2 hover:border-primary-400 dark:hover:border-emerald-400/40 transition-colors shadow-sm"
              >
                <span className="truncate flex items-center gap-2">
                  <i className="fa-solid fa-layer-group text-xs text-primary-600 dark:text-emerald-400 shrink-0"></i>
                  <span className="truncate">{activeCatObj ? catLabel(activeCatObj) : 'All Categories'}</span>
                </span>
                <i className={`fa-solid fa-chevron-down text-[11px] text-softgray transition-transform ${isCatOpen ? 'rotate-180' : ''}`}></i>
              </button>

              <AnimatePresence>
                {isCatOpen && (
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
                        value={catSearch}
                        onChange={(e) => setCatSearch(e.target.value)}
                        placeholder="Filter categories..."
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.07] text-xs text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-400"
                      />
                    </div>
                    <ul className="max-h-64 overflow-y-auto py-1.5">
                      {filteredCats.map((cat) => {
                        const isAct = String(cat.id) === activeCategory;
                        return (
                          <li key={cat.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCategory(String(cat.id));
                                setSearch('');
                                setPage(1);
                                setIsCatOpen(false);
                                setCatSearch('');
                              }}
                              className={`w-full px-4 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                                isAct
                                  ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                                  : 'text-charcoal dark:text-[#F0F4F2] hover:bg-gray-50 dark:hover:bg-[#17201D]'
                              }`}
                            >
                              <span className="truncate">{catLabel(cat)}</span>
                              {cat.duaCount != null && (
                                <span className="text-[11px] text-softgray dark:text-[#9CAE9E] tabular-nums shrink-0">
                                  {cat.duaCount}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                      {filteredCats.length === 0 && (
                        <li className="px-4 py-3 text-xs text-softgray text-center">No categories found</li>
                      )}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Quick Actions: Random + Saved */}
            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="button"
                onClick={openRandomDua}
                className="flex-1 h-11 px-3 rounded-2xl bg-white dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] hover:border-primary-400 dark:hover:border-emerald-400/40 flex items-center justify-center gap-1.5 transition-colors shadow-sm"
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
                Saved ({savedIds.length})
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* DUAS GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {activeCatObj && !debouncedSearch && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h2 className="text-lg sm:text-xl font-bold text-charcoal dark:text-[#F0F4F2]">
              {catLabel(activeCatObj)}
            </h2>
            <span className="text-xs font-semibold text-softgray dark:text-[#9CAE9E] tabular-nums">
              {totalCount} duas
            </span>
          </div>
        )}

        {loading ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-softgray dark:text-[#9CAE9E]">
            Loading duas...
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-black/[0.06] dark:border-white/[0.08] p-12 text-center text-red-500">
            {error}
          </div>
        ) : visibleDuas.length === 0 ? (
          <div className="bg-white/70 dark:bg-[#121816]/70 rounded-3xl border border-gray-100 dark:border-white/[0.08] p-12 text-center">
            <p className="text-softgray dark:text-[#9CAE9E] mb-3">
              {showSavedOnly
                ? 'No saved duas in this view. Tap the bookmark icon on any dua to save it.'
                : debouncedSearch
                  ? `No duas found for “${debouncedSearch}”.`
                  : 'No duas available in this category.'}
            </p>
            {(debouncedSearch || showSavedOnly) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setShowSavedOnly(false);
                }}
                className="text-sm font-semibold text-primary-700 dark:text-emerald-400 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleDuas.map((dua) => {
                const isSaved = savedIds.includes(String(dua.id));
                const { enText, bnText } = extractLangFields(dua);
                return (
                  <div
                    key={dua.id}
                    onClick={() => openDuaDetail(dua)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openDuaDetail(dua);
                      }
                    }}
                    className="bg-white dark:bg-[#121816] border border-gray-100 dark:border-white/[0.08] rounded-2xl p-5 hover:border-primary-300 dark:hover:border-emerald-400/35 dark:hover:bg-[#17201D] hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(0,0,0,0.06)] dark:hover:shadow-none transition-all duration-300 flex flex-col justify-between cursor-pointer group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 tabular-nums">
                          #{dua.id}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSave(dua.id);
                          }}
                          aria-label={isSaved ? 'Remove bookmark' : 'Bookmark dua'}
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-colors ${
                            isSaved
                              ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]'
                              : 'bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#61736A] hover:text-primary-600'
                          }`}
                        >
                          <i className={`fa-${isSaved ? 'solid' : 'regular'} fa-bookmark text-[11px]`}></i>
                        </button>
                      </div>

                      {(dua.title || dua.titleBn) && (
                        <h3 className="font-bold text-base text-charcoal dark:text-[#F0F4F2] group-hover:text-primary-700 dark:group-hover:text-emerald-300 transition-colors mb-3 line-clamp-2">
                          {dua.title || dua.titleBn}
                        </h3>
                      )}

                      {dua.arabic && (
                        <p dir="rtl" lang="ar" className="font-arabic text-2xl text-charcoal dark:text-[#F0F4F2] leading-[2] text-right mb-3 line-clamp-2">
                          {dua.arabic}
                        </p>
                      )}

                      {displayLang !== 'bn' && enText && (
                        <p className="text-xs sm:text-sm text-charcoal dark:text-[#F0F4F2] line-clamp-2 leading-relaxed mb-1.5">
                          {enText}
                        </p>
                      )}

                      {displayLang !== 'en' && bnText && (
                        <p className="text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] line-clamp-2 leading-relaxed">
                          {bnText}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between text-xs">
                      <span className="text-softgray dark:text-[#61736A] truncate max-w-[70%]">
                        {dua.reference || 'Hisnul Muslim'}
                      </span>
                      <span className="font-semibold text-primary-700 dark:text-emerald-400 inline-flex items-center gap-1">
                        Read <i className="fa-solid fa-arrow-right text-[9px] group-hover:translate-x-0.5 transition-transform"></i>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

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
          </>
        )}
      </section>

      {/* CLEAN DETAIL READER MODAL */}
      <AnimatePresence>
        {selectedDua && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setSelectedDua(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto bg-white dark:bg-[#121816] border border-black/[0.06] dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl"
            >
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between gap-2 pb-4 mb-6 border-b border-black/[0.06] dark:border-white/[0.07]">
                <span className="px-3 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/70 border border-primary-100 dark:border-emerald-500/20 text-xs font-bold text-primary-700 dark:text-emerald-300 tabular-nums">
                  Dua #{selectedDua.id}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSave(selectedDua.id)}
                    className={`h-9 px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      savedIds.includes(String(selectedDua.id))
                        ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]'
                        : 'bg-gray-100 dark:bg-[#17201D] text-charcoal dark:text-[#F0F4F2]'
                    }`}
                  >
                    <i className={`fa-${savedIds.includes(String(selectedDua.id)) ? 'solid' : 'regular'} fa-bookmark`}></i>
                    {savedIds.includes(String(selectedDua.id)) ? 'Saved' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyDua(selectedDua)}
                    className="h-9 px-3.5 rounded-full bg-gray-100 dark:bg-[#17201D] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] hover:bg-gray-200 dark:hover:bg-primary-900/50 flex items-center gap-1.5 transition-colors"
                  >
                    <i className={`fa-regular ${copiedId === String(selectedDua.id) ? 'fa-circle-check text-emerald-500' : 'fa-copy'}`}></i>
                    {copiedId === String(selectedDua.id) ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDua(null)}
                    aria-label="Close"
                    className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#9CAE9E] hover:text-charcoal dark:hover:text-white flex items-center justify-center transition-colors"
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                </div>
              </div>

              {(selectedDua.title || selectedDua.titleBn) && (
                <h2 className="text-xl sm:text-2xl font-bold text-charcoal dark:text-[#F0F4F2] mb-6 leading-snug">
                  {selectedDua.title || selectedDua.titleBn}
                </h2>
              )}

              {loadingDetail ? (
                <p className="text-sm text-softgray dark:text-[#9CAE9E] py-8 text-center">Loading full dua...</p>
              ) : (
                <div className="space-y-6">
                  {(selectedDua.segments && selectedDua.segments.length > 0
                    ? selectedDua.segments
                    : [selectedDua]
                  ).map((seg, idx) => {
                    const { enText, bnText, enPron, bnPron } = extractLangFields(seg);
                    return (
                      <div key={idx} className="space-y-4">
                        {seg.arabic && (
                          <div className="rounded-2xl bg-primary-50/50 dark:bg-[#17201D] border border-primary-100/70 dark:border-white/[0.06] p-5 sm:p-6">
                            <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-3xl text-charcoal dark:text-[#F0F4F2] leading-[2.1] text-right">
                              {seg.arabic}
                            </p>
                          </div>
                        )}

                        {displayLang !== 'bn' && (enPron || enText) && (
                          <div className="rounded-2xl bg-gray-50/80 dark:bg-[#17201D]/60 border border-black/[0.04] dark:border-white/[0.05] p-4 space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
                              English
                            </p>
                            {enPron && (
                              <p className="text-sm italic text-primary-700 dark:text-emerald-300 leading-relaxed">
                                {enPron}
                              </p>
                            )}
                            {enText && (
                              <p className="text-sm sm:text-base text-charcoal dark:text-[#F0F4F2] leading-relaxed">
                                {enText}
                              </p>
                            )}
                          </div>
                        )}

                        {displayLang !== 'en' && (bnPron || bnText) && (
                          <div className="rounded-2xl bg-gray-50/80 dark:bg-[#17201D]/60 border border-black/[0.04] dark:border-white/[0.05] p-4 space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-primary-700 dark:text-emerald-400">
                              বাংলা
                            </p>
                            {bnPron && bnPron !== bnText && (
                              <p className="text-sm text-primary-700 dark:text-emerald-300 leading-relaxed">
                                {bnPron}
                              </p>
                            )}
                            {bnText && (
                              <p className="text-sm sm:text-base text-softgray dark:text-[#9CAE9E] leading-relaxed">
                                {bnText}
                              </p>
                            )}
                          </div>
                        )}

                        {seg.reference && (
                          <p className="px-1 text-xs text-softgray dark:text-[#61736A]">
                            <strong className="text-charcoal dark:text-[#9CAE9E]">Reference:</strong> {seg.reference}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
