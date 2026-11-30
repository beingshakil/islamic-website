"use client";
import { type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from '@/components/LocaleLink';
import {
  ARABIC_SIZES,
  type DisplayLang,
  type QuranBrowseMode,
  type QuranJuz,
  type QuranSurah,
  type SearchLang,
} from './types';

interface QuranToolbarProps {
  browseMode: QuranBrowseMode;
  onChangeBrowseMode: (mode: QuranBrowseMode) => void;
  surahs: QuranSurah[];
  filteredSurahs: QuranSurah[];
  activeSurah: number;
  activeSurahObj?: QuranSurah;
  onSelectSurah: (num: number) => void;
  juzs: QuranJuz[];
  filteredJuzs: QuranJuz[];
  activeJuz: number;
  onSelectJuz: (num: number) => void;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  debouncedSearch: string;
  searchLang: SearchLang;
  onChangeSearchLang: (lang: SearchLang) => void;
  displayLang: DisplayLang;
  onChangeDisplayLang: (lang: DisplayLang) => void;
  arabicSizeIdx: number;
  onChangeArabicSize: (delta: number) => void;
  isPickerOpen: boolean;
  onTogglePicker: () => void;
  pickerSearch: string;
  onPickerSearchChange: (val: string) => void;
  pickerRef: RefObject<HTMLDivElement | null>;
  showSavedOnly: boolean;
  onToggleSavedOnly: () => void;
  savedCount: number;
}

export default function QuranToolbar({
  browseMode,
  onChangeBrowseMode,
  surahs,
  filteredSurahs,
  activeSurah,
  activeSurahObj,
  onSelectSurah,
  juzs,
  filteredJuzs,
  activeJuz,
  onSelectJuz,
  searchQuery,
  onSearchQueryChange,
  debouncedSearch,
  searchLang,
  onChangeSearchLang,
  displayLang,
  onChangeDisplayLang,
  arabicSizeIdx,
  onChangeArabicSize,
  isPickerOpen,
  onTogglePicker,
  pickerSearch,
  onPickerSearchChange,
  pickerRef,
  showSavedOnly,
  onToggleSavedOnly,
  savedCount,
}: QuranToolbarProps) {
  const isBn = displayLang === 'bn';
  return (
    <>
      {/* SERENE COMPACT HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50/90 via-[#F8F6F1] to-[#F8F6F1] dark:from-[#0E221B] dark:via-[#0D1412] dark:to-[#0B0F0E] pt-5 pb-4 sm:pt-12 sm:pb-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-islamic-pattern opacity-[0.035] dark:opacity-[0.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[220px] rounded-full bg-accent/15 dark:bg-emerald-500/10 blur-3xl"
        />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center justify-center gap-2 text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] font-medium mb-4">
            <Link href="/" className="hover:text-primary-700 dark:hover:text-emerald-300 transition-colors">Home</Link>
            <i className="fa-solid fa-chevron-right text-[10px] opacity-50"></i>
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">Al-Quran</span>
          </nav>

          <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-4xl text-accent-dark dark:text-accent mb-1 sm:mb-2">
            الْقُرْآنُ الْكَرِيمُ
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="text-2xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight"
          >
            {isBn ? 'আল-কুরআনুল কারীম' : 'Al-Quran al-Kareem'}
          </motion.h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-xs sm:text-base max-w-xl mx-auto mt-1.5 sm:mt-2.5">
            {isBn
              ? '১১৪টি সূরা ও ৩০টি পারা • আরবি, বাংলা অনুবাদ, উচ্চারণ, তিলাওয়াত ও তাফসীর'
              : '114 Surahs & 30 Paras • Arabic, English, বাংলা, Audio Recitation & Tafsir'}
          </p>
        </div>
      </section>

      {/* CONTROL BAR */}
      <div className="md:sticky md:top-0 z-30 bg-[#F8F6F1]/95 dark:bg-[#0B0F0E]/95 backdrop-blur-md border-y border-primary-100/80 dark:border-white/[0.06] py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
          <div className="grid grid-cols-12 gap-2 sm:gap-3 items-center">
            {/* Surah vs Para/Juz Switcher */}
            <div className="col-span-5 sm:col-span-3 md:col-span-2">
              <div className="grid grid-cols-2 gap-0.5 p-1 h-10 sm:h-11 rounded-xl sm:rounded-2xl bg-primary-100/70 dark:bg-[#141C19] border border-primary-200/50 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => onChangeBrowseMode('surah')}
                  className={`rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-all ${
                    browseMode === 'surah'
                      ? 'bg-white dark:bg-primary-700 text-primary-700 dark:text-white shadow-sm'
                      : 'text-softgray dark:text-[#9CAE9E]'
                  }`}
                >
                  {isBn ? 'সূরা' : 'Surah'}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBrowseMode('juz')}
                  className={`rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-all ${
                    browseMode === 'juz'
                      ? 'bg-white dark:bg-primary-700 text-primary-700 dark:text-white shadow-sm'
                      : 'text-softgray dark:text-[#9CAE9E]'
                  }`}
                >
                  {isBn ? 'পারা' : 'Para/Juz'}
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div className="col-span-7 sm:col-span-5 md:col-span-4 flex items-center gap-1.5">
              <label className="relative flex-1">
                <span className="sr-only">Search Quran</span>
                <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-softgray dark:text-[#61736A] pointer-events-none"></i>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder={isBn ? 'কুরআনে খুঁজুন...' : 'Search Quran...'}
                  className="w-full h-10 sm:h-11 pl-9 pr-8 rounded-xl sm:rounded-2xl bg-white dark:bg-[#141C19] border border-primary-200/70 dark:border-white/[0.09] text-xs sm:text-sm text-charcoal dark:text-[#F0F4F2] placeholder:text-softgray/80 dark:placeholder:text-[#61736A] focus:outline-none focus:border-primary-500 transition-all shadow-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchQueryChange('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-softgray hover:text-charcoal dark:text-[#9CAE9E]"
                  >
                    <i className="fa-solid fa-circle-xmark text-sm"></i>
                  </button>
                )}
              </label>

              {debouncedSearch && (
                <div className="shrink-0 inline-grid grid-cols-3 gap-0.5 p-0.5 h-10 sm:h-11 rounded-xl bg-white dark:bg-[#141C19] border border-primary-200/70 dark:border-white/[0.09]">
                  {(['en', 'bn', 'ar'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => onChangeSearchLang(l)}
                      className={`px-2 rounded-lg text-[10px] font-bold uppercase transition-colors ${
                        searchLang === l
                          ? 'bg-primary-700 text-white'
                          : 'text-softgray dark:text-[#9CAE9E]'
                      }`}
                    >
                      {l === 'bn' ? 'বাং' : l}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Surah / Juz Picker Trigger */}
            <div ref={pickerRef} className="relative col-span-7 sm:col-span-4 md:col-span-3">
              <button
                type="button"
                onClick={onTogglePicker}
                className="w-full h-10 sm:h-11 px-3 rounded-xl sm:rounded-2xl bg-white dark:bg-[#141C19] border border-primary-200/70 dark:border-white/[0.09] text-xs sm:text-sm font-semibold text-charcoal dark:text-[#F0F4F2] flex items-center justify-between gap-2 hover:border-primary-400 transition-colors shadow-sm"
              >
                <span className="truncate flex items-center gap-2">
                  <i className="fa-solid fa-book-quran text-[11px] text-primary-600 dark:text-emerald-400 shrink-0"></i>
                  <span className="truncate">
                    {browseMode === 'surah'
                      ? activeSurahObj
                        ? `${activeSurahObj.number}. ${activeSurahObj.englishName}`
                        : `Surah ${activeSurah}`
                      : `Para / Juz ${activeJuz}`}
                  </span>
                </span>
                <i className={`fa-solid fa-chevron-down text-[10px] text-softgray transition-transform shrink-0 ${isPickerOpen ? 'rotate-180' : ''}`}></i>
              </button>

              <AnimatePresence>
                {isPickerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="hidden md:block absolute right-0 top-full mt-2 w-80 bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.09] rounded-2xl shadow-2xl z-50 overflow-hidden"
                  >
                    <div className="p-2.5 border-b border-black/[0.05] dark:border-white/[0.06]">
                      <input
                        type="text"
                        value={pickerSearch}
                        onChange={(e) => onPickerSearchChange(e.target.value)}
                        placeholder={browseMode === 'surah' ? 'Filter 114 Surahs...' : 'Filter 30 Paras...'}
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.07] text-xs text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-400"
                      />
                    </div>
                    <ul className="max-h-72 overflow-y-auto sleek-scrollbar py-1.5">
                      {browseMode === 'surah'
                        ? filteredSurahs.map((s) => {
                            const isAct = s.number === activeSurah;
                            return (
                              <li key={`pop-surah-${s.number}`}>
                                <button
                                  type="button"
                                  onClick={() => onSelectSurah(s.number)}
                                  className={`w-full px-4 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                                    isAct
                                      ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                                      : 'text-charcoal dark:text-[#F0F4F2] hover:bg-gray-50 dark:hover:bg-[#17201D]'
                                  }`}
                                >
                                  <span className="truncate">
                                    <span className="text-[11px] text-softgray mr-1.5 tabular-nums">{s.number}.</span>
                                    {s.englishName}
                                  </span>
                                  <span dir="rtl" lang="ar" className="font-arabic text-base text-accent-dark dark:text-accent shrink-0">
                                    {s.name}
                                  </span>
                                </button>
                              </li>
                            );
                          })
                        : filteredJuzs.map((j) => {
                            const isAct = j.juz === activeJuz;
                            return (
                              <li key={`pop-juz-${j.juz}`}>
                                <button
                                  type="button"
                                  onClick={() => onSelectJuz(j.juz)}
                                  className={`w-full px-4 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                                    isAct
                                      ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                                      : 'text-charcoal dark:text-[#F0F4F2] hover:bg-gray-50 dark:hover:bg-[#17201D]'
                                  }`}
                                >
                                  <span>Para / Juz {j.juz}</span>
                                  {j.startSurahName && (
                                    <span className="text-[11px] text-softgray dark:text-[#9CAE9E] truncate max-w-[140px]">
                                      {j.startSurahName}
                                    </span>
                                  )}
                                </button>
                              </li>
                            );
                          })}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Language Switcher Pill */}
            <div className="col-span-5 sm:col-span-12 md:col-span-3 flex items-center gap-2">
              <div className="flex-1 grid grid-cols-3 gap-0.5 p-1 h-10 sm:h-11 rounded-xl sm:rounded-2xl bg-primary-100/70 dark:bg-[#141C19] border border-primary-200/50 dark:border-white/[0.08]">
                {(
                  [
                    { id: 'en', label: 'EN' },
                    { id: 'bn', label: 'বাংলা' },
                    { id: 'both', label: 'Both' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeDisplayLang(tab.id)}
                    className={`rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-all flex items-center justify-center ${
                      displayLang === tab.id
                        ? 'bg-white dark:bg-primary-700 text-primary-700 dark:text-white shadow-sm'
                        : 'text-softgray dark:text-[#9CAE9E]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: A-/A+ + Saved + Quick Surah/Juz Chips */}
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar md:flex-wrap md:overflow-visible pb-0.5 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="shrink-0 inline-flex items-center rounded-full bg-white dark:bg-[#141C19] border border-primary-200/70 dark:border-white/[0.08] p-0.5 h-8">
              <button
                type="button"
                onClick={() => onChangeArabicSize(-1)}
                disabled={arabicSizeIdx === 0}
                aria-label="Decrease Arabic size"
                className="px-2 h-7 rounded-full text-[10px] font-bold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => onChangeArabicSize(1)}
                disabled={arabicSizeIdx === ARABIC_SIZES.length - 1}
                aria-label="Increase Arabic size"
                className="px-2 h-7 rounded-full text-[11px] font-bold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleSavedOnly}
              className={`shrink-0 h-8 px-3 rounded-full border text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                showSavedOnly
                  ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500'
                  : 'bg-white dark:bg-[#141C19] text-charcoal dark:text-[#F0F4F2] border-primary-200/70 dark:border-white/[0.08]'
              }`}
            >
              <i className={`fa-${showSavedOnly ? 'solid' : 'regular'} fa-bookmark text-[10px]`}></i>
              {isBn ? `সংরক্ষিত (${savedCount})` : `Saved (${savedCount})`}
            </button>

            {browseMode === 'surah'
              ? surahs.slice(0, 12).map((s) => {
                  const isAct = s.number === activeSurah && !debouncedSearch && !showSavedOnly;
                  return (
                    <button
                      key={`chip-surah-${s.number}`}
                      type="button"
                      onClick={() => onSelectSurah(s.number)}
                      className={`shrink-0 h-8 px-3 rounded-full text-[11px] sm:text-xs font-medium border transition-all ${
                        isAct
                          ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500 shadow-sm'
                          : 'bg-white/90 dark:bg-[#141C19] text-charcoal dark:text-[#C7D3CD] border-primary-100 dark:border-white/[0.08] hover:border-primary-300'
                      }`}
                    >
                      {s.number}. {s.englishName}
                    </button>
                  );
                })
              : juzs.slice(0, 12).map((j) => {
                  const isAct = j.juz === activeJuz && !debouncedSearch && !showSavedOnly;
                  return (
                    <button
                      key={`chip-juz-${j.juz}`}
                      type="button"
                      onClick={() => onSelectJuz(j.juz)}
                      className={`shrink-0 h-8 px-3 rounded-full text-[11px] sm:text-xs font-medium border transition-all ${
                        isAct
                          ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500 shadow-sm'
                          : 'bg-white/90 dark:bg-[#141C19] text-charcoal dark:text-[#C7D3CD] border-primary-100 dark:border-white/[0.08] hover:border-primary-300'
                      }`}
                    >
                      Juz {j.juz}
                    </button>
                  );
                })}
          </div>
        </div>
      </div>
    </>
  );
}
