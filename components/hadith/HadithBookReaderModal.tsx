"use client";
import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ARABIC_SIZES,
  type BrowseMode,
  type DisplayLang,
  type HadithItem,
  extractHadithFields,
} from './types';

function HadithLangSection({
  langLabel,
  accentClass,
  title,
  pronText,
  bodyText,
  explanation,
  hints,
  attribution,
  grade,
  italicPron = false,
}: {
  langLabel: string;
  accentClass: string;
  title?: string;
  pronText?: string;
  bodyText?: string;
  explanation?: string;
  hints?: string[];
  attribution?: string;
  grade?: string;
  italicPron?: boolean;
}) {
  if (!title && !pronText && !bodyText && !explanation) return null;
  const showPron = Boolean(pronText && pronText !== bodyText);

  return (
    <div className="space-y-2.5 border-l-2 border-accent/45 dark:border-white/[0.09] pl-3.5 sm:pl-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`inline-block w-1.5 h-1.5 rounded-full ${accentClass}`} />
          <span className="text-[11px] font-bold uppercase tracking-wider text-softgray dark:text-[#8FA399]">
            {langLabel}
          </span>
        </div>
        {grade && (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 border border-primary-100 dark:border-emerald-500/20">
            {grade}
          </span>
        )}
      </div>

      {title && (
        <h3 className="text-sm sm:text-base font-bold text-charcoal dark:text-[#F0F4F2] leading-snug">
          {title}
        </h3>
      )}

      {showPron && (
        <p className={`text-xs sm:text-[13px] text-primary-700/90 dark:text-emerald-300/90 leading-relaxed ${italicPron ? 'italic' : ''}`}>
          {pronText}
        </p>
      )}

      {bodyText && (
        <p className="text-[15px] sm:text-base text-charcoal dark:text-[#EEF3F0] leading-[1.8]">
          {bodyText}
        </p>
      )}

      {explanation && (
        <div className="pt-2 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
            {langLabel === 'বাংলা' ? 'ব্যাখ্যা' : 'Explanation'}
          </p>
          <p className="text-xs sm:text-sm text-softgray dark:text-[#B4C4BC] leading-relaxed">
            {explanation}
          </p>
        </div>
      )}

      {hints && hints.length > 0 && (
        <div className="pt-2 space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-primary-700 dark:text-emerald-400">
            {langLabel === 'বাংলা' ? 'শিক্ষণীয় বিষয়' : 'Key Lessons'}
          </p>
          <ul className="space-y-1 text-xs sm:text-sm text-softgray dark:text-[#B4C4BC] list-disc pl-4">
            {hints.map((hint, idx) => (
              <li key={idx} className="leading-relaxed">
                {hint}
              </li>
            ))}
          </ul>
        </div>
      )}

      {attribution && (
        <p className="text-[11px] text-softgray dark:text-[#869990] pt-1">
          <i className="fa-solid fa-book-open text-[10px] mr-1.5 text-accent-dark dark:text-accent"></i>
          {attribution}
        </p>
      )}
    </div>
  );
}

interface HadithBookReaderModalProps {
  selectedHadith: HadithItem | null;
  hadithKey: string;
  browseMode: BrowseMode;
  bookTitle?: string;
  chapterTitle?: string;
  displayLang: DisplayLang;
  onChangeDisplayLang: (lang: DisplayLang) => void;
  arabicSizeIdx: number;
  onChangeArabicSize: (delta: number) => void;
  loadingDetail: boolean;
  isSaved: boolean;
  isCopied: boolean;
  currentIndex: number;
  totalInView: number;
  onClose: () => void;
  onToggleSave: () => void;
  onCopy: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export default function HadithBookReaderModal({
  selectedHadith,
  hadithKey,
  browseMode,
  bookTitle,
  chapterTitle,
  displayLang,
  onChangeDisplayLang,
  arabicSizeIdx,
  onChangeArabicSize,
  loadingDetail,
  isSaved,
  isCopied,
  currentIndex,
  totalInView,
  onClose,
  onToggleSave,
  onCopy,
  onPrev,
  onNext,
}: HadithBookReaderModalProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [pageDir, setPageDir] = useState<1 | -1>(1);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handlePrev = () => {
    if (currentIndex <= 0) return;
    setPageDir(-1);
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    onPrev();
  };

  const handleNext = () => {
    if (currentIndex < 0 || currentIndex >= totalInView - 1) return;
    setPageDir(1);
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    onNext();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current == null || touchStartY.current == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  return (
    <AnimatePresence>
      {selectedHadith && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative w-full sm:max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[88dvh] flex flex-col bg-[#FBF7EE] dark:bg-[#121815] border-t sm:border border-accent/35 dark:border-white/[0.08] border-l-4 sm:border-l-[6px] border-l-primary-700 dark:border-l-emerald-500/45 rounded-t-[28px] sm:rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1 rounded-full bg-accent/40 dark:bg-white/20" />
            </div>

            {/* Book Toolbar Header */}
            <div className="px-4 sm:px-7 py-3 border-b border-accent/20 dark:border-white/[0.07] flex items-center justify-between gap-2 shrink-0 bg-[#F7F1E3]/90 dark:bg-[#151D1A]/95 backdrop-blur-md">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2.5 py-1 rounded-full bg-primary-700/10 dark:bg-emerald-950/70 border border-primary-700/15 dark:border-emerald-500/20 text-xs font-bold text-primary-700 dark:text-emerald-300 tabular-nums truncate">
                  Hadith #{extractHadithFields(selectedHadith).num}
                </span>
                <div className="inline-flex items-center rounded-full bg-white/80 dark:bg-[#1B2521] border border-accent/20 dark:border-white/[0.06] p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeArabicSize(-1)}
                    disabled={arabicSizeIdx === 0}
                    aria-label="Decrease Arabic font size"
                    className="w-7 h-7 rounded-full text-[11px] font-bold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35 hover:bg-primary-50 dark:hover:bg-[#22302B] transition-colors"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeArabicSize(1)}
                    disabled={arabicSizeIdx === ARABIC_SIZES.length - 1}
                    aria-label="Increase Arabic font size"
                    className="w-7 h-7 rounded-full text-xs font-bold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35 hover:bg-primary-50 dark:hover:bg-[#22302B] transition-colors"
                  >
                    A+
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onToggleSave}
                  className={`h-9 px-2.5 sm:px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                    isSaved
                      ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500'
                      : 'bg-white/85 dark:bg-[#1B2521] border-accent/20 dark:border-white/[0.06] text-charcoal dark:text-[#F0F4F2]'
                  }`}
                >
                  <i className={`fa-${isSaved ? 'solid' : 'regular'} fa-bookmark`}></i>
                  <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={onCopy}
                  className="h-9 px-3 rounded-full bg-white/85 dark:bg-[#1B2521] border border-accent/20 dark:border-white/[0.06] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] hover:bg-white dark:hover:bg-primary-900/50 flex items-center gap-1.5 transition-colors"
                >
                  <i className={`fa-regular ${isCopied ? 'fa-circle-check text-emerald-500' : 'fa-copy'}`}></i>
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close book"
                  className="w-9 h-9 rounded-full bg-white/85 dark:bg-[#1B2521] border border-accent/20 dark:border-white/[0.06] text-softgray dark:text-[#9CAE9E] hover:text-charcoal dark:hover:text-white flex items-center justify-center transition-colors"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>

            {/* Book Page Content */}
            <div ref={bodyRef} className="flex-1 overflow-y-auto sleek-scrollbar px-4 sm:px-7 py-5">
              {/* Running Book Header + Language Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-accent/20 dark:border-white/[0.06]">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-accent-dark dark:text-accent truncate">
                    {selectedHadith.bookName || bookTitle || (browseMode === 'topics' ? 'HadeethEnc Volume' : 'Hadith Book')}
                  </p>
                  {chapterTitle && (
                    <p className="text-xs text-softgray dark:text-[#9CAE9E] truncate mt-0.5">
                      {chapterTitle}
                    </p>
                  )}
                </div>

                <div className="inline-grid grid-cols-3 gap-0.5 p-1 rounded-xl bg-white/80 dark:bg-[#19221F] border border-accent/20 dark:border-white/[0.06] shrink-0">
                  {(
                    [
                      { id: 'en', label: 'EN' },
                      { id: 'bn', label: 'বাংলা' },
                      { id: 'both', label: 'Both' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={`modal-${tab.id}`}
                      type="button"
                      onClick={() => onChangeDisplayLang(tab.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                        displayLang === tab.id
                          ? 'bg-primary-700 text-white shadow-sm'
                          : 'text-softgray dark:text-[#9CAE9E]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {loadingDetail ? (
                <p className="text-sm text-softgray dark:text-[#9CAE9E] py-12 text-center">
                  Opening page...
                </p>
              ) : (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={hadithKey}
                    initial={{ opacity: 0, x: pageDir * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: pageDir * -24 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="rounded-2xl border border-accent/25 dark:border-white/[0.06] bg-white/65 dark:bg-[#151D1A]/70 p-4 sm:p-6 space-y-5"
                  >
                    {(() => {
                      const f = extractHadithFields(selectedHadith);
                      return (
                        <>
                          {selectedHadith.arabic && (
                            <div className="rounded-2xl bg-[#FDFBF6] dark:bg-[#19231F] border border-accent/25 dark:border-white/[0.07] p-4 sm:p-6 shadow-[inset_0_1px_0_rgba(200,169,106,0.15)]">
                              <p dir="rtl" lang="ar" className={`font-arabic text-charcoal dark:text-[#F0F4F2] text-right ${ARABIC_SIZES[arabicSizeIdx]}`}>
                                {selectedHadith.arabic}
                              </p>
                            </div>
                          )}

                          {displayLang !== 'bn' && (
                            <HadithLangSection
                              langLabel="English"
                              accentClass="bg-accent"
                              title={f.enTitle}
                              pronText={f.enPron}
                              bodyText={f.enText}
                              explanation={f.enExplanation}
                              hints={f.enHints}
                              attribution={f.enAttribution}
                              grade={f.enGrade}
                              italicPron
                            />
                          )}

                          {displayLang !== 'en' && (
                            <HadithLangSection
                              langLabel="বাংলা"
                              accentClass="bg-primary-600 dark:bg-emerald-400"
                              title={f.bnTitle}
                              pronText={f.bnPron}
                              bodyText={f.bnText}
                              explanation={f.bnExplanation}
                              hints={f.bnHints}
                              attribution={f.bnAttribution}
                              grade={f.bnGrade}
                            />
                          )}

                          {f.refStr && (
                            <div className="pt-3 border-t border-accent/20 dark:border-white/[0.06] text-xs text-softgray dark:text-[#9CAE9E] flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5">
                                <i className="fa-solid fa-scroll text-[10px] text-accent-dark dark:text-accent"></i>
                                <span>
                                  <strong className="text-charcoal dark:text-[#C7D3CD]">Citation:</strong> {f.refStr}
                                </span>
                              </span>
                              <span className="sm:hidden text-[10px] opacity-70">Swipe to turn page</span>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>

            {/* Book Folio Page-Turn Footer */}
            {totalInView > 1 && currentIndex !== -1 && (
              <div className="px-4 sm:px-7 py-3 border-t border-accent/20 dark:border-white/[0.07] bg-[#F7F1E3]/95 dark:bg-[#151D1A]/95 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  disabled={currentIndex <= 0}
                  onClick={handlePrev}
                  className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#1B2521] border border-accent/20 dark:border-white/[0.07] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35 hover:border-primary-400 transition-colors flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-chevron-left text-[10px]"></i>
                  Prev Page
                </button>
                <span className="text-xs font-semibold text-softgray dark:text-[#9CAE9E] tabular-nums">
                  Page {currentIndex + 1} of {totalInView}
                </span>
                <button
                  type="button"
                  disabled={currentIndex >= totalInView - 1}
                  onClick={handleNext}
                  className="h-9 px-3.5 rounded-xl bg-primary-700 dark:bg-emerald-600 text-xs font-semibold text-white disabled:opacity-35 hover:bg-primary-600 transition-colors flex items-center gap-1.5"
                >
                  Next Page
                  <i className="fa-solid fa-chevron-right text-[10px]"></i>
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
