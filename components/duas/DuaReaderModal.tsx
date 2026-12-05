"use client";
import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ARABIC_SIZES,
  type DisplayLang,
  type DuaItem,
  type DuaSegment,
  extractLangFields,
  formatRefText,
} from './types';

function ReferenceBlock({
  enRef,
  bnRef,
  displayLang,
  className = '',
}: {
  enRef: string;
  bnRef: string;
  displayLang: DisplayLang;
  className?: string;
}) {
  const showEn = displayLang !== 'bn' && Boolean(enRef);
  const showBn = displayLang !== 'en' && Boolean(bnRef) && (!showEn || bnRef !== enRef);
  const fallbackOnly = !showEn && !showBn && (enRef || bnRef);

  if (!showEn && !showBn && !fallbackOnly) return null;

  return (
    <div className={`pt-3 border-t border-primary-100/80 dark:border-white/[0.06] space-y-1.5 ${className}`}>
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
        <i className="fa-solid fa-book-open text-[10px]"></i>
        <span>Source</span>
      </div>
      {showEn && (
        <p className="text-xs text-softgray dark:text-[#9CAE9E] leading-relaxed">
          {showBn && <span className="font-semibold text-accent-dark dark:text-accent mr-1.5">EN:</span>}
          {enRef}
        </p>
      )}
      {showBn && (
        <p className="text-xs text-softgray dark:text-[#9CAE9E] leading-relaxed">
          {showEn && <span className="font-semibold text-primary-700 dark:text-emerald-400 mr-1.5">বাং:</span>}
          {bnRef}
        </p>
      )}
      {fallbackOnly && (
        <p className="text-xs text-softgray dark:text-[#9CAE9E] leading-relaxed">{enRef || bnRef}</p>
      )}
    </div>
  );
}

function LanguageTranslationCard({
  langLabel,
  accentClass,
  pronText,
  transText,
  italicPron = false,
}: {
  langLabel: string;
  accentClass: string;
  pronText?: string;
  transText?: string;
  italicPron?: boolean;
}) {
  if (!pronText && !transText) return null;
  const showPron = Boolean(pronText && pronText !== transText);

  return (
    <div className="space-y-2 border-l-2 border-primary-100 dark:border-white/[0.08] pl-3.5 sm:pl-4">
      <div className="flex items-center gap-2">
        <span className={`inline-block w-1.5 h-1.5 rounded-full ${accentClass}`} />
        <span className="text-[11px] font-bold uppercase tracking-wider text-softgray dark:text-[#8FA399]">
          {langLabel}
        </span>
      </div>

      {showPron && (
        <p className={`text-xs sm:text-[13px] text-primary-700/90 dark:text-emerald-300/90 leading-relaxed ${italicPron ? 'italic' : ''}`}>
          {pronText}
        </p>
      )}

      {transText && (
        <p className="text-[15px] sm:text-base text-charcoal dark:text-[#EEF3F0] leading-[1.75]">
          {transText}
        </p>
      )}
    </div>
  );
}

interface DuaReaderModalProps {
  selectedDua: DuaItem | null;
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

export default function DuaReaderModal({
  selectedDua,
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
}: DuaReaderModalProps) {
  const modalBodyRef = useRef<HTMLDivElement>(null);
  const swipeStartX = useRef<number | null>(null);
  const swipeStartY = useRef<number | null>(null);

  useEffect(() => {
    modalBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedDua?.id]);

  useEffect(() => {
    if (!selectedDua) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && currentIndex > 0) onPrev();
      if (e.key === 'ArrowRight' && currentIndex >= 0 && currentIndex < totalInView - 1) onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedDua, currentIndex, totalInView, onClose, onPrev, onNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    swipeStartX.current = e.touches[0].clientX;
    swipeStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (swipeStartX.current == null || swipeStartY.current == null) return;
    const dx = e.changedTouches[0].clientX - swipeStartX.current;
    const dy = e.changedTouches[0].clientY - swipeStartY.current;
    swipeStartX.current = null;
    swipeStartY.current = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && currentIndex >= 0 && currentIndex < totalInView - 1) onNext();
      else if (dx > 0 && currentIndex > 0) onPrev();
    }
  };

  return (
    <AnimatePresence>
      {selectedDua && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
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
            className="w-full sm:max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[88dvh] flex flex-col bg-[#FDFBF7] dark:bg-[#101614] border-t sm:border border-black/[0.06] dark:border-white/[0.08] rounded-t-[28px] sm:rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1 rounded-full bg-gray-300 dark:bg-white/20" />
            </div>

            {/* Sticky Modal Top Bar */}
            <div className="px-4 sm:px-7 py-3 sm:py-3.5 border-b border-primary-100/70 dark:border-white/[0.07] flex items-center justify-between gap-2 shrink-0 bg-white/85 dark:bg-[#121816]/90 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/70 border border-primary-100 dark:border-emerald-500/20 text-xs font-bold text-primary-700 dark:text-emerald-300 tabular-nums">
                  Dua #{selectedDua.id}
                </span>
                <div className="inline-flex items-center rounded-full bg-gray-100 dark:bg-[#17201D] p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeArabicSize(-1)}
                    disabled={arabicSizeIdx === 0}
                    aria-label="Decrease Arabic font size"
                    className="w-7 h-7 rounded-full text-[11px] font-bold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35 hover:bg-white dark:hover:bg-[#22302B] transition-colors"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeArabicSize(1)}
                    disabled={arabicSizeIdx === ARABIC_SIZES.length - 1}
                    aria-label="Increase Arabic font size"
                    className="w-7 h-7 rounded-full text-xs font-bold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35 hover:bg-white dark:hover:bg-[#22302B] transition-colors"
                  >
                    A+
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={onToggleSave}
                  aria-label={isSaved ? 'Saved' : 'Save'}
                  className={`h-9 px-2.5 sm:px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    isSaved
                      ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]'
                      : 'bg-gray-100 dark:bg-[#17201D] text-charcoal dark:text-[#F0F4F2]'
                  }`}
                >
                  <i className={`fa-${isSaved ? 'solid' : 'regular'} fa-bookmark`}></i>
                  <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={onCopy}
                  className="h-9 px-3 rounded-full bg-gray-100 dark:bg-[#17201D] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] hover:bg-gray-200 dark:hover:bg-primary-900/50 flex items-center gap-1.5 transition-colors"
                >
                  <i className={`fa-regular ${isCopied ? 'fa-circle-check text-emerald-500' : 'fa-copy'}`}></i>
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#9CAE9E] hover:text-charcoal dark:hover:text-white flex items-center justify-center transition-colors"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>

            {/* Scrollable Reader Body */}
            <div ref={modalBodyRef} className="flex-1 overflow-y-auto sleek-scrollbar px-4 sm:px-7 py-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                {(() => {
                  const { enTitle, bnTitle } = extractLangFields(selectedDua);
                  const modalTitle = displayLang === 'bn' ? bnTitle || enTitle : enTitle || bnTitle;
                  const modalSubTitle = displayLang === 'both' && bnTitle && bnTitle !== modalTitle ? bnTitle : '';
                  if (!modalTitle) return <div />;
                  return (
                    <div className="min-w-0">
                      <h2 className="text-lg sm:text-2xl font-bold text-charcoal dark:text-[#F0F4F2] leading-snug">
                        {modalTitle}
                      </h2>
                      {modalSubTitle && (
                        <p className="text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] mt-1">
                          {modalSubTitle}
                        </p>
                      )}
                    </div>
                  );
                })()}

                <div className="inline-grid grid-cols-3 gap-0.5 p-1 rounded-xl bg-gray-100 dark:bg-[#17201D] shrink-0 self-start">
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
                          ? 'bg-white dark:bg-primary-700 text-primary-700 dark:text-white shadow-sm'
                          : 'text-softgray dark:text-[#9CAE9E]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {loadingDetail ? (
                <p className="text-sm text-softgray dark:text-[#9CAE9E] py-8 text-center">Loading full dua...</p>
              ) : (
                (() => {
                  const rawSegs = selectedDua.segments && selectedDua.segments.length > 0 ? selectedDua.segments : [selectedDua];
                  const hasMultipleSegs = (selectedDua.segments?.length || 0) > 1;
                  const segmentsToRender: (DuaItem | DuaSegment)[] =
                    rawSegs.length === 1 && selectedDua.segments?.length === 1
                      ? [
                          {
                            ...selectedDua,
                            ...selectedDua.segments[0],
                            en: selectedDua.segments[0].en || selectedDua.en,
                            bn: selectedDua.segments[0].bn || selectedDua.bn,
                            pronunciation: selectedDua.segments[0].pronunciation || selectedDua.pronunciation,
                            reference: selectedDua.segments[0].reference || selectedDua.reference,
                          },
                        ]
                      : rawSegs;
                  const { enText: topEnText, enPron: topEnPron, enRef: topEnRef, bnRef: topBnRef } = extractLangFields(selectedDua);
                  const topRefText = formatRefText(topEnRef, topBnRef, displayLang);
                  const anySegHasEn = segmentsToRender.some((s) => {
                    const f = extractLangFields(s);
                    return Boolean(f.enText || f.enPron);
                  });

                  return (
                    <div className="space-y-6">
                      {segmentsToRender.map((seg, idx) => {
                        const { enText, bnText, enPron, bnPron, enRef: segEnRef, bnRef: segBnRef } = extractLangFields(seg);
                        const segObj = seg as DuaSegment;
                        const segRefText = formatRefText(segEnRef, segBnRef, displayLang);
                        const showSegRef = Boolean(segRefText && (!hasMultipleSegs || segRefText !== topRefText));
                        return (
                          <div key={idx} className="space-y-4">
                            {hasMultipleSegs && (
                              <div className="flex items-center gap-3 pt-1">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-accent-dark dark:text-accent">
                                  Part {idx + 1} of {segmentsToRender.length}
                                </span>
                                <span className="h-px flex-1 bg-primary-100/80 dark:bg-white/[0.06]" />
                              </div>
                            )}

                            {(segObj.enTop || segObj.top) && (
                              <div className="border-l-2 border-accent/70 pl-3 text-xs sm:text-sm italic text-softgray dark:text-[#9CAE9E] space-y-1">
                                {displayLang !== 'bn' && segObj.enTop && <p>{segObj.enTop}</p>}
                                {displayLang !== 'en' && segObj.top && (displayLang === 'bn' || segObj.top !== segObj.enTop) && <p>{segObj.top}</p>}
                                {displayLang === 'en' && !segObj.enTop && segObj.top && <p>{segObj.top}</p>}
                              </div>
                            )}

                            {seg.arabic && (
                              <div className="rounded-2xl bg-white dark:bg-[#161F1C] border border-accent/25 dark:border-white/[0.07] shadow-[0_2px_16px_rgba(15,61,46,0.04)] p-5 sm:p-6">
                                <p dir="rtl" lang="ar" className={`font-arabic text-charcoal dark:text-[#F0F4F2] text-right ${ARABIC_SIZES[arabicSizeIdx]}`}>
                                  {seg.arabic}
                                </p>
                              </div>
                            )}

                            {displayLang !== 'bn' && (enPron || enText) && (
                              <LanguageTranslationCard
                                langLabel="English"
                                accentClass="bg-accent"
                                pronText={enPron}
                                transText={enText}
                                italicPron
                              />
                            )}

                            {displayLang !== 'en' && (bnPron || bnText) && (
                              <LanguageTranslationCard
                                langLabel="বাংলা"
                                accentClass="bg-primary-600 dark:bg-emerald-400"
                                pronText={bnPron}
                                transText={bnText}
                              />
                            )}

                            {(segObj.enBottom || segObj.bottom) && (
                              <div className="border-l-2 border-primary-500/60 dark:border-emerald-400/50 pl-3 text-xs sm:text-sm text-primary-800 dark:text-emerald-200/90 space-y-1">
                                {displayLang !== 'bn' && segObj.enBottom && <p>{segObj.enBottom}</p>}
                                {displayLang !== 'en' && segObj.bottom && (displayLang === 'bn' || segObj.bottom !== segObj.enBottom) && <p>{segObj.bottom}</p>}
                                {displayLang === 'en' && !segObj.enBottom && segObj.bottom && <p>{segObj.bottom}</p>}
                              </div>
                            )}

                            {showSegRef && (
                              <ReferenceBlock enRef={segEnRef} bnRef={segBnRef} displayLang={displayLang} />
                            )}
                          </div>
                        );
                      })}

                      {!anySegHasEn && displayLang !== 'bn' && (topEnPron || topEnText) && (
                        <LanguageTranslationCard
                          langLabel="English"
                          accentClass="bg-accent"
                          pronText={topEnPron}
                          transText={topEnText}
                          italicPron
                        />
                      )}

                      {hasMultipleSegs && (topEnRef || topBnRef) && (
                        <ReferenceBlock enRef={topEnRef} bnRef={topBnRef} displayLang={displayLang} />
                      )}
                    </div>
                  );
                })()
              )}
            </div>

            {/* Sticky Bottom Reader Navigation */}
            {totalInView > 1 && currentIndex !== -1 && (
              <div className="px-4 sm:px-7 py-3 border-t border-black/[0.06] dark:border-white/[0.07] bg-white/95 dark:bg-[#121816]/95 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  disabled={currentIndex <= 0}
                  onClick={onPrev}
                  className="h-9 px-3.5 rounded-xl bg-gray-100 dark:bg-[#17201D] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35 hover:bg-gray-200 dark:hover:bg-[#1F2A26] transition-colors flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-chevron-left text-[10px]"></i>
                  Previous
                </button>
                <span className="text-xs font-medium text-softgray dark:text-[#9CAE9E] tabular-nums">
                  {currentIndex + 1} of {totalInView}
                </span>
                <button
                  type="button"
                  disabled={currentIndex >= totalInView - 1}
                  onClick={onNext}
                  className="h-9 px-3.5 rounded-xl bg-primary-700 dark:bg-emerald-600 text-xs font-semibold text-white disabled:opacity-35 hover:bg-primary-600 transition-colors flex items-center gap-1.5"
                >
                  Next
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
