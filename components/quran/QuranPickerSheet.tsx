"use client";
import { AnimatePresence, motion } from 'framer-motion';
import { type QuranBrowseMode, type QuranJuz, type QuranSurah } from './types';

interface QuranPickerSheetProps {
  isOpen: boolean;
  browseMode: QuranBrowseMode;
  pickerSearch: string;
  onPickerSearchChange: (val: string) => void;
  onClose: () => void;
  filteredSurahs: QuranSurah[];
  activeSurah: number;
  onSelectSurah: (num: number) => void;
  filteredJuzs: QuranJuz[];
  activeJuz: number;
  onSelectJuz: (num: number) => void;
}

export default function QuranPickerSheet({
  isOpen,
  browseMode,
  pickerSearch,
  onPickerSearchChange,
  onClose,
  filteredSurahs,
  activeSurah,
  onSelectSurah,
  filteredJuzs,
  activeJuz,
  onSelectJuz,
}: QuranPickerSheetProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="md:hidden fixed inset-0 z-[90] bg-black/55 backdrop-blur-xs flex items-end"
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[82dvh] bg-white dark:bg-[#121816] rounded-t-[28px] border-t border-white/10 shadow-2xl flex flex-col"
          >
            <div className="pt-3 pb-2 flex justify-center">
              <span className="w-10 h-1 rounded-full bg-gray-300 dark:bg-white/20" />
            </div>
            <div className="px-5 pb-3 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between">
              <h3 className="text-base font-bold text-charcoal dark:text-[#F0F4F2]">
                {browseMode === 'surah' ? 'All 114 Surahs' : 'All 30 Paras (Juz)'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#17201D] text-softgray flex items-center justify-center"
              >
                <i className="fa-solid fa-xmark text-sm"></i>
              </button>
            </div>
            <div className="p-3 border-b border-black/[0.05] dark:border-white/[0.06]">
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => onPickerSearchChange(e.target.value)}
                placeholder={browseMode === 'surah' ? 'Filter Surah by name or number...' : 'Filter Para / Juz...'}
                className="w-full h-10 px-3.5 rounded-xl bg-gray-50 dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-sm text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-500"
              />
            </div>
            <ul className="overflow-y-auto sleek-scrollbar px-3 py-2 space-y-1">
              {browseMode === 'surah'
                ? filteredSurahs.map((s) => {
                    const isAct = s.number === activeSurah;
                    return (
                      <li key={`sheet-surah-${s.number}`}>
                        <button
                          type="button"
                          onClick={() => onSelectSurah(s.number)}
                          className={`w-full px-3.5 py-3 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors ${
                            isAct
                              ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                              : 'text-charcoal dark:text-[#F0F4F2] active:bg-gray-100 dark:active:bg-[#17201D]'
                          }`}
                        >
                          <div className="min-w-0 flex items-center gap-3">
                            <span className="w-7 h-7 rounded-lg bg-primary-100/70 dark:bg-[#17201D] text-xs font-bold text-primary-700 dark:text-emerald-300 flex items-center justify-center tabular-nums shrink-0">
                              {s.number}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm truncate">{s.englishName}</p>
                              <p className="text-[11px] text-softgray dark:text-[#9CAE9E] truncate">
                                {s.englishNameTranslation} • {s.numberOfAyahs} ayahs
                              </p>
                            </div>
                          </div>
                          <span dir="rtl" lang="ar" className="font-arabic text-lg text-accent-dark dark:text-accent shrink-0">
                            {s.name}
                          </span>
                        </button>
                      </li>
                    );
                  })
                : filteredJuzs.map((j) => {
                    const isAct = j.juz === activeJuz;
                    return (
                      <li key={`sheet-juz-${j.juz}`}>
                        <button
                          type="button"
                          onClick={() => onSelectJuz(j.juz)}
                          className={`w-full px-3.5 py-3 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors ${
                            isAct
                              ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                              : 'text-charcoal dark:text-[#F0F4F2] active:bg-gray-100 dark:active:bg-[#17201D]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm">Para / Juz {j.juz}</p>
                            {j.startSurahName && (
                              <p className="text-xs text-softgray dark:text-[#9CAE9E] truncate">
                                Starts at {j.startSurahName} ({j.startSurah}:{j.startAyah})
                              </p>
                            )}
                          </div>
                          {j.startSurahArabic && (
                            <span dir="rtl" lang="ar" className="font-arabic text-lg text-accent-dark dark:text-accent shrink-0">
                              {j.startSurahArabic}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
