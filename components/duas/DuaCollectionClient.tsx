"use client";
import { useState, useEffect, useRef } from 'react';
import { useLocale } from '@/components/LocaleLink';
import {
  ARABIC_SIZES,
  type DisplayLang,
  type DuaCategory,
  type DuaItem,
  type DuaSegment,
  extractLangFields,
  formatRefText,
} from './types';
import DuaToolbar from './DuaToolbar';
import DuaCard from './DuaCard';
import DuaCategorySheet from './DuaCategorySheet';
import DuaReaderModal from './DuaReaderModal';

export type { DuaCategory, DuaItem, DuaSegment };

const SAVED_DUAS_KEY = 'saved-duas-ids';
const SAVED_DUA_ITEMS_KEY = 'saved-duas-items';
const ARABIC_SIZE_KEY = 'dua-arabic-size';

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
  const [randomLoading, setRandomLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedItemsMap, setSavedItemsMap] = useState<Record<string, DuaItem>>({});
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [displayLang, setDisplayLang] = useState<DisplayLang>('bn');
  const [arabicSizeIdx, setArabicSizeIdx] = useState<number>(1);
  const urlHydratedRef = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_DUAS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed.map(String));
      }
      const rawItems = localStorage.getItem(SAVED_DUA_ITEMS_KEY);
      if (rawItems) {
        const parsedItems = JSON.parse(rawItems);
        if (parsedItems && typeof parsedItems === 'object') setSavedItemsMap(parsedItems);
      }
      const savedSize = localStorage.getItem(ARABIC_SIZE_KEY);
      if (savedSize != null) {
        const idx = Number(savedSize);
        if (idx >= 0 && idx < ARABIC_SIZES.length) setArabicSizeIdx(idx);
      }
    } catch {
      /* ignore */
    }

    // Hydration-safe URL query restore
    try {
      const sp = new URLSearchParams(window.location.search);
      const urlCat = sp.get('category');
      const urlPage = Number(sp.get('page'));
      if (urlCat) setActiveCategory(urlCat);
      if (urlPage > 1 && Number.isFinite(urlPage)) setPage(urlPage);
    } catch {
      /* ignore */
    } finally {
      urlHydratedRef.current = true;
    }
  }, []);

  // Silent URL query sync
  useEffect(() => {
    if (!urlHydratedRef.current) return;
    try {
      const sp = new URLSearchParams();
      if (activeCategory) sp.set('category', activeCategory);
      if (page > 1) sp.set('page', String(page));
      const qs = sp.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      /* ignore */
    }
  }, [activeCategory, page]);

  useEffect(() => {
    const hasOverlay = Boolean(selectedDua || isCatOpen);
    if (!hasOverlay) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedDua, isCatOpen]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target as Node)) {
        setIsCatOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const changeArabicSize = (delta: number) => {
    setArabicSizeIdx((prev) => {
      const next = Math.max(0, Math.min(ARABIC_SIZES.length - 1, prev + delta));
      try {
        localStorage.setItem(ARABIC_SIZE_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const toggleSave = (id: string | number) => {
    const key = String(id);
    const isRemoving = savedIds.includes(key);
    const matchedItem =
      duas.find((d) => String(d.id) === key) ||
      (selectedDua && String(selectedDua.id) === key ? selectedDua : undefined);

    setSavedIds((prev) => {
      const next = isRemoving ? prev.filter((x) => x !== key) : [...prev, key];
      try {
        localStorage.setItem(SAVED_DUAS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

    setSavedItemsMap((prev) => {
      const next = { ...prev };
      if (isRemoving) {
        delete next[key];
      } else if (matchedItem) {
        next[key] = matchedItem;
      }
      try {
        localStorage.setItem(SAVED_DUA_ITEMS_KEY, JSON.stringify(next));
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
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : 'Could not load duas.');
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
    const { enText, bnText } = extractLangFields(item);
    const hasFullContent = Boolean(item.arabic && (enText || bnText));
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || item.id == null) return;
    if (!hasFullContent) setLoadingDetail(true);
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
    if (!apiUrl || randomLoading) return;
    setRandomLoading(true);
    try {
      const res = await fetch(`${apiUrl}/duas/random`);
      if (res.ok) {
        const json = await res.json();
        setSelectedDua(json?.dua || json);
      }
    } catch {
      /* ignore */
    } finally {
      setRandomLoading(false);
    }
  };

  const copyDua = async (d: DuaItem) => {
    const { enTitle, bnTitle, enText: topEnText, enPron: topEnPron, enRef, bnRef } = extractLangFields(d);
    const titleLine = [enTitle, bnTitle && bnTitle !== enTitle ? bnTitle : ''].filter(Boolean).join(' — ');
    const rawSegs = d.segments?.length ? d.segments : [d];
    const blocks =
      rawSegs.length === 1 && d.segments?.length === 1
        ? [{ ...d, ...d.segments[0], en: d.segments[0].en || d.en, bn: d.segments[0].bn || d.bn, pronunciation: d.segments[0].pronunciation || d.pronunciation }]
        : rawSegs;
    let hasSegEn = false;
    const segText = blocks
      .map((s) => {
        const { enText, bnText, enPron, bnPron } = extractLangFields(s);
        if (enText || enPron) hasSegEn = true;
        const seg = s as DuaSegment;
        const topLine = displayLang === 'en' ? seg.enTop || seg.top : displayLang === 'bn' ? seg.top || seg.enTop : [seg.enTop, seg.top !== seg.enTop ? seg.top : ''].filter(Boolean).join('\n');
        const bottomLine = displayLang === 'en' ? seg.enBottom || seg.bottom : displayLang === 'bn' ? seg.bottom || seg.enBottom : [seg.enBottom, seg.bottom !== seg.enBottom ? seg.bottom : ''].filter(Boolean).join('\n');
        return [
          topLine,
          s.arabic,
          displayLang !== 'bn' && enPron ? `Pronunciation (EN): ${enPron}` : '',
          displayLang !== 'bn' && enText ? `English: ${enText}` : '',
          displayLang !== 'en' && bnPron && bnPron !== bnText ? `Pronunciation (BN): ${bnPron}` : '',
          displayLang !== 'en' && bnText ? `Bengali: ${bnText}` : '',
          bottomLine,
        ]
          .filter(Boolean)
          .join('\n');
      })
      .join('\n\n---\n\n');
    const fallbackEn =
      !hasSegEn && displayLang !== 'bn' && (topEnPron || topEnText)
        ? [topEnPron ? `Pronunciation (EN): ${topEnPron}` : '', topEnText ? `English: ${topEnText}` : ''].filter(Boolean).join('\n')
        : '';
    const refText = formatRefText(enRef, bnRef, displayLang);
    const full = [titleLine, segText, fallbackEn, refText ? `Reference: ${refText}` : ''].filter(Boolean).join('\n\n');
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

  const selectCategory = (catId: string) => {
    setActiveCategory(catId);
    setSearch('');
    setShowSavedOnly(false);
    setPage(1);
    setIsCatOpen(false);
    setCatSearch('');
  };

  const activeCatObj = categories.find((c) => String(c.id) === activeCategory);
  const filteredCats = categories.filter((c) => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return true;
    return (c.en || '').toLowerCase().includes(q) || (c.bn || '').toLowerCase().includes(q) || (c.name || '').toLowerCase().includes(q);
  });

  const visibleDuas = showSavedOnly
    ? savedIds
        .map((id) => savedItemsMap[id] || duas.find((d) => String(d.id) === id))
        .filter((d): d is DuaItem => Boolean(d))
    : duas;

  const currentModalIndex = selectedDua ? visibleDuas.findIndex((d) => String(d.id) === String(selectedDua.id)) : -1;

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-24 sm:pb-20 transition-colors duration-300">
      <DuaToolbar
        categories={categories}
        activeCategory={activeCategory}
        activeCatObj={activeCatObj}
        filteredCats={filteredCats}
        onSelectCategory={selectCategory}
        catLabel={catLabel}
        isCatOpen={isCatOpen}
        onToggleCatOpen={() => setIsCatOpen((o) => !o)}
        catSearch={catSearch}
        onCatSearchChange={setCatSearch}
        catDropdownRef={catDropdownRef}
        search={search}
        onSearchChange={setSearch}
        debouncedSearch={debouncedSearch}
        displayLang={displayLang}
        onChangeDisplayLang={setDisplayLang}
        onOpenRandom={openRandomDua}
        randomLoading={randomLoading}
        showSavedOnly={showSavedOnly}
        onToggleSavedOnly={() => setShowSavedOnly((s) => !s)}
        savedCount={savedIds.length}
      />

      {/* DUAS GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8">
        {activeCatObj && !debouncedSearch && !showSavedOnly && (
          <div className="flex items-center justify-between gap-2 mb-4 sm:mb-5">
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-bold text-charcoal dark:text-[#F0F4F2] truncate">
                {catLabel(activeCatObj)}
              </h2>
              {displayLang === 'both' && activeCatObj.bn && activeCatObj.en && activeCatObj.bn !== activeCatObj.en && (
                <p className="text-xs text-softgray dark:text-[#9CAE9E] truncate">
                  {locale === 'bn' ? activeCatObj.en : activeCatObj.bn}
                </p>
              )}
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded-full bg-primary-100/70 dark:bg-[#17201D] text-[11px] font-semibold text-primary-700 dark:text-emerald-300 tabular-nums">
              {totalCount} duas
            </span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-white/80 dark:bg-[#121816] border border-primary-100/70 dark:border-white/[0.07] rounded-3xl p-5 animate-pulse space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="h-6 w-12 rounded-lg bg-primary-100 dark:bg-[#1C2622]" />
                  <div className="h-8 w-8 rounded-full bg-primary-100 dark:bg-[#1C2622]" />
                </div>
                <div className="h-5 w-3/4 rounded-lg bg-primary-100/80 dark:bg-[#1C2622]" />
                <div className="h-20 rounded-2xl bg-primary-50 dark:bg-[#17201D]" />
                <div className="h-4 w-full rounded bg-primary-100/60 dark:bg-[#1C2622]" />
                <div className="h-4 w-2/3 rounded bg-primary-100/60 dark:bg-[#1C2622]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-red-200/70 dark:border-red-500/20 p-10 text-center text-red-600 dark:text-red-400">
            <i className="fa-solid fa-circle-exclamation text-2xl mb-2 block"></i>
            <p className="text-sm font-medium">{error}</p>
          </div>
        ) : visibleDuas.length === 0 ? (
          <div className="bg-white/80 dark:bg-[#121816]/80 rounded-3xl border border-primary-100 dark:border-white/[0.08] p-10 sm:p-12 text-center">
            <i className="fa-solid fa-hands-praying text-2xl text-accent mb-3 block"></i>
            <p className="text-sm sm:text-base text-softgray dark:text-[#9CAE9E] mb-4">
              {showSavedOnly
                ? 'No saved duas yet. Tap the bookmark icon on any dua to save it.'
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
                className="px-4 py-2 rounded-xl bg-primary-700 text-white text-xs sm:text-sm font-semibold hover:bg-primary-600 transition-colors"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {visibleDuas.map((dua, idx) => (
                <DuaCard
                  key={`${dua.id}-${idx}`}
                  dua={dua}
                  displayLang={displayLang}
                  isSaved={savedIds.includes(String(dua.id))}
                  isCopied={copiedId === String(dua.id)}
                  onOpen={() => openDuaDetail(dua)}
                  onCopy={() => copyDua(dua)}
                  onToggleSave={() => toggleSave(dua.id)}
                />
              ))}
            </div>

            {totalPages > 1 && !showSavedOnly && (
              <div className="mt-8 sm:mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="h-10 px-4 rounded-xl bg-white dark:bg-[#121816] border border-primary-200/80 dark:border-white/[0.08] text-xs sm:text-sm font-semibold text-charcoal dark:text-[#F0F4F2] disabled:opacity-40 hover:border-primary-400 transition-colors shadow-sm"
                >
                  ← Previous
                </button>
                <span className="text-xs sm:text-sm font-semibold text-softgray dark:text-[#9CAE9E] tabular-nums px-2">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="h-10 px-4 rounded-xl bg-primary-700 dark:bg-primary-600 text-xs sm:text-sm font-semibold text-white disabled:opacity-40 hover:bg-primary-600 transition-colors shadow-sm"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <DuaCategorySheet
        isOpen={isCatOpen}
        onClose={() => setIsCatOpen(false)}
        catSearch={catSearch}
        onCatSearchChange={setCatSearch}
        filteredCats={filteredCats}
        activeCategory={activeCategory}
        onSelectCategory={selectCategory}
        catLabel={catLabel}
        locale={locale}
      />

      <DuaReaderModal
        selectedDua={selectedDua}
        displayLang={displayLang}
        onChangeDisplayLang={setDisplayLang}
        arabicSizeIdx={arabicSizeIdx}
        onChangeArabicSize={changeArabicSize}
        loadingDetail={loadingDetail}
        isSaved={selectedDua ? savedIds.includes(String(selectedDua.id)) : false}
        isCopied={selectedDua ? copiedId === String(selectedDua.id) : false}
        currentIndex={currentModalIndex}
        totalInView={visibleDuas.length}
        onClose={() => setSelectedDua(null)}
        onToggleSave={() => selectedDua && toggleSave(selectedDua.id)}
        onCopy={() => selectedDua && copyDua(selectedDua)}
        onPrev={() => currentModalIndex > 0 && openDuaDetail(visibleDuas[currentModalIndex - 1])}
        onNext={() => currentModalIndex >= 0 && currentModalIndex < visibleDuas.length - 1 && openDuaDetail(visibleDuas[currentModalIndex + 1])}
      />
    </div>
  );
}
