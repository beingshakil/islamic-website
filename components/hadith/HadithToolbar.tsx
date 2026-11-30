"use client";
import { type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from '@/components/LocaleLink';
import {
  type BookViewMode,
  type BrowseMode,
  type DisplayLang,
  type HadithCollection,
  type HadithSection,
  type HadithTopicCategory,
} from './types';

interface HadithToolbarProps {
  collections: HadithCollection[];
  activeBook: string;
  onSelectBook: (id: string) => void;
  bookLabel: (c: HadithCollection) => string;
  topics: HadithTopicCategory[];
  activeTopic: string;
  activeTopicObj?: HadithTopicCategory;
  onSelectTopic: (id: string) => void;
  topicLabel: (t: HadithTopicCategory) => string;
  topicsLoading: boolean;
  filteredTopics: HadithTopicCategory[];
  activeSection: string;
  activeSectionObj?: HadithSection;
  onSelectSection: (id: string) => void;
  sectionLabel: (s: HadithSection) => string;
  filteredSections: HadithSection[];
  browseMode: BrowseMode;
  onChangeBrowseMode: (mode: BrowseMode) => void;
  viewMode: BookViewMode;
  onChangeViewMode: (mode: BookViewMode) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  debouncedSearch: string;
  searchAllBooks: boolean;
  onToggleSearchAllBooks: () => void;
  displayLang: DisplayLang;
  onChangeDisplayLang: (lang: DisplayLang) => void;
  isPickerOpen: boolean;
  onTogglePicker: () => void;
  pickerSearch: string;
  onPickerSearchChange: (q: string) => void;
  pickerRef: RefObject<HTMLDivElement | null>;
  onOpenRandom: () => void;
  showSavedOnly: boolean;
  onToggleSavedOnly: () => void;
  savedCount: number;
}

export default function HadithToolbar({
  collections,
  activeBook,
  onSelectBook,
  bookLabel,
  topics,
  activeTopic,
  activeTopicObj,
  onSelectTopic,
  topicLabel,
  topicsLoading,
  filteredTopics,
  activeSection,
  activeSectionObj,
  onSelectSection,
  sectionLabel,
  filteredSections,
  browseMode,
  onChangeBrowseMode,
  viewMode,
  onChangeViewMode,
  searchQuery,
  onSearchQueryChange,
  debouncedSearch,
  searchAllBooks,
  onToggleSearchAllBooks,
  displayLang,
  onChangeDisplayLang,
  isPickerOpen,
  onTogglePicker,
  pickerSearch,
  onPickerSearchChange,
  pickerRef,
  onOpenRandom,
  showSavedOnly,
  onToggleSavedOnly,
  savedCount,
}: HadithToolbarProps) {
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
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">Hadith Collection</span>
          </nav>

          <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-4xl text-accent-dark dark:text-accent mb-1 sm:mb-2">
            الأَحَادِيثُ النَّبَوِيَّةُ
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="text-2xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight"
          >
            Hadith Library
          </motion.h1>
          <p className="text-softgray dark:text-[#9CAE9E] text-xs sm:text-base max-w-2xl mx-auto mt-1.5 sm:mt-2.5">
            {collections.length || 10} authentic Sunnah books &amp; 452 topic-based Hadiths • Arabic, English &amp; বাংলা
          </p>
        </div>
      </section>

      {/* CONTROL BAR (Sticky on desktop, natural flow on mobile to maximize reading space) */}
      <div className="md:sticky md:top-0 z-30 bg-[#F8F6F1]/95 dark:bg-[#0B0F0E]/95 backdrop-blur-md border-y border-primary-100/80 dark:border-white/[0.06] py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
          {/* Row 1: Mode Switcher + Search + Chapter/Topic Picker + Language */}
          <div className="grid grid-cols-12 gap-2 sm:gap-3 items-center">
            <div className="col-span-5 sm:col-span-3 md:col-span-2">
              <div className="grid grid-cols-2 gap-0.5 p-1 h-10 sm:h-11 rounded-xl sm:rounded-2xl bg-primary-100/70 dark:bg-[#141C19] border border-primary-200/50 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => onChangeBrowseMode('books')}
                  className={`rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-all ${
                    browseMode === 'books'
                      ? 'bg-white dark:bg-primary-700 text-primary-700 dark:text-white shadow-sm'
                      : 'text-softgray dark:text-[#9CAE9E]'
                  }`}
                >
                  Books
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBrowseMode('topics')}
                  className={`rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-all ${
                    browseMode === 'topics'
                      ? 'bg-white dark:bg-primary-700 text-primary-700 dark:text-white shadow-sm'
                      : 'text-softgray dark:text-[#9CAE9E]'
                  }`}
                >
                  Topics
                </button>
              </div>
            </div>

            <div className="col-span-7 sm:col-span-5 md:col-span-5 flex items-center gap-1.5">
              <label className="relative flex-1">
                <span className="sr-only">Search Hadiths</span>
                <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-softgray dark:text-[#61736A] pointer-events-none"></i>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="Search # or keyword..."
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
              {browseMode === 'books' && debouncedSearch && (
                <button
                  type="button"
                  onClick={onToggleSearchAllBooks}
                  className={`shrink-0 h-10 sm:h-11 px-2.5 sm:px-3 rounded-xl sm:rounded-2xl text-[11px] font-semibold border transition-colors ${
                    searchAllBooks
                      ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500'
                      : 'bg-white dark:bg-[#141C19] text-charcoal dark:text-[#F0F4F2] border-primary-200/70 dark:border-white/[0.09]'
                  }`}
                >
                  {searchAllBooks ? 'All Books' : 'This Book'}
                </button>
              )}
            </div>

            <div ref={pickerRef} className="relative col-span-7 sm:col-span-4 md:col-span-3">
              <button
                type="button"
                onClick={onTogglePicker}
                className="w-full h-10 sm:h-11 px-3 rounded-xl sm:rounded-2xl bg-white dark:bg-[#141C19] border border-primary-200/70 dark:border-white/[0.09] text-xs sm:text-sm font-semibold text-charcoal dark:text-[#F0F4F2] flex items-center justify-between gap-2 hover:border-primary-400 transition-colors shadow-sm"
              >
                <span className="truncate flex items-center gap-2">
                  <i className={`fa-solid ${browseMode === 'topics' ? 'fa-tags' : 'fa-book-open'} text-[11px] text-primary-600 dark:text-emerald-400 shrink-0`}></i>
                  <span className="truncate">
                    {browseMode === 'topics'
                      ? activeTopicObj
                        ? topicLabel(activeTopicObj)
                        : topicsLoading
                          ? 'Loading topics...'
                          : 'Select Topic'
                      : activeSectionObj
                        ? sectionLabel(activeSectionObj)
                        : 'Select Chapter'}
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
                        placeholder={browseMode === 'topics' ? 'Filter 452 topics...' : 'Filter chapters...'}
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.07] text-xs text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-400"
                      />
                    </div>
                    <ul className="max-h-72 overflow-y-auto sleek-scrollbar py-1.5">
                      {browseMode === 'topics'
                        ? filteredTopics.map((t, idx) => {
                            const isAct = String(t.id) === activeTopic;
                            return (
                              <li key={`pop-topic-${t.id}-${idx}`}>
                                <button
                                  type="button"
                                  onClick={() => onSelectTopic(String(t.id))}
                                  className={`w-full px-4 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                                    isAct
                                      ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                                      : 'text-charcoal dark:text-[#F0F4F2] hover:bg-gray-50 dark:hover:bg-[#17201D]'
                                  }`}
                                >
                                  <span className="truncate">{topicLabel(t)}</span>
                                  {t.count != null && (
                                    <span className="text-[11px] text-softgray dark:text-[#9CAE9E] tabular-nums shrink-0">
                                      {t.count}
                                    </span>
                                  )}
                                </button>
                              </li>
                            );
                          })
                        : filteredSections.map((sec, idx) => {
                            const secId = String(sec.section ?? sec.id ?? sec.number ?? idx + 1);
                            const isAct = secId === activeSection;
                            return (
                              <li key={`pop-sec-${secId}-${idx}`}>
                                <button
                                  type="button"
                                  onClick={() => onSelectSection(secId)}
                                  className={`w-full px-4 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                                    isAct
                                      ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                                      : 'text-charcoal dark:text-[#F0F4F2] hover:bg-gray-50 dark:hover:bg-[#17201D]'
                                  }`}
                                >
                                  <span className="truncate">
                                    <span className="text-[11px] text-softgray mr-1.5 tabular-nums">{secId}.</span>
                                    {sectionLabel(sec)}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="col-span-5 sm:col-span-12 md:col-span-2">
              <div className="grid grid-cols-3 gap-0.5 p-1 h-10 sm:h-11 rounded-xl sm:rounded-2xl bg-primary-100/70 dark:bg-[#141C19] border border-primary-200/50 dark:border-white/[0.08]">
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

          {/* Row 2: View Mode (Book / Index / Cards) + Horizontal Book / Topic Chips + Random + Saved */}
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar md:flex-wrap md:overflow-visible pb-0.5 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="shrink-0 inline-grid grid-cols-3 gap-0.5 p-0.5 h-8 rounded-full bg-primary-100/80 dark:bg-[#141C19] border border-primary-200/60 dark:border-white/[0.08]">
              {(
                [
                  { id: 'book', label: 'Book', icon: 'fa-book-open' },
                  { id: 'index', label: 'Index', icon: 'fa-list-ol' },
                  { id: 'cards', label: 'Cards', icon: 'fa-grip' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onChangeViewMode(v.id)}
                  className={`px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-all ${
                    viewMode === v.id
                      ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] shadow-xs'
                      : 'text-softgray dark:text-[#9CAE9E] hover:text-charcoal dark:hover:text-white'
                  }`}
                >
                  <i className={`fa-solid ${v.icon} text-[9px]`}></i>
                  <span>{v.label}</span>
                </button>
              ))}
            </div>

            {browseMode === 'books' && (
              <button
                type="button"
                onClick={onOpenRandom}
                className="shrink-0 h-8 px-3 rounded-full bg-accent/15 dark:bg-accent/20 border border-accent/30 text-[11px] font-semibold text-accent-dark dark:text-accent-light flex items-center gap-1.5"
              >
                <i className="fa-solid fa-shuffle text-[10px]"></i>
                Random
              </button>
            )}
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
              Saved ({savedCount})
            </button>

            {browseMode === 'books'
              ? collections.map((col, idx) => {
                  const isAct = col.id === activeBook && !showSavedOnly;
                  return (
                    <button
                      key={`${col.id}-${idx}`}
                      type="button"
                      onClick={() => onSelectBook(col.id)}
                      className={`shrink-0 h-8 px-3.5 rounded-full text-[11px] sm:text-xs font-medium border transition-all ${
                        isAct
                          ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500 shadow-sm'
                          : 'bg-white/90 dark:bg-[#141C19] text-charcoal dark:text-[#C7D3CD] border-primary-100 dark:border-white/[0.08] hover:border-primary-300'
                      }`}
                    >
                      {bookLabel(col)}
                    </button>
                  );
                })
              : topics.slice(0, 12).map((t, idx) => {
                  const isAct = String(t.id) === activeTopic && !showSavedOnly;
                  return (
                    <button
                      key={`chip-topic-${t.id}-${idx}`}
                      type="button"
                      onClick={() => onSelectTopic(String(t.id))}
                      className={`shrink-0 h-8 px-3.5 rounded-full text-[11px] sm:text-xs font-medium border transition-all ${
                        isAct
                          ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500 shadow-sm'
                          : 'bg-white/90 dark:bg-[#141C19] text-charcoal dark:text-[#C7D3CD] border-primary-100 dark:border-white/[0.08] hover:border-primary-300'
                      }`}
                    >
                      {topicLabel(t)}
                    </button>
                  );
                })}
          </div>
        </div>
      </div>
    </>
  );
}
