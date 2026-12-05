"use client";
import { useState, useEffect, useRef } from 'react';
import { useLocale } from '@/components/LocaleLink';
import {
  ARABIC_SIZES,
  type BookViewMode,
  type BrowseMode,
  type DisplayLang,
  type HadithCollection,
  type HadithItem,
  type HadithSection,
  type HadithTopicCategory,
  extractHadithFields,
} from './types';
import HadithToolbar from './HadithToolbar';
import HadithBookCard from './HadithBookCard';
import HadithBookIndex from './HadithBookIndex';
import HadithFlipBook from './HadithFlipBook';
import HadithPickerSheet from './HadithPickerSheet';
import HadithBookReaderModal from './HadithBookReaderModal';

export type { HadithCollection, HadithItem, HadithSection, HadithTopicCategory };

const SAVED_HADITHS_KEY = 'saved-hadiths-keys';
const SAVED_HADITH_ITEMS_KEY = 'saved-hadiths-items';
const ARABIC_SIZE_KEY = 'hadith-arabic-size';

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
  const [browseMode, setBrowseMode] = useState<BrowseMode>('books');
  const [viewMode, setViewMode] = useState<BookViewMode>('book');

  const [collections, setCollections] = useState<HadithCollection[]>(initialCollections);
  const [activeBook, setActiveBook] = useState<string>(initialCollections[0]?.id || 'bukhari');
  const [sections, setSections] = useState<HadithSection[]>(initialSections);
  const [activeSection, setActiveSection] = useState<string>(
    initialSections[0] ? String(initialSections[0].section ?? initialSections[0].id ?? initialSections[0].number ?? 1) : '1'
  );

  const [topics, setTopics] = useState<HadithTopicCategory[]>([]);
  const [activeTopic, setActiveTopic] = useState<string>('');
  const [topicsLoading, setTopicsLoading] = useState(false);

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const pickerRef = useRef<HTMLDivElement>(null);

  const [hadiths, setHadiths] = useState<HadithItem[]>(initialHadiths);
  const [page, setPage] = useState(initialPagination?.page || 1);
  const [totalPages, setTotalPages] = useState(initialPagination?.pages || 1);
  const [totalCount, setTotalCount] = useState(initialPagination?.total || initialHadiths.length);
  const [loading, setLoading] = useState(initialHadiths.length === 0);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchAllBooks, setSearchAllBooks] = useState(false);

  const [displayLang, setDisplayLang] = useState<DisplayLang>('bn');
  const [arabicSizeIdx, setArabicSizeIdx] = useState<number>(1);
  const [selectedHadith, setSelectedHadith] = useState<HadithItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<string[]>([]);
  const [savedItemsMap, setSavedItemsMap] = useState<Record<string, HadithItem>>({});
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const urlHydratedRef = useRef(false);
  const pendingSectionRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_HADITHS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedKeys(parsed.map(String));
      }
      const rawItems = localStorage.getItem(SAVED_HADITH_ITEMS_KEY);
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
      const urlMode = sp.get('mode');
      const urlBook = sp.get('book');
      const urlSection = sp.get('section');
      const urlTopic = sp.get('topic');
      const urlPage = Number(sp.get('page'));
      const urlView = sp.get('view');

      if (urlMode === 'topics') {
        setBrowseMode('topics');
        if (urlTopic) setActiveTopic(urlTopic);
        if (urlView === 'index' || urlView === 'cards') setViewMode(urlView);
        else setViewMode('cards');
      } else if (urlBook) {
        setActiveBook(urlBook);
        if (urlSection) {
          pendingSectionRef.current = urlSection;
          setActiveSection(urlSection);
        }
        if (urlView === 'book' || urlView === 'index' || urlView === 'cards') setViewMode(urlView);
      } else if (urlSection) {
        pendingSectionRef.current = urlSection;
        setActiveSection(urlSection);
      }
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
      if (browseMode === 'topics') {
        sp.set('mode', 'topics');
        if (activeTopic) sp.set('topic', activeTopic);
      } else {
        if (activeBook) sp.set('book', activeBook);
        if (activeSection) sp.set('section', activeSection);
      }
      if (page > 1) sp.set('page', String(page));
      if (viewMode !== 'book') sp.set('view', viewMode);
      const qs = sp.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      /* ignore */
    }
  }, [browseMode, activeBook, activeSection, activeTopic, page, viewMode]);

  useEffect(() => {
    const hasOverlay = Boolean(selectedHadith || isPickerOpen);
    if (!hasOverlay) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedHadith, isPickerOpen]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setIsPickerOpen(false);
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

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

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
      .catch(() => { });
  }, [collections.length]);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || !activeBook || browseMode !== 'books') return;
    let active = true;
    fetch(`${apiUrl}/hadiths/${encodeURIComponent(activeBook)}/sections`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const list: HadithSection[] = Array.isArray(json?.sections) ? json.sections : Array.isArray(json) ? json : [];
        setSections(list);
        if (list.length > 0) {
          if (pendingSectionRef.current) {
            setActiveSection(pendingSectionRef.current);
            pendingSectionRef.current = null;
          } else {
            const firstId = String(list[0].section ?? list[0].id ?? list[0].number ?? 1);
            setActiveSection(firstId);
            setPage(1);
          }
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [activeBook, browseMode]);

  useEffect(() => {
    if (browseMode !== 'topics' || topics.length > 0) return;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    let active = true;
    setTopicsLoading(true);
    fetch(`${apiUrl}/hadiths/topics`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const list: HadithTopicCategory[] = Array.isArray(json?.topics) ? json.topics : Array.isArray(json) ? json : [];
        setTopics(list);
        if (list.length > 0) {
          setActiveTopic((prev) => prev || String(list[0].id));
          setPage(1);
        }
      })
      .catch(() => { })
      .finally(() => {
        if (active) setTopicsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [browseMode, topics.length]);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) {
      setLoading(false);
      return;
    }
    if (browseMode === 'topics' && !activeTopic) return;
    if (browseMode === 'books' && !activeBook) return;

    let active = true;
    const loadHadiths = async () => {
      setLoading(true);
      setError(null);
      try {
        let url = '';
        if (debouncedSearch) {
          const params = new URLSearchParams({
            q: debouncedSearch,
            book: browseMode === 'books' && !searchAllBooks ? activeBook : 'all',
            page: String(page),
            limit: '12',
          });
          url = `${apiUrl}/hadiths/search?${params.toString()}`;
        } else if (browseMode === 'topics') {
          const params = new URLSearchParams({ page: String(page), limit: '12' });
          url = `${apiUrl}/hadiths/topics/${encodeURIComponent(activeTopic)}?${params.toString()}`;
        } else {
          const params = new URLSearchParams({ page: String(page), limit: '12' });
          if (activeSection) params.set('section', activeSection);
          url = `${apiUrl}/hadiths/${encodeURIComponent(activeBook)}?${params.toString()}`;
        }

        const res = await fetch(url);
        if (!res.ok) throw new Error(`Could not load hadiths (error ${res.status}).`);
        const json = await res.json();
        if (!active) return;

        const list = Array.isArray(json?.hadiths)
          ? json.hadiths
          : Array.isArray(json?.data)
            ? json.data
            : Array.isArray(json)
              ? json
              : [];
        setHadiths(list);
        setTotalPages(json?.pagination?.pages || json?.pages || 1);
        setTotalCount(json?.pagination?.total || json?.total || list.length);
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : 'Could not load hadiths.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHadiths();
    return () => {
      active = false;
    };
  }, [browseMode, activeBook, activeSection, activeTopic, page, debouncedSearch, searchAllBooks]);

  const openHadithDetail = async (item: HadithItem) => {
    setSelectedHadith(item);
    const { enText, bnText } = extractHadithFields(item);
    const isTopicItem = browseMode === 'topics' && item.id != null && !enText && !bnText && !item.arabic;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || !isTopicItem) return;

    setLoadingDetail(true);
    try {
      const res = await fetch(`${apiUrl}/hadiths/topic/${encodeURIComponent(String(item.id))}`);
      if (res.ok) {
        const full = await res.json();
        setSelectedHadith(full?.hadith || full);
      }
    } catch {
      /* keep preview */
    } finally {
      setLoadingDetail(false);
    }
  };

  const openRandomHadith = async () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || !activeBook) return;
    setLoadingDetail(true);
    try {
      const res = await fetch(`${apiUrl}/hadiths/${encodeURIComponent(activeBook)}/random`);
      if (res.ok) {
        const json = await res.json();
        const item: HadithItem = json?.hadith || json;
        if (item) setSelectedHadith(item);
      }
    } catch {
      /* ignore */
    } finally {
      setLoadingDetail(false);
    }
  };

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

  const makeKey = (h: HadithItem) => {
    const { num } = extractHadithFields(h);
    return h.id != null && browseMode === 'topics' ? `topic:${h.id}` : `${h.book || activeBook}:${num}`;
  };

  const toggleSave = (key: string) => {
    const isRemoving = savedKeys.includes(key);
    const matchedItem =
      hadiths.find((h) => makeKey(h) === key) ||
      (selectedHadith && makeKey(selectedHadith) === key ? selectedHadith : undefined);

    setSavedKeys((prev) => {
      const next = isRemoving ? prev.filter((x) => x !== key) : [...prev, key];
      try {
        localStorage.setItem(SAVED_HADITHS_KEY, JSON.stringify(next));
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
        next[key] = {
          id: matchedItem.id,
          book: matchedItem.book || activeBook,
          bookName: matchedItem.bookName || collections.find((c) => c.id === (matchedItem.book || activeBook))?.name,
          hadithNumber: matchedItem.hadithNumber ?? matchedItem.number,
          arabic: matchedItem.arabic,
          en: matchedItem.en,
          bn: matchedItem.bn,
          enTitle: matchedItem.enTitle,
          bnTitle: matchedItem.bnTitle,
          pronunciation: matchedItem.pronunciation,
          reference: matchedItem.reference,
          grades: matchedItem.grades,
        };
      }
      try {
        localStorage.setItem(SAVED_HADITH_ITEMS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const copyHadith = async (h: HadithItem) => {
    const { num, enTitle, bnTitle, enText, bnText, enPron, bnPron, enExplanation, bnExplanation, refStr } = extractHadithFields(h);
    const k = makeKey(h);
    const bookName = h.bookName || collections.find((c) => c.id === (h.book || activeBook))?.name || activeBook;
    const text = [
      enTitle || bnTitle ? `${enTitle || ''}${enTitle && bnTitle && bnTitle !== enTitle ? ` — ${bnTitle}` : bnTitle || ''}` : `${bookName} — Hadith #${num}`,
      h.arabic,
      enPron ? `Pronunciation (EN): ${enPron}` : '',
      enText ? `English: ${enText}` : '',
      enExplanation ? `Explanation: ${enExplanation}` : '',
      bnPron ? `Pronunciation (BN): ${bnPron}` : '',
      bnText ? `Bengali: ${bnText}` : '',
      bnExplanation ? `ব্যাখ্যা: ${bnExplanation}` : '',
      refStr ? `Reference: ${refStr}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(k);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      /* ignore */
    }
  };

  const bookLabel = (c: HadithCollection) => (locale === 'bn' && c.bnName ? c.bnName : c.name);
  const sectionLabel = (s: HadithSection) => {
    if (locale === 'bn' && s.bnTitle) return s.bnTitle;
    if (locale === 'bn' && s.bn) return s.bn;
    return s.title || s.en || s.name || s.bnTitle || s.bn || `Section ${s.section ?? s.id ?? s.number ?? ''}`;
  };
  const topicLabel = (t: HadithTopicCategory) => (locale === 'bn' && t.bn ? t.bn : t.en || t.bn || `Topic ${t.id}`);

  const activeBookObj = collections.find((c) => c.id === activeBook);
  const activeSectionObj = sections.find((s) => String(s.section ?? s.id ?? s.number ?? '') === activeSection);
  const activeTopicObj = topics.find((t) => String(t.id) === activeTopic);

  const filteredSections = sections.filter((s) => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.title || '').toLowerCase().includes(q) ||
      (s.bnTitle || '').toLowerCase().includes(q) ||
      (s.en || '').toLowerCase().includes(q) ||
      (s.bn || '').toLowerCase().includes(q) ||
      (s.name || '').toLowerCase().includes(q) ||
      String(s.section ?? s.id ?? s.number ?? '').includes(q)
    );
  });

  const filteredTopics = topics.filter((t) => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return (t.en || '').toLowerCase().includes(q) || (t.bn || '').toLowerCase().includes(q) || String(t.id).includes(q);
  });

  const visibleHadiths = showSavedOnly
    ? savedKeys
        .map((k) => savedItemsMap[k] || hadiths.find((h) => makeKey(h) === k))
        .filter((h): h is HadithItem => Boolean(h))
    : hadiths;
  const currentModalIndex = selectedHadith ? visibleHadiths.findIndex((h) => makeKey(h) === makeKey(selectedHadith)) : -1;

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-24 sm:pb-20 transition-colors duration-300">
      <HadithToolbar
        collections={collections}
        activeBook={activeBook}
        onSelectBook={(id) => {
          setActiveBook(id);
          setSearchQuery('');
          setShowSavedOnly(false);
          setPage(1);
        }}
        bookLabel={bookLabel}
        topics={topics}
        activeTopic={activeTopic}
        activeTopicObj={activeTopicObj}
        onSelectTopic={(id) => {
          setActiveTopic(id);
          setSearchQuery('');
          setShowSavedOnly(false);
          setPage(1);
          setIsPickerOpen(false);
          setPickerSearch('');
        }}
        topicLabel={topicLabel}
        topicsLoading={topicsLoading}
        filteredTopics={filteredTopics}
        activeSection={activeSection}
        activeSectionObj={activeSectionObj}
        onSelectSection={(id) => {
          setActiveSection(id);
          setSearchQuery('');
          setPage(1);
          setIsPickerOpen(false);
          setPickerSearch('');
        }}
        sectionLabel={sectionLabel}
        filteredSections={filteredSections}
        browseMode={browseMode}
        onChangeBrowseMode={(mode) => {
          setBrowseMode(mode);
          setSearchQuery('');
          setShowSavedOnly(false);
          setPage(1);
          if (mode === 'topics' && viewMode === 'book') setViewMode('cards');
        }}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        debouncedSearch={debouncedSearch}
        searchAllBooks={searchAllBooks}
        onToggleSearchAllBooks={() => {
          setSearchAllBooks((s) => !s);
          setPage(1);
        }}
        displayLang={displayLang}
        onChangeDisplayLang={setDisplayLang}
        isPickerOpen={isPickerOpen}
        onTogglePicker={() => setIsPickerOpen((o) => !o)}
        pickerSearch={pickerSearch}
        onPickerSearchChange={setPickerSearch}
        pickerRef={pickerRef}
        onOpenRandom={openRandomHadith}
        showSavedOnly={showSavedOnly}
        onToggleSavedOnly={() => setShowSavedOnly((s) => !s)}
        savedCount={savedKeys.length}
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8">
        <div className="flex items-center justify-between gap-2 mb-4 sm:mb-5">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-bold text-charcoal dark:text-[#F0F4F2] truncate">
              {debouncedSearch
                ? `Search: “${debouncedSearch}”`
                : browseMode === 'topics'
                  ? activeTopicObj
                    ? topicLabel(activeTopicObj)
                    : 'Topic Hadiths'
                  : activeBookObj
                    ? bookLabel(activeBookObj)
                    : 'Hadiths'}
            </h2>
            {!debouncedSearch && browseMode === 'books' && activeSectionObj && (
              <p className="text-xs text-softgray dark:text-[#9CAE9E] truncate">
                Chapter {activeSection}: {sectionLabel(activeSectionObj)}
              </p>
            )}
          </div>
          <span className="shrink-0 px-2.5 py-1 rounded-full bg-primary-100/70 dark:bg-[#17201D] text-[11px] font-semibold text-primary-700 dark:text-emerald-300 tabular-nums">
            {totalCount} hadiths
          </span>
        </div>

        {loading || (browseMode === 'topics' && topicsLoading && hadiths.length === 0) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="bg-[#FCF9F2]/80 dark:bg-[#121816] border border-accent/20 dark:border-white/[0.07] rounded-3xl p-5 animate-pulse space-y-4"
              >
                <div className="flex justify-between">
                  <div className="h-6 w-24 rounded-full bg-primary-100 dark:bg-[#1C2622]" />
                  <div className="h-8 w-16 rounded-full bg-primary-100 dark:bg-[#1C2622]" />
                </div>
                <div className="h-20 rounded-2xl bg-white/80 dark:bg-[#17201D]" />
                <div className="h-4 w-full rounded bg-primary-100/60 dark:bg-[#1C2622]" />
                <div className="h-4 w-3/4 rounded bg-primary-100/60 dark:bg-[#1C2622]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-red-200/70 dark:border-red-500/20 p-10 text-center text-red-600 dark:text-red-400">
            <i className="fa-solid fa-circle-exclamation text-2xl mb-2 block"></i>
            <p className="text-sm font-medium">{error}</p>
          </div>
        ) : visibleHadiths.length === 0 ? (
          <div className="bg-[#FCF9F2] dark:bg-[#121816]/80 rounded-3xl border border-accent/25 dark:border-white/[0.08] p-10 sm:p-12 text-center">
            <i className="fa-solid fa-scroll text-2xl text-accent mb-3 block"></i>
            <p className="text-sm sm:text-base text-softgray dark:text-[#9CAE9E] mb-4">
              {showSavedOnly
                ? 'No saved hadiths in this view. Tap the bookmark icon on any hadith to save it.'
                : debouncedSearch
                  ? `No hadiths found for “${debouncedSearch}”.`
                  : 'No hadiths available in this view.'}
            </p>
            {(debouncedSearch || showSavedOnly) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setShowSavedOnly(false);
                }}
                className="px-4 py-2 rounded-xl bg-primary-700 text-white text-xs sm:text-sm font-semibold hover:bg-primary-600 transition-colors"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : viewMode === 'index' && !debouncedSearch && !showSavedOnly ? (
          <HadithBookIndex
            browseMode={browseMode}
            bookObj={activeBookObj}
            bookLabel={bookLabel}
            sections={sections}
            activeSection={activeSection}
            sectionLabel={sectionLabel}
            onSelectSection={(id) => {
              setActiveSection(id);
              setSearchQuery('');
              setPage(1);
              setViewMode('book');
            }}
            topics={topics}
            activeTopic={activeTopic}
            topicLabel={topicLabel}
            onSelectTopic={(id) => {
              setActiveTopic(id);
              setSearchQuery('');
              setPage(1);
              setViewMode('cards');
            }}
            locale={locale}
          />
        ) : viewMode === 'book' && browseMode === 'books' && !debouncedSearch && !showSavedOnly ? (
          <HadithFlipBook
            hadiths={visibleHadiths}
            browseMode={browseMode}
            bookObj={activeBookObj}
            bookLabel={bookLabel}
            sections={sections}
            activeSection={activeSection}
            sectionLabel={sectionLabel}
            onSelectSection={(id) => {
              setActiveSection(id);
              setPage(1);
            }}
            displayLang={displayLang}
            arabicSizeIdx={arabicSizeIdx}
            onChangeArabicSize={changeArabicSize}
            savedKeys={savedKeys}
            copiedKey={copiedKey}
            makeKey={makeKey}
            onToggleSave={toggleSave}
            onCopy={copyHadith}
            onOpenFullModal={openHadithDetail}
            page={page}
            totalPages={totalPages}
            onPrevBatch={() => setPage((p) => Math.max(1, p - 1))}
            onNextBatch={() => setPage((p) => Math.min(totalPages, p + 1))}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {visibleHadiths.map((h, idx) => {
                const k = makeKey(h);
                const bookName = h.book ? collections.find((c) => c.id === h.book)?.name : activeBookObj?.name;
                return (
                  <HadithBookCard
                    key={`${k}-${idx}`}
                    hadith={h}
                    displayLang={displayLang}
                    browseMode={browseMode}
                    bookNameFallback={bookName}
                    isSaved={savedKeys.includes(k)}
                    isCopied={copiedKey === k}
                    onOpen={() => openHadithDetail(h)}
                    onCopy={() => copyHadith(h)}
                    onToggleSave={() => toggleSave(k)}
                  />
                );
              })}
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

      <HadithPickerSheet
        isOpen={isPickerOpen}
        browseMode={browseMode}
        locale={locale}
        pickerSearch={pickerSearch}
        onPickerSearchChange={setPickerSearch}
        onClose={() => setIsPickerOpen(false)}
        filteredTopics={filteredTopics}
        activeTopic={activeTopic}
        onSelectTopic={(id) => {
          setActiveTopic(id);
          setSearchQuery('');
          setPage(1);
          setIsPickerOpen(false);
          setPickerSearch('');
        }}
        topicLabel={topicLabel}
        filteredSections={filteredSections}
        activeSection={activeSection}
        onSelectSection={(id) => {
          setActiveSection(id);
          setSearchQuery('');
          setPage(1);
          setIsPickerOpen(false);
          setPickerSearch('');
        }}
        sectionLabel={sectionLabel}
      />

      <HadithBookReaderModal
        selectedHadith={selectedHadith}
        hadithKey={selectedHadith ? makeKey(selectedHadith) : ''}
        browseMode={browseMode}
        bookTitle={browseMode === 'topics' ? (activeTopicObj ? topicLabel(activeTopicObj) : 'HadeethEnc') : activeBookObj ? bookLabel(activeBookObj) : undefined}
        chapterTitle={browseMode === 'books' && activeSectionObj ? `Chapter ${activeSection}: ${sectionLabel(activeSectionObj)}` : undefined}
        displayLang={displayLang}
        onChangeDisplayLang={setDisplayLang}
        arabicSizeIdx={arabicSizeIdx}
        onChangeArabicSize={changeArabicSize}
        loadingDetail={loadingDetail}
        isSaved={selectedHadith ? savedKeys.includes(makeKey(selectedHadith)) : false}
        isCopied={selectedHadith ? copiedKey === makeKey(selectedHadith) : false}
        currentIndex={currentModalIndex}
        totalInView={visibleHadiths.length}
        onClose={() => setSelectedHadith(null)}
        onToggleSave={() => selectedHadith && toggleSave(makeKey(selectedHadith))}
        onCopy={() => selectedHadith && copyHadith(selectedHadith)}
        onPrev={() => currentModalIndex > 0 && openHadithDetail(visibleHadiths[currentModalIndex - 1])}
        onNext={() => currentModalIndex >= 0 && currentModalIndex < visibleHadiths.length - 1 && openHadithDetail(visibleHadiths[currentModalIndex + 1])}
      />
    </div>
  );
}
