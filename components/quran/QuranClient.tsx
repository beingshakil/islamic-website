"use client";
import { useState, useEffect, useRef, useCallback } from 'react';
import Link from '@/components/LocaleLink';
import {
  ARABIC_SIZES,
  type DisplayLang,
  type QuranAyah,
  type QuranBrowseMode,
  type QuranJuz,
  type QuranSearchMatch,
  type QuranSurah,
  type SearchLang,
} from './types';
import QuranToolbar from './QuranToolbar';
import QuranAyahCard from './QuranAyahCard';
import QuranPickerSheet from './QuranPickerSheet';
import QuranTafsirModal from './QuranTafsirModal';

export type { QuranAyah, QuranJuz, QuranSurah };

interface LastReadState {
  mode: QuranBrowseMode;
  surah: number;
  juz: number;
  page: number;
  ayahNumber: number;
  surahName: string;
  updatedAt: number;
}

const SAVED_QURAN_KEYS = 'saved-quran-keys';
const SAVED_QURAN_ITEMS = 'saved-quran-items';
const LAST_READ_KEY = 'quran-last-read';
const ARABIC_SIZE_KEY = 'quran-arabic-size';

function formatSec(s: number) {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec < 10 ? '0' : ''}${sec}`;
}

export default function QuranClient({
  initialSurahs,
  initialJuzs,
  initialAyahs,
  initialPagination,
}: {
  initialSurahs: QuranSurah[];
  initialJuzs: QuranJuz[];
  initialAyahs: QuranAyah[];
  initialPagination?: { total?: number; page?: number; pages?: number };
}) {
  const [browseMode, setBrowseMode] = useState<QuranBrowseMode>('surah');
  const [surahs, setSurahs] = useState<QuranSurah[]>(initialSurahs);
  const [juzs, setJuzs] = useState<QuranJuz[]>(initialJuzs);
  const [activeSurah, setActiveSurah] = useState<number>(initialSurahs[0]?.number || 1);
  const [activeJuz, setActiveJuz] = useState<number>(initialJuzs[0]?.juz || 1);

  const [ayahs, setAyahs] = useState<QuranAyah[]>(initialAyahs);
  const [searchMatches, setSearchMatches] = useState<QuranSearchMatch[]>([]);
  const [page, setPage] = useState(initialPagination?.page || 1);
  const [totalPages, setTotalPages] = useState(initialPagination?.pages || 1);
  const [totalCount, setTotalCount] = useState(initialPagination?.total || initialAyahs.length);
  const [loading, setLoading] = useState(initialAyahs.length === 0);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchLang, setSearchLang] = useState<SearchLang>('bn');

  const [displayLang, setDisplayLang] = useState<DisplayLang>('bn');
  const [arabicSizeIdx, setArabicSizeIdx] = useState<number>(1);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const pickerRef = useRef<HTMLDivElement>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<string[]>([]);
  const [savedItemsMap, setSavedItemsMap] = useState<Record<string, QuranAyah>>({});
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Last reading state
  const [lastRead, setLastRead] = useState<LastReadState | null>(null);
  const [justResumedKey, setJustResumedKey] = useState<string | null>(null);
  const pendingScrollTargetRef = useRef<{ surah: number; ayah: number } | null>(null);

  // Tafsir Modal state
  const [tafsirTarget, setTafsirTarget] = useState<{ surah: number; ayah: number; preview?: QuranAyah } | null>(null);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [playingAyah, setPlayingAyah] = useState<QuranAyah | null>(null);
  const [isAudioPaused, setIsAudioPaused] = useState(false);
  const [autoPlayNext, setAutoPlayNext] = useState(true);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioTimeText, setAudioTimeText] = useState('0:00 / 0:00');

  const urlHydratedRef = useRef(false);

  const saveLastRead = useCallback(
    (ayah: QuranAyah, overrideMode?: QuranBrowseMode) => {
      const surahNum = ayah.surah?.number ?? activeSurah;
      const surahName =
        ayah.surah?.englishName ||
        surahs.find((s) => s.number === surahNum)?.englishName ||
        `Surah ${surahNum}`;
      const next: LastReadState = {
        mode: overrideMode || browseMode,
        surah: surahNum,
        juz: ayah.juz || activeJuz,
        page,
        ayahNumber: ayah.number,
        surahName,
        updatedAt: Date.now(),
      };
      setLastRead(next);
      try {
        localStorage.setItem(LAST_READ_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    },
    [activeSurah, activeJuz, browseMode, page, surahs]
  );

  // Restore saved bookmarks, font size, URL query, or last read position
  useEffect(() => {
    let savedLastRead: LastReadState | null = null;
    try {
      const raw = localStorage.getItem(SAVED_QURAN_KEYS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedKeys(parsed.map(String));
      }
      const rawItems = localStorage.getItem(SAVED_QURAN_ITEMS);
      if (rawItems) {
        const parsedItems = JSON.parse(rawItems);
        if (parsedItems && typeof parsedItems === 'object') setSavedItemsMap(parsedItems);
      }
      const savedSize = localStorage.getItem(ARABIC_SIZE_KEY);
      if (savedSize != null) {
        const idx = Number(savedSize);
        if (idx >= 0 && idx < ARABIC_SIZES.length) setArabicSizeIdx(idx);
      }
      const rawLast = localStorage.getItem(LAST_READ_KEY);
      if (rawLast) {
        const parsedLast = JSON.parse(rawLast) as LastReadState;
        if (parsedLast && parsedLast.ayahNumber) {
          savedLastRead = parsedLast;
          setLastRead(parsedLast);
        }
      }
    } catch {
      /* ignore */
    }

    try {
      const sp = new URLSearchParams(window.location.search);
      const urlMode = sp.get('mode');
      const urlSurah = Number(sp.get('surah'));
      const urlJuz = Number(sp.get('juz'));
      const urlPage = Number(sp.get('page'));
      const hasExplicitUrl = Boolean(urlMode || urlSurah || urlJuz);

      if (hasExplicitUrl) {
        if (urlMode === 'juz') {
          setBrowseMode('juz');
          if (urlJuz >= 1 && urlJuz <= 30) setActiveJuz(urlJuz);
        } else if (urlSurah >= 1 && urlSurah <= 114) {
          setActiveSurah(urlSurah);
        }
        if (urlPage > 1 && Number.isFinite(urlPage)) setPage(urlPage);
      } else if (savedLastRead) {
        // Auto-resume to last reading position
        setBrowseMode(savedLastRead.mode || 'surah');
        setActiveSurah(savedLastRead.surah || 1);
        setActiveJuz(savedLastRead.juz || 1);
        setPage(savedLastRead.page || 1);
        pendingScrollTargetRef.current = {
          surah: savedLastRead.surah,
          ayah: savedLastRead.ayahNumber,
        };
      }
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
      if (browseMode === 'juz') {
        sp.set('mode', 'juz');
        sp.set('juz', String(activeJuz));
      } else {
        sp.set('surah', String(activeSurah));
      }
      if (page > 1) sp.set('page', String(page));
      const nextUrl = `${window.location.pathname}?${sp.toString()}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      /* ignore */
    }
  }, [browseMode, activeSurah, activeJuz, page]);

  useEffect(() => {
    const hasOverlay = Boolean(isPickerOpen || tafsirTarget);
    if (!hasOverlay) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isPickerOpen, tafsirTarget]);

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
    const t = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Fetch surahs & juzs if SSR returned empty
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    if (surahs.length === 0) {
      fetch(`${apiUrl}/quran/surahs`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const list = Array.isArray(json?.surahs) ? json.surahs : [];
          if (list.length > 0) setSurahs(list);
        })
        .catch(() => {});
    }
    if (juzs.length === 0) {
      fetch(`${apiUrl}/quran/juz`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const list = Array.isArray(json?.juzs) ? json.juzs : [];
          if (list.length > 0) setJuzs(list);
        })
        .catch(() => {});
    }
  }, [surahs.length, juzs.length]);

  // Fetch Ayahs or Search matches
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) {
      setLoading(false);
      return;
    }
    let active = true;
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        if (debouncedSearch) {
          const params = new URLSearchParams({
            q: debouncedSearch,
            lang: searchLang,
            page: String(page),
            limit: '20',
          });
          const res = await fetch(`${apiUrl}/quran/search?${params.toString()}`);
          if (!res.ok) throw new Error(`Could not search Quran (error ${res.status}).`);
          const json = await res.json();
          if (!active) return;
          const matches = Array.isArray(json?.matches) ? json.matches : [];
          setSearchMatches(matches);
          setTotalPages(json?.pagination?.pages || 1);
          setTotalCount(json?.pagination?.total || matches.length);
        } else {
          const url =
            browseMode === 'juz'
              ? `${apiUrl}/quran/juz/${activeJuz}?page=${page}&limit=20`
              : `${apiUrl}/quran/surah/${activeSurah}?page=${page}&limit=20`;
          const res = await fetch(url);
          if (!res.ok) throw new Error(`Could not load Quran ayahs (error ${res.status}).`);
          const json = await res.json();
          if (!active) return;
          const list = Array.isArray(json?.ayahs) ? json.ayahs : [];
          setAyahs(list);
          setSearchMatches([]);
          setTotalPages(json?.pagination?.pages || 1);
          setTotalCount(json?.pagination?.total || list.length);
        }
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : 'Could not load Quran.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, [browseMode, activeSurah, activeJuz, page, debouncedSearch, searchLang]);

  // Scroll to pending resume target once ayahs are loaded
  useEffect(() => {
    if (loading || !pendingScrollTargetRef.current || ayahs.length === 0) return;
    const { surah, ayah } = pendingScrollTargetRef.current;
    const el = document.getElementById(`ayah-${surah}-${ayah}`);
    if (el) {
      pendingScrollTargetRef.current = null;
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const key = `${surah}:${ayah}`;
        setJustResumedKey(key);
        setTimeout(() => setJustResumedKey(null), 2600);
      }, 150);
    }
  }, [loading, ayahs]);

  // Auto-save reading position while scrolling through ayahs
  useEffect(() => {
    if (loading || debouncedSearch || showSavedOnly || ayahs.length === 0) return;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (!visible) return;
        const sNum = Number(visible.target.getAttribute('data-ayah-surah'));
        const aNum = Number(visible.target.getAttribute('data-ayah-num'));
        const matched = ayahs.find((a) => (a.surah?.number ?? activeSurah) === sNum && a.number === aNum);
        if (!matched) return;
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          saveLastRead(matched);
        }, 700);
      },
      { threshold: 0.55 }
    );

    const nodes = document.querySelectorAll('[data-ayah-num]');
    nodes.forEach((n) => observer.observe(n));

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      observer.disconnect();
    };
  }, [loading, debouncedSearch, showSavedOnly, ayahs, activeSurah, saveLastRead]);

  const makeAyahKey = (a: QuranAyah) => `${a.surah?.number ?? activeSurah}:${a.number}`;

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

  const toggleSave = (a: QuranAyah) => {
    const key = makeAyahKey(a);
    const isRemoving = savedKeys.includes(key);
    setSavedKeys((prev) => {
      const next = isRemoving ? prev.filter((x) => x !== key) : [...prev, key];
      try {
        localStorage.setItem(SAVED_QURAN_KEYS, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    setSavedItemsMap((prev) => {
      const next = { ...prev };
      if (isRemoving) delete next[key];
      else {
        const surahMeta = surahs.find((s) => s.number === (a.surah?.number ?? activeSurah));
        next[key] = {
          ...a,
          surah: a.surah || (surahMeta ? { number: surahMeta.number, name: surahMeta.name, englishName: surahMeta.englishName } : { number: activeSurah }),
        };
      }
      try {
        localStorage.setItem(SAVED_QURAN_ITEMS, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const copyAyah = async (a: QuranAyah) => {
    const key = makeAyahKey(a);
    const surahName = a.surah?.englishName || activeSurahObj?.englishName || `Surah ${activeSurah}`;
    const text = [
      `${surahName} (${key})`,
      a.arabic,
      displayLang !== 'bn' && a.pronunciation?.en ? `Pronunciation: ${a.pronunciation.en}` : '',
      displayLang !== 'bn' && a.en ? `English: ${a.en}` : '',
      displayLang !== 'en' && a.pronunciation?.bn ? `উচ্চারণ: ${a.pronunciation.bn}` : '',
      displayLang !== 'en' && a.bn ? `বাংলা: ${a.bn}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      /* ignore */
    }
  };

  const playAyah = (a: QuranAyah) => {
    if (!a.audio) return;
    const key = makeAyahKey(a);
    const audio = audioRef.current;
    if (!audio) return;

    if (playingKey === key) {
      if (audio.paused) {
        audio.play().catch(() => {});
        setIsAudioPaused(false);
      } else {
        audio.pause();
        setIsAudioPaused(true);
      }
      return;
    }

    audio.src = a.audio;
    audio.play().catch(() => {});
    setPlayingKey(key);
    setPlayingAyah(a);
    setIsAudioPaused(false);
    setAudioProgress(0);
    saveLastRead(a);

    const surahNum = a.surah?.number ?? activeSurah;
    const el = document.getElementById(`ayah-${surahNum}-${a.number}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const stopAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPlayingKey(null);
    setPlayingAyah(null);
    setIsAudioPaused(false);
    setAudioProgress(0);
    setAudioTimeText('0:00 / 0:00');
  };

  const handleAudioTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    setAudioProgress(pct);
    setAudioTimeText(`${formatSec(audio.currentTime)} / ${formatSec(audio.duration)}`);
  };

  const resumeToLastRead = () => {
    if (!lastRead) return;
    setSearchQuery('');
    setShowSavedOnly(false);
    setBrowseMode(lastRead.mode || 'surah');
    setActiveSurah(lastRead.surah);
    setActiveJuz(lastRead.juz);
    setPage(lastRead.page || 1);
    pendingScrollTargetRef.current = { surah: lastRead.surah, ayah: lastRead.ayahNumber };

    const el = document.getElementById(`ayah-${lastRead.surah}-${lastRead.ayahNumber}`);
    if (el) {
      pendingScrollTargetRef.current = null;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const key = `${lastRead.surah}:${lastRead.ayahNumber}`;
      setJustResumedKey(key);
      setTimeout(() => setJustResumedKey(null), 2600);
    }
  };

  const activeSurahObj = surahs.find((s) => s.number === activeSurah);
  const filteredSurahs = surahs.filter((s) => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.englishName.toLowerCase().includes(q) ||
      (s.englishNameTranslation || '').toLowerCase().includes(q) ||
      s.name.includes(q) ||
      String(s.number).includes(q)
    );
  });
  const filteredJuzs = juzs.filter((j) => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return String(j.juz).includes(q) || (j.startSurahName || '').toLowerCase().includes(q);
  });

  const visibleAyahs = showSavedOnly
    ? savedKeys
        .map((k) => savedItemsMap[k] || ayahs.find((a) => makeAyahKey(a) === k))
        .filter((a): a is QuranAyah => Boolean(a))
    : ayahs;

  const handleAudioEnded = () => {
    if (!autoPlayNext || !playingKey) {
      setPlayingKey(null);
      setIsAudioPaused(false);
      setAudioProgress(0);
      return;
    }
    const idx = visibleAyahs.findIndex((a) => makeAyahKey(a) === playingKey);
    if (idx >= 0 && idx < visibleAyahs.length - 1) {
      const nextAyah = visibleAyahs[idx + 1];
      if (nextAyah.audio) {
        playAyah(nextAyah);
        return;
      }
    }
    setPlayingKey(null);
    setIsAudioPaused(false);
    setAudioProgress(0);
  };

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-32 sm:pb-28 transition-colors duration-300">
      <audio
        ref={audioRef}
        onTimeUpdate={handleAudioTimeUpdate}
        onEnded={handleAudioEnded}
        className="hidden"
      />

      <QuranToolbar
        browseMode={browseMode}
        onChangeBrowseMode={(mode) => {
          setBrowseMode(mode);
          setSearchQuery('');
          setShowSavedOnly(false);
          setPage(1);
        }}
        surahs={surahs}
        filteredSurahs={filteredSurahs}
        activeSurah={activeSurah}
        activeSurahObj={activeSurahObj}
        onSelectSurah={(num) => {
          setActiveSurah(num);
          setSearchQuery('');
          setShowSavedOnly(false);
          setPage(1);
          setIsPickerOpen(false);
          setPickerSearch('');
        }}
        juzs={juzs}
        filteredJuzs={filteredJuzs}
        activeJuz={activeJuz}
        onSelectJuz={(num) => {
          setActiveJuz(num);
          setSearchQuery('');
          setShowSavedOnly(false);
          setPage(1);
          setIsPickerOpen(false);
          setPickerSearch('');
        }}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        debouncedSearch={debouncedSearch}
        searchLang={searchLang}
        onChangeSearchLang={(l) => {
          setSearchLang(l);
          setPage(1);
        }}
        displayLang={displayLang}
        onChangeDisplayLang={setDisplayLang}
        arabicSizeIdx={arabicSizeIdx}
        onChangeArabicSize={changeArabicSize}
        isPickerOpen={isPickerOpen}
        onTogglePicker={() => setIsPickerOpen((o) => !o)}
        pickerSearch={pickerSearch}
        onPickerSearchChange={setPickerSearch}
        pickerRef={pickerRef}
        showSavedOnly={showSavedOnly}
        onToggleSavedOnly={() => setShowSavedOnly((s) => !s)}
        savedCount={savedKeys.length}
      />

      {/* MAIN CONTENT */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8">
        {/* Resume Last Reading Pill */}
        {lastRead && !debouncedSearch && (
          <div className="mb-4 flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-[#FCF8EE] dark:bg-[#141D1A] border border-accent/35 dark:border-white/[0.08] shadow-xs">
            <div className="flex items-center gap-2 min-w-0">
              <i className="fa-solid fa-thumbtack text-xs text-accent-dark dark:text-accent shrink-0"></i>
              <p className="text-xs sm:text-sm text-charcoal dark:text-[#E5ECE8] truncate">
                {displayLang === 'bn' ? 'শেষ পঠিত:' : 'Last Read:'}{' '}
                <strong className="font-bold">{lastRead.surahName} {lastRead.surah}:{lastRead.ayahNumber}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={resumeToLastRead}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-primary-700 dark:bg-emerald-600 text-white text-[11px] font-semibold hover:bg-primary-600 transition-colors"
            >
              {displayLang === 'bn' ? 'পড়া চালিয়ে যান →' : 'Resume →'}
            </button>
          </div>
        )}

        {/* Surah / Juz Banner */}
        {!debouncedSearch && !showSavedOnly && (
          <div className="mb-5 rounded-3xl bg-gradient-to-br from-primary-800 via-primary-700 to-primary-900 dark:from-[#0E241C] dark:via-[#122D23] dark:to-[#0A1913] px-5 sm:px-8 py-5 text-white border border-accent/35 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent-light">
                {browseMode === 'surah'
                  ? `${
                      displayLang === 'bn'
                        ? activeSurahObj?.revelationType === 'Medinan'
                          ? 'মাদানী'
                          : 'মাক্কী'
                        : activeSurahObj?.revelationType || 'Surah'
                    } • ${activeSurahObj?.numberOfAyahs || totalCount} ${displayLang === 'bn' ? 'আয়াত' : 'Ayahs'}`
                  : `${displayLang === 'bn' ? 'পারা / জুয' : 'Para / Juz'} ${activeJuz}`}
              </p>
              <h2 className="text-lg sm:text-2xl font-bold truncate mt-0.5">
                {browseMode === 'surah'
                  ? activeSurahObj
                    ? `${activeSurahObj.number}. ${activeSurahObj.englishName} (${activeSurahObj.englishNameTranslation || ''})`
                    : `Surah ${activeSurah}`
                  : `${displayLang === 'bn' ? 'পারা' : 'Para / Juz'} ${activeJuz}`}
              </h2>
            </div>
            {browseMode === 'surah' && activeSurahObj?.name && (
              <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-3xl text-accent-light shrink-0">
                {activeSurahObj.name}
              </p>
            )}
          </div>
        )}

        {/* Bismillah Ornament (for Surahs other than Al-Fatiha & At-Tawbah on page 1) */}
        {browseMode === 'surah' && activeSurah !== 1 && activeSurah !== 9 && page === 1 && !debouncedSearch && !showSavedOnly && !loading && (
          <div className="mb-5 py-4 px-5 rounded-2xl bg-[#FCF8EE] dark:bg-[#131B18] border border-accent/25 dark:border-white/[0.06] text-center">
            <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-3xl text-primary-800 dark:text-accent-light">
              بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
            </p>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="bg-white/80 dark:bg-[#121816] border border-primary-100/70 dark:border-white/[0.07] rounded-3xl p-6 animate-pulse space-y-4"
              >
                <div className="flex justify-between">
                  <div className="h-6 w-20 rounded-full bg-primary-100 dark:bg-[#1C2622]" />
                  <div className="h-8 w-24 rounded-full bg-primary-100 dark:bg-[#1C2622]" />
                </div>
                <div className="h-20 rounded-2xl bg-primary-50 dark:bg-[#17201D]" />
                <div className="h-4 w-full rounded bg-primary-100/60 dark:bg-[#1C2622]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl border border-red-200/70 dark:border-red-500/20 p-10 text-center text-red-600 dark:text-red-400">
            <i className="fa-solid fa-circle-exclamation text-2xl mb-2 block"></i>
            <p className="text-sm font-medium">{error}</p>
          </div>
        ) : debouncedSearch ? (
          searchMatches.length === 0 ? (
            <div className="bg-white/80 dark:bg-[#121816]/80 rounded-3xl border border-primary-100 dark:border-white/[0.08] p-10 text-center">
              <p className="text-sm text-softgray dark:text-[#9CAE9E]">
                No Quran matches found for “{debouncedSearch}”.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {searchMatches.map((m, idx) => (
                <button
                  key={`match-${m.surah?.number}-${m.number}-${idx}`}
                  type="button"
                  onClick={() => setTafsirTarget({ surah: m.surah?.number || 1, ayah: m.number })}
                  className="w-full text-left bg-white dark:bg-[#121816] border border-primary-100/90 dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 hover:border-primary-400 dark:hover:border-emerald-400/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-primary-50 dark:bg-emerald-950/60 text-xs font-bold text-primary-700 dark:text-emerald-300 tabular-nums">
                      {m.surah?.englishName || `Surah ${m.surah?.number}`} ({m.surah?.number}:{m.number})
                    </span>
                    <span className="text-xs font-semibold text-primary-700 dark:text-emerald-300">
                      Open Tafsir →
                    </span>
                  </div>
                  <p
                    dir={searchLang === 'ar' ? 'rtl' : 'ltr'}
                    className={`text-sm sm:text-base text-charcoal dark:text-[#EEF3F0] leading-relaxed ${
                      searchLang === 'ar' ? 'font-arabic text-xl text-right' : ''
                    }`}
                  >
                    {m.text}
                  </p>
                </button>
              ))}
            </div>
          )
        ) : visibleAyahs.length === 0 ? (
          <div className="bg-white/80 dark:bg-[#121816]/80 rounded-3xl border border-primary-100 dark:border-white/[0.08] p-10 text-center">
            <p className="text-sm text-softgray dark:text-[#9CAE9E] mb-3">
              {showSavedOnly ? 'No saved ayahs yet. Tap the bookmark icon on any ayah to save it.' : 'No ayahs available.'}
            </p>
            {showSavedOnly && (
              <button
                type="button"
                onClick={() => setShowSavedOnly(false)}
                className="px-4 py-2 rounded-xl bg-primary-700 text-white text-xs font-semibold"
              >
                Show all ayahs
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {visibleAyahs.map((ayah, idx) => {
              const key = makeAyahKey(ayah);
              const surahNum = ayah.surah?.number ?? activeSurah;
              const isAudioActive = playingKey === key;
              const isLastRead = Boolean(lastRead && lastRead.surah === surahNum && lastRead.ayahNumber === ayah.number);
              return (
                <QuranAyahCard
                  key={`ayah-${key}-${idx}`}
                  ayah={ayah}
                  fallbackSurahNumber={activeSurah}
                  fallbackSurahName={activeSurahObj?.englishName}
                  displayLang={displayLang}
                  arabicSizeIdx={arabicSizeIdx}
                  isPlaying={isAudioActive && !isAudioPaused}
                  isAudioActive={isAudioActive}
                  audioProgress={isAudioActive ? audioProgress : 0}
                  isSaved={savedKeys.includes(key)}
                  isLastRead={isLastRead}
                  isJustResumed={justResumedKey === key}
                  isCopied={copiedKey === key}
                  onToggleAudio={() => playAyah(ayah)}
                  onToggleSave={() => toggleSave(ayah)}
                  onMarkLastRead={() => saveLastRead(ayah)}
                  onCopy={() => copyAyah(ayah)}
                  onOpenTafsir={() => {
                    saveLastRead(ayah);
                    setTafsirTarget({ surah: surahNum, ayah: ayah.number, preview: ayah });
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Pagination */}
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
      </section>

      {/* FLOATING MINI AUDIO PLAYER WITH LIVE ARABIC PREVIEW & PROGRESS */}
      {playingAyah && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-lg rounded-2xl bg-primary-800 dark:bg-[#14231D] text-white border border-accent/40 shadow-2xl overflow-hidden">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold truncate">
                  {playingAyah.surah?.englishName || activeSurahObj?.englishName || `Surah ${activeSurah}`} • {playingAyah.number}
                </p>
                <span className="text-[10px] text-accent-light tabular-nums shrink-0">{audioTimeText}</span>
              </div>
              <p dir="rtl" lang="ar" className="font-arabic text-sm text-primary-100/90 truncate mt-0.5">
                {playingAyah.arabic}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setAutoPlayNext((a) => !a)}
                className={`h-8 px-2.5 rounded-lg text-[10px] font-bold border transition-colors ${
                  autoPlayNext ? 'bg-accent text-charcoal border-accent' : 'border-white/25 text-white/80'
                }`}
              >
                {displayLang === 'bn' ? 'অটো' : 'Auto'}
              </button>
              <button
                type="button"
                onClick={() => playAyah(playingAyah)}
                aria-label={isAudioPaused ? 'Play' : 'Pause'}
                className="w-9 h-9 rounded-full bg-white text-primary-800 flex items-center justify-center"
              >
                <i className={`fa-solid ${isAudioPaused ? 'fa-play' : 'fa-pause'} text-xs`}></i>
              </button>
              <button
                type="button"
                onClick={stopAudio}
                aria-label="Close player"
                className="w-8 h-8 rounded-full bg-white/10 text-white/80 hover:text-white flex items-center justify-center"
              >
                <i className="fa-solid fa-xmark text-xs"></i>
              </button>
            </div>
          </div>
          <div className="h-1 bg-white/15 w-full">
            <div
              style={{ width: `${Math.min(100, Math.max(0, audioProgress))}%` }}
              className="h-full bg-accent transition-[width] duration-150 ease-linear"
            />
          </div>
        </div>
      )}

      <QuranTafsirModal
        target={tafsirTarget}
        displayLang={displayLang}
        arabicSizeIdx={arabicSizeIdx}
        onClose={() => setTafsirTarget(null)}
      />

      <QuranPickerSheet
        isOpen={isPickerOpen}
        browseMode={browseMode}
        pickerSearch={pickerSearch}
        onPickerSearchChange={setPickerSearch}
        onClose={() => setIsPickerOpen(false)}
        filteredSurahs={filteredSurahs}
        activeSurah={activeSurah}
        onSelectSurah={(num) => {
          setActiveSurah(num);
          setSearchQuery('');
          setShowSavedOnly(false);
          setPage(1);
          setIsPickerOpen(false);
          setPickerSearch('');
        }}
        filteredJuzs={filteredJuzs}
        activeJuz={activeJuz}
        onSelectJuz={(num) => {
          setActiveJuz(num);
          setSearchQuery('');
          setShowSavedOnly(false);
          setPage(1);
          setIsPickerOpen(false);
          setPickerSearch('');
        }}
      />
    </div>
  );
}
