"use client";
import { type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from '@/components/LocaleLink';
import { type DisplayLang, type DuaCategory } from './types';

interface DuaToolbarProps {
  categories: DuaCategory[];
  activeCategory: string;
  activeCatObj?: DuaCategory;
  filteredCats: DuaCategory[];
  onSelectCategory: (id: string) => void;
  catLabel: (c: DuaCategory) => string;
  isCatOpen: boolean;
  onToggleCatOpen: () => void;
  catSearch: string;
  onCatSearchChange: (val: string) => void;
  catDropdownRef: RefObject<HTMLDivElement | null>;
  search: string;
  onSearchChange: (val: string) => void;
  debouncedSearch: string;
  displayLang: DisplayLang;
  onChangeDisplayLang: (lang: DisplayLang) => void;
  onOpenRandom: () => void;
  randomLoading: boolean;
  showSavedOnly: boolean;
  onToggleSavedOnly: () => void;
  savedCount: number;
}

export default function DuaToolbar({
  categories,
  activeCategory,
  activeCatObj,
  filteredCats,
  onSelectCategory,
  catLabel,
  isCatOpen,
  onToggleCatOpen,
  catSearch,
  onCatSearchChange,
  catDropdownRef,
  search,
  onSearchChange,
  debouncedSearch,
  displayLang,
  onChangeDisplayLang,
  onOpenRandom,
  randomLoading,
  showSavedOnly,
  onToggleSavedOnly,
  savedCount,
}: DuaToolbarProps) {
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
            <span className="text-charcoal dark:text-[#F0F4F2] font-bold">Dua Collection</span>
          </nav>

          <div className="flex flex-col items-center">
            <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-4xl text-accent-dark dark:text-accent mb-1 sm:mb-2">
              حِصْنُ الْمُسْلِمِ
            </p>
            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="text-2xl sm:text-4xl md:text-5xl font-bold text-charcoal dark:text-[#F0F4F2] tracking-tight"
            >
              Hisnul Muslim Duas
            </motion.h1>
            <p className="text-softgray dark:text-[#9CAE9E] text-xs sm:text-base max-w-xl mx-auto mt-1.5 sm:mt-2.5">
              500+ authentic supplications across {categories.length || 18} categories • Arabic, English &amp; বাংলা
            </p>
          </div>
        </div>
      </section>

      {/* CONTROL BAR (Sticky on desktop, natural scroll on mobile to maximize reading space) */}
      <div className="md:sticky md:top-0 z-30 bg-[#F8F6F1]/95 dark:bg-[#0B0F0E]/95 backdrop-blur-md border-y border-primary-100/80 dark:border-white/[0.06] py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
          {/* Top Control Row: Search + Category + Language + Actions */}
          <div className="grid grid-cols-12 gap-2 sm:gap-3 items-center">
            <label className="relative col-span-12 md:col-span-4">
              <span className="sr-only">Search Duas</span>
              <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-xs sm:text-sm text-softgray dark:text-[#61736A] pointer-events-none"></i>
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search duas in English or বাংলা..."
                className="w-full h-10 sm:h-11 pl-9 pr-9 rounded-xl sm:rounded-2xl bg-white dark:bg-[#141C19] border border-primary-200/70 dark:border-white/[0.09] text-sm text-charcoal dark:text-[#F0F4F2] placeholder:text-softgray/80 dark:placeholder:text-[#61736A] focus:outline-none focus:border-primary-500 dark:focus:border-emerald-400/60 transition-all shadow-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-softgray hover:text-charcoal dark:text-[#9CAE9E] dark:hover:text-white"
                >
                  <i className="fa-solid fa-circle-xmark text-sm"></i>
                </button>
              )}
            </label>

            <div ref={catDropdownRef} className="relative col-span-7 md:col-span-3">
              <button
                type="button"
                onClick={onToggleCatOpen}
                className="w-full h-10 sm:h-11 px-3 sm:px-3.5 rounded-xl sm:rounded-2xl bg-white dark:bg-[#141C19] border border-primary-200/70 dark:border-white/[0.09] text-xs sm:text-sm font-semibold text-charcoal dark:text-[#F0F4F2] flex items-center justify-between gap-2 hover:border-primary-400 dark:hover:border-emerald-400/40 transition-colors shadow-sm"
              >
                <span className="truncate flex items-center gap-2">
                  <i className="fa-solid fa-layer-group text-[11px] text-primary-600 dark:text-emerald-400 shrink-0"></i>
                  <span className="truncate">{activeCatObj ? catLabel(activeCatObj) : 'All Categories'}</span>
                </span>
                <i className={`fa-solid fa-chevron-down text-[10px] text-softgray transition-transform shrink-0 ${isCatOpen ? 'rotate-180' : ''}`}></i>
              </button>

              <AnimatePresence>
                {isCatOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="hidden md:block absolute left-0 right-0 top-full mt-2 w-80 bg-white dark:bg-[#121816] border border-gray-200 dark:border-white/[0.09] rounded-2xl shadow-2xl z-50 overflow-hidden"
                  >
                    <div className="p-2.5 border-b border-black/[0.05] dark:border-white/[0.06]">
                      <input
                        type="text"
                        value={catSearch}
                        onChange={(e) => onCatSearchChange(e.target.value)}
                        placeholder="Filter categories..."
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.07] text-xs text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-400"
                      />
                    </div>
                    <ul className="max-h-72 overflow-y-auto sleek-scrollbar py-1.5">
                      {filteredCats.map((cat, idx) => {
                        const isAct = String(cat.id) === activeCategory;
                        return (
                          <li key={`${cat.id}-${idx}`}>
                            <button
                              type="button"
                              onClick={() => onSelectCategory(String(cat.id))}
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

            <div className="col-span-5 md:col-span-3">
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
                        : 'text-softgray dark:text-[#9CAE9E] hover:text-charcoal dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden md:flex md:col-span-2 items-center gap-2">
              <button
                type="button"
                onClick={onOpenRandom}
                disabled={randomLoading}
                title="Random Dua"
                className="flex-1 h-11 px-3 rounded-2xl bg-white dark:bg-[#141C19] border border-primary-200/70 dark:border-white/[0.09] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] hover:border-primary-400 dark:hover:border-emerald-400/40 flex items-center justify-center gap-1.5 transition-colors shadow-sm disabled:opacity-60"
              >
                <i className={`fa-solid ${randomLoading ? 'fa-spinner fa-spin' : 'fa-shuffle'} text-[11px] text-primary-600 dark:text-emerald-400`}></i>
                <span>Random</span>
              </button>
              <button
                type="button"
                onClick={onToggleSavedOnly}
                title="Saved Duas"
                className={`h-11 px-3 rounded-2xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors shadow-sm ${
                  showSavedOnly
                    ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500'
                    : 'bg-white dark:bg-[#141C19] text-charcoal dark:text-[#F0F4F2] border-primary-200/70 dark:border-white/[0.09] hover:border-primary-400'
                }`}
              >
                <i className={`fa-${showSavedOnly ? 'solid' : 'regular'} fa-bookmark text-[11px]`}></i>
                <span className="tabular-nums">{savedCount}</span>
              </button>
            </div>
          </div>

          {/* All Category Chips (Horizontal scroll on mobile, wrapped on desktop) */}
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar md:flex-wrap md:overflow-visible pb-0.5 -mx-4 px-4 sm:mx-0 sm:px-0">
              <button
                type="button"
                onClick={onOpenRandom}
                disabled={randomLoading}
                className="md:hidden shrink-0 h-8 px-3 rounded-full bg-accent/15 dark:bg-accent/20 border border-accent/30 text-[11px] font-semibold text-accent-dark dark:text-accent-light flex items-center gap-1.5 disabled:opacity-60"
              >
                <i className={`fa-solid ${randomLoading ? 'fa-spinner fa-spin' : 'fa-shuffle'} text-[10px]`}></i>
                Random
              </button>
              <button
                type="button"
                onClick={onToggleSavedOnly}
                className={`md:hidden shrink-0 h-8 px-3 rounded-full border text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                  showSavedOnly
                    ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500'
                    : 'bg-white dark:bg-[#141C19] text-charcoal dark:text-[#F0F4F2] border-primary-200/70 dark:border-white/[0.08]'
                }`}
              >
                <i className={`fa-${showSavedOnly ? 'solid' : 'regular'} fa-bookmark text-[10px]`}></i>
                Saved ({savedCount})
              </button>

              {categories.map((cat, idx) => {
                const isAct = String(cat.id) === activeCategory && !debouncedSearch && !showSavedOnly;
                return (
                  <button
                    key={`chip-${cat.id}-${idx}`}
                    type="button"
                    onClick={() => onSelectCategory(String(cat.id))}
                    className={`shrink-0 h-8 px-3.5 rounded-full text-[11px] sm:text-xs font-medium border transition-all ${
                      isAct
                        ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500 shadow-sm'
                        : 'bg-white/90 dark:bg-[#141C19] text-charcoal dark:text-[#C7D3CD] border-primary-100 dark:border-white/[0.08] hover:border-primary-300'
                    }`}
                  >
                    {catLabel(cat)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
