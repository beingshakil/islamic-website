"use client";
import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  ARABIC_SIZES,
  type BrowseMode,
  type DisplayLang,
  type HadithCollection,
  type HadithItem,
  type HadithSection,
  type PaperTheme,
  extractHadithFields,
} from './types';

// Dynamically import react-pageflip client-side only to avoid SSR window errors
const HTMLFlipBook = dynamic(() => import('react-pageflip').then((m) => m.default as React.ComponentType<any>), {
  ssr: false,
  loading: () => (
    <div className="w-full max-w-3xl h-[540px] mx-auto rounded-3xl bg-[#FCF8EE] dark:bg-[#131A17] border border-accent/30 flex items-center justify-center text-sm text-softgray dark:text-[#9CAE9E]">
      Opening book pages...
    </div>
  ),
});

interface PageShellProps {
  children: React.ReactNode;
  className?: string;
  paperTheme: PaperTheme;
}

const PageShell = React.forwardRef<HTMLDivElement, PageShellProps>(({ children, className = '', paperTheme }, ref) => {
  const themeClasses =
    paperTheme === 'night'
      ? 'bg-[#121815] text-[#EEF3F0] border-white/[0.08]'
      : paperTheme === 'sepia'
        ? 'bg-[#F3E7CE] text-[#2C2418] border-[#D8C39E]'
        : 'bg-[#FBF7EE] text-charcoal border-accent/30';

  return (
    <div
      ref={ref}
      className={`h-full w-full border shadow-[inset_0_0_24px_rgba(15,61,46,0.05)] overflow-hidden flex flex-col select-text ${themeClasses} ${className}`}
    >
      {children}
    </div>
  );
});
PageShell.displayName = 'PageShell';

interface HadithFlipBookProps {
  hadiths: HadithItem[];
  browseMode: BrowseMode;
  bookObj?: HadithCollection;
  bookLabel: (c: HadithCollection) => string;
  sections: HadithSection[];
  activeSection: string;
  sectionLabel: (s: HadithSection) => string;
  onSelectSection: (id: string) => void;
  displayLang: DisplayLang;
  arabicSizeIdx: number;
  onChangeArabicSize: (delta: number) => void;
  savedKeys: string[];
  copiedKey: string | null;
  makeKey: (h: HadithItem) => string;
  onToggleSave: (key: string) => void;
  onCopy: (h: HadithItem) => void;
  onOpenFullModal: (h: HadithItem) => void;
  page: number;
  totalPages: number;
  onPrevBatch: () => void;
  onNextBatch: () => void;
}

export default function HadithFlipBook({
  hadiths,
  browseMode,
  bookObj,
  bookLabel,
  sections,
  activeSection,
  sectionLabel,
  onSelectSection,
  displayLang,
  arabicSizeIdx,
  onChangeArabicSize,
  savedKeys,
  copiedKey,
  makeKey,
  onToggleSave,
  onCopy,
  onOpenFullModal,
  page,
  totalPages,
  onPrevBatch,
  onNextBatch,
}: HadithFlipBookProps) {
  const flipRef = useRef<{
    pageFlip: () => {
      flipNext: (corner?: 'top' | 'bottom') => void;
      flipPrev: (corner?: 'top' | 'bottom') => void;
      flip: (p: number, corner?: 'top' | 'bottom') => void;
      turnToPrevPage?: () => void;
      turnToNextPage?: () => void;
      turnToPage?: (p: number) => void;
      getCurrentPageIndex?: () => number;
    };
  } | null>(null);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('ivory');
  const [startPage, setStartPage] = useState(0);
  const [currentFlipPage, setCurrentFlipPage] = useState(0);
  const [dims, setDims] = useState({ width: 340, height: 500, isMobile: true });
  const swipeStartX = useRef<number | null>(null);
  const swipeStartY = useRef<number | null>(null);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    if (isDark) setPaperTheme('night');
  }, []);

  useEffect(() => {
    const update = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 768;
      if (isMobile) {
        setDims({
          width: Math.max(272, Math.min(vw - 24, 430)),
          height: Math.max(430, Math.min(vh - 210, 620)),
          isMobile: true,
        });
      } else {
        setDims({
          width: Math.min(460, Math.floor((vw - 80) / 2)),
          height: Math.max(500, Math.min(vh - 220, 660)),
          isMobile: false,
        });
      }
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Reset startPage to Cover when switching books
  useEffect(() => {
    setStartPage(0);
  }, [bookObj?.id]);

  // Keep page counter synced with startPage when batch/chapter updates
  useEffect(() => {
    setCurrentFlipPage(startPage);
  }, [hadiths, activeSection, bookObj?.id, startPage]);

  const totalBookPages = hadiths.length + 3; // Cover + Index + Hadiths + Back Cover

  const goPrevPage = () => {
    const pf = flipRef.current?.pageFlip();
    if (!pf) return;
    const cur = pf.getCurrentPageIndex?.() ?? currentFlipPage;
    if (cur <= 0) return;
    if (dims.isMobile) {
      if (pf.turnToPrevPage) {
        pf.turnToPrevPage();
      } else {
        pf.flipPrev('top');
      }
    } else {
      pf.flipPrev('top');
    }
  };

  const goNextPage = () => {
    const pf = flipRef.current?.pageFlip();
    if (!pf) return;
    const cur = pf.getCurrentPageIndex?.() ?? currentFlipPage;
    if (cur >= totalBookPages - 1) return;
    if (dims.isMobile) {
      pf.flip(Math.min(totalBookPages - 1, cur + 1), 'top');
    } else {
      pf.flipNext('top');
    }
  };
  const currentSecIdx = sections.findIndex((s) => String(s.section ?? s.id ?? s.number ?? '') === activeSection);
  const activeSecObj = currentSecIdx >= 0 ? sections[currentSecIdx] : undefined;
  const nextSecObj = currentSecIdx >= 0 && currentSecIdx < sections.length - 1 ? sections[currentSecIdx + 1] : null;
  const nextSecId = nextSecObj ? String(nextSecObj.section ?? nextSecObj.id ?? nextSecObj.number ?? currentSecIdx + 2) : '';
  const bookTitleText = bookObj ? bookLabel(bookObj) : browseMode === 'topics' ? 'Topic Hadiths' : 'Hadith Book';

  return (
    <div className="space-y-4">
      {/* Book Reading Comfort Bar */}
      <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-[#FCF8EE] dark:bg-[#131A17] border border-accent/30 dark:border-white/[0.08] shadow-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-softgray dark:text-[#8FA399] mr-1 hidden sm:inline">
            Paper:
          </span>
          {(
            [
              { id: 'ivory', label: 'Ivory', dot: 'bg-[#FBF7EE] border-accent/60' },
              { id: 'sepia', label: 'Sepia', dot: 'bg-[#EEDBB8] border-[#B69258]' },
              { id: 'night', label: 'Night', dot: 'bg-[#121815] border-emerald-400/50' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPaperTheme(t.id)}
              className={`h-8 px-2.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-all ${paperTheme === t.id
                  ? 'bg-primary-700 text-white border-primary-700 shadow-xs'
                  : 'bg-white/70 dark:bg-[#19221F] text-charcoal dark:text-[#C7D3CD] border-accent/20 dark:border-white/[0.06]'
                }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full border ${t.dot}`} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-xl bg-white/80 dark:bg-[#19221F] border border-accent/20 dark:border-white/[0.06] p-0.5">
            <button
              type="button"
              onClick={() => onChangeArabicSize(-1)}
              disabled={arabicSizeIdx === 0}
              className="w-7 h-7 rounded-lg text-[11px] font-bold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onChangeArabicSize(1)}
              disabled={arabicSizeIdx === ARABIC_SIZES.length - 1}
              className="w-7 h-7 rounded-lg text-xs font-bold text-charcoal dark:text-[#F0F4F2] disabled:opacity-35"
            >
              A+
            </button>
          </div>
          <button
            type="button"
            onClick={() => flipRef.current?.pageFlip()?.flip(1)}
            className="h-8 px-3 rounded-xl bg-white/80 dark:bg-[#19221F] border border-accent/20 dark:border-white/[0.06] text-[11px] font-semibold text-primary-700 dark:text-emerald-300 hover:border-primary-400 transition-colors"
          >
            <i className="fa-solid fa-list-ol mr-1.5 text-[10px]"></i>
            Index
          </button>
        </div>
      </div>

      {/* Interactive 3D Flipbook (supports horizontal touch swipe on mobile + corner drag on desktop) */}
      <div
        className="flex justify-center overflow-hidden py-1 sm:py-2"
        onTouchStart={(e) => {
          swipeStartX.current = e.touches[0].clientX;
          swipeStartY.current = e.touches[0].clientY;
        }}
        onTouchEnd={(e) => {
          if (swipeStartX.current == null || swipeStartY.current == null) return;
          const dx = e.changedTouches[0].clientX - swipeStartX.current;
          const dy = e.changedTouches[0].clientY - swipeStartY.current;
          swipeStartX.current = null;
          swipeStartY.current = null;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx < 0) goNextPage();
            else goPrevPage();
          }
        }}
      >
        <HTMLFlipBook
          key={`${dims.isMobile}-${dims.width}-${bookObj?.id || 'book'}-${activeSection}-${page}`}
          ref={flipRef}
          width={dims.width}
          height={dims.height}
          size="fixed"
          minWidth={260}
          maxWidth={480}
          minHeight={420}
          maxHeight={680}
          showCover={true}
          startPage={startPage}
          usePortrait={dims.isMobile}
          mobileScrollSupport={true}
          drawShadow={true}
          maxShadowOpacity={0.45}
          flippingTime={650}
          useMouseEvents={!dims.isMobile}
          disableFlipByClick={dims.isMobile}
          clickEventForward={true}
          onFlip={(e: { data: number }) => setCurrentFlipPage(e.data)}
          className="mx-auto shadow-2xl"
        >
          {/* PAGE 0: EMBOSSED BOOK COVER */}
          <PageShell paperTheme={paperTheme} className="!bg-gradient-to-br !from-primary-800 !via-primary-700 !to-primary-900 !text-white !border-accent/50">
            <div className="relative h-full p-6 sm:p-8 flex flex-col items-center justify-between text-center">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-islamic-pattern opacity-10" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-3.5 rounded-2xl border-2 border-accent/45" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-5 rounded-xl border border-accent/25" />

              <div className="relative z-10 pt-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-accent-light">
                  Authentic Sunnah Volume
                </p>
              </div>

              <div className="relative z-10 space-y-3 px-2">
                <p dir="rtl" lang="ar" className="font-arabic text-3xl sm:text-4xl text-accent-light">
                  الأَحَادِيثُ النَّبَوِيَّةُ
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  {bookTitleText}
                </h2>
                {activeSecObj && (
                  <p className="text-xs sm:text-sm text-primary-100/90 max-w-xs mx-auto">
                    Chapter {activeSection}: {sectionLabel(activeSecObj)}
                  </p>
                )}
              </div>

              <div className="relative z-10 pb-4 space-y-2">
                <p className="text-[11px] text-primary-100/80">
                  {hadiths.length} Hadiths on this folio • Page {page} of {totalPages}
                </p>
                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-accent/20 border border-accent/40 text-xs font-semibold text-accent-light">
                  Turn page to open <i className="fa-solid fa-arrow-right text-[10px]"></i>
                </span>
              </div>
            </div>
          </PageShell>

          {/* PAGE 1: INSIDE BOOK INDEX (TABLE OF CONTENTS) */}
          <PageShell paperTheme={paperTheme}>
            <div className="h-full p-5 sm:p-6 flex flex-col">
              <div className="pb-3 mb-3 border-b border-accent/25 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-accent-dark dark:text-accent">
                    Table of Contents
                  </p>
                  <h3 className="text-base font-bold">সূচীপত্র • Chapters</h3>
                </div>
                <button
                  type="button"
                  onClick={() => flipRef.current?.pageFlip()?.flip(2)}
                  className="px-2.5 py-1 rounded-lg bg-primary-700 text-white text-[11px] font-semibold"
                >
                  Read →
                </button>
              </div>

              <div
                onPointerDown={(e) => !dims.isMobile && e.stopPropagation()}
                className="flex-1 overflow-y-auto sleek-scrollbar pr-1 space-y-1"
              >
                {sections.map((sec, idx) => {
                  const secId = String(sec.section ?? sec.id ?? sec.number ?? idx + 1);
                  const isAct = secId === activeSection;
                  return (
                    <button
                      key={`flip-idx-${secId}-${idx}`}
                      type="button"
                      onClick={() => {
                        onSelectSection(secId);
                        setTimeout(() => flipRef.current?.pageFlip()?.flip(2), 120);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg flex items-baseline gap-1.5 text-left text-xs transition-colors ${isAct
                          ? 'bg-primary-700/15 text-primary-700 dark:text-emerald-300 font-bold'
                          : 'hover:bg-accent/10 opacity-85'
                        }`}
                    >
                      <span className="font-bold text-accent-dark dark:text-accent tabular-nums shrink-0">{secId}.</span>
                      <span className="truncate">{sectionLabel(sec)}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-accent/20 text-[10px] text-center opacity-60">
                — Index —
              </div>
            </div>
          </PageShell>

          {/* PAGES 2..N+1: HADITH PAGES */}
          {hadiths.map((h, idx) => {
            const f = extractHadithFields(h);
            const k = makeKey(h);
            const isSaved = savedKeys.includes(k);
            const isCopied = copiedKey === k;
            return (
              <PageShell key={`flip-page-${k}-${idx}`} paperTheme={paperTheme}>
                <div className="relative h-full p-4 sm:p-6 flex flex-col">
                  {/* Gold Ribbon Bookmark */}
                  {isSaved && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 right-6 w-3.5 h-6 bg-gradient-to-b from-accent to-accent-dark [clip-path:polygon(0_0,100%_0,100%_100%,50%_75%,0_100%)]"
                    />
                  )}

                  {/* Running Book Header */}
                  <div className="pb-2.5 mb-3 border-b border-accent/25 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent truncate">
                        {h.bookName || bookTitleText}
                      </p>
                      <p className="text-[11px] font-bold opacity-85 tabular-nums">
                        Hadith #{f.num}
                      </p>
                    </div>
                    <div
                      onPointerDown={(e) => !dims.isMobile && e.stopPropagation()}
                      className="flex items-center gap-1 shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSave(k)}
                        aria-label="Bookmark"
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] border ${isSaved
                            ? 'bg-primary-700 text-white border-primary-700'
                            : 'border-accent/25 opacity-75 hover:opacity-100'
                          }`}
                      >
                        <i className={`fa-${isSaved ? 'solid' : 'regular'} fa-bookmark`}></i>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopy(h)}
                        aria-label="Copy"
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] border border-accent/25 opacity-75 hover:opacity-100"
                      >
                        <i className={`fa-regular ${isCopied ? 'fa-circle-check text-emerald-500' : 'fa-copy'}`}></i>
                      </button>
                      {browseMode === 'topics' && (
                        <button
                          type="button"
                          onClick={() => onOpenFullModal(h)}
                          aria-label="Open full explanation"
                          className="h-7 px-2 rounded-full text-[10px] font-semibold bg-primary-700/10 text-primary-700 dark:text-emerald-300"
                        >
                          Explain
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Scrollable Page Content */}
                  <div
                    onPointerDown={(e) => !dims.isMobile && e.stopPropagation()}
                    className="flex-1 overflow-y-auto sleek-scrollbar pr-1.5 space-y-4"
                  >
                    {(f.enTitle || f.bnTitle) && (
                      <h4 className="text-sm sm:text-base font-bold leading-snug">
                        {displayLang === 'bn' ? f.bnTitle || f.enTitle : f.enTitle || f.bnTitle}
                      </h4>
                    )}

                    {h.arabic && (
                      <div className="rounded-xl bg-black/[0.025] dark:bg-white/[0.04] border border-accent/20 p-3.5 sm:p-4">
                        <p dir="rtl" lang="ar" className={`font-arabic text-right ${ARABIC_SIZES[arabicSizeIdx]}`}>
                          {h.arabic}
                        </p>
                      </div>
                    )}

                    {displayLang !== 'bn' && (f.enPron || f.enText) && (
                      <div className="space-y-1.5 border-l-2 border-accent/60 pl-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
                          English
                        </p>
                        {f.enPron && (
                          <p className="text-xs italic opacity-80 leading-relaxed">{f.enPron}</p>
                        )}
                        {f.enText && (
                          <p className="text-xs sm:text-sm leading-[1.75]">{f.enText}</p>
                        )}
                      </div>
                    )}

                    {displayLang !== 'en' && (f.bnPron || f.bnText) && (
                      <div className="space-y-1.5 border-l-2 border-primary-600/60 dark:border-emerald-400/50 pl-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-primary-700 dark:text-emerald-400">
                          বাংলা
                        </p>
                        {f.bnPron && f.bnPron !== f.bnText && (
                          <p className="text-xs text-primary-700 dark:text-emerald-300 leading-relaxed">{f.bnPron}</p>
                        )}
                        {f.bnText && (
                          <p className="text-xs sm:text-sm leading-[1.8]">{f.bnText}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Page Folio Footer */}
                  <div className="pt-2.5 mt-2 border-t border-accent/20 flex items-center justify-between text-[10px] opacity-70">
                    <span className="truncate max-w-[70%]">{f.refStr || bookTitleText}</span>
                    <span className="tabular-nums font-semibold">— {idx + 1} —</span>
                  </div>
                </div>
              </PageShell>
            );
          })}

          {/* LAST PAGE: END OF BATCH / NEXT VOLUME */}
          <PageShell paperTheme={paperTheme}>
            <div className="h-full p-6 flex flex-col items-center justify-center text-center space-y-4">
              <i className="fa-solid fa-book-open text-3xl text-accent"></i>
              <h3 className="text-lg font-bold">End of Current Folio</h3>
              <p className="text-xs opacity-75 max-w-xs">
                Batch {page} of {totalPages}. Load the next set of Hadiths or return to the chapter index.
              </p>
              <div
                onPointerDown={(e) => !dims.isMobile && e.stopPropagation()}
                className="flex flex-wrap items-center justify-center gap-2"
              >
                {page > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setStartPage(2);
                      onPrevBatch();
                    }}
                    className="px-4 py-2 rounded-xl border border-accent/40 text-xs font-semibold"
                  >
                    ← Prev Set
                  </button>
                )}
                {page < totalPages && (
                  <button
                    type="button"
                    onClick={() => {
                      setStartPage(2);
                      onNextBatch();
                    }}
                    className="px-4 py-2 rounded-xl bg-primary-700 text-white text-xs font-semibold"
                  >
                    Next Set →
                  </button>
                )}
                {nextSecObj && (
                  <button
                    type="button"
                    onClick={() => {
                      setStartPage(2);
                      onSelectSection(nextSecId);
                    }}
                    className="px-4 py-2 rounded-xl bg-accent/25 border border-accent/40 text-xs font-semibold text-charcoal dark:text-[#F0F4F2]"
                  >
                    Next Chapter: {sectionLabel(nextSecObj)} →
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => flipRef.current?.pageFlip()?.flip(1)}
                  className="px-4 py-2 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-semibold"
                >
                  Back to Index
                </button>
              </div>
            </div>
          </PageShell>
        </HTMLFlipBook>
      </div>

      {/* Flip Controls Bar (Sticky bottom thumb-zone on mobile) */}
      <div className="sticky bottom-3 z-20 max-w-md mx-auto flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-white/95 dark:bg-[#141C19]/95 backdrop-blur-md border border-accent/30 dark:border-white/[0.08] shadow-lg sm:static sm:bg-transparent sm:dark:bg-transparent sm:border-0 sm:shadow-none sm:p-0 sm:px-2">
        <button
          type="button"
          onClick={goPrevPage}
          disabled={currentFlipPage <= 0}
          className="h-10 px-4 rounded-xl bg-white dark:bg-[#121816] border border-accent/30 dark:border-white/[0.08] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] disabled:opacity-40 hover:border-primary-400 transition-colors shadow-xs flex items-center gap-1.5"
        >
          <i className="fa-solid fa-chevron-left text-[10px]"></i>
          Prev Page
        </button>
        <span className="text-xs font-semibold text-softgray dark:text-[#9CAE9E] tabular-nums">
          Page {currentFlipPage + 1} of {totalBookPages}
        </span>
        <button
          type="button"
          onClick={goNextPage}
          disabled={currentFlipPage >= totalBookPages - 1}
          className="h-10 px-4 rounded-xl bg-primary-700 dark:bg-emerald-600 text-xs font-semibold text-white disabled:opacity-40 hover:bg-primary-600 transition-colors shadow-xs flex items-center gap-1.5"
        >
          Next Page
          <i className="fa-solid fa-chevron-right text-[10px]"></i>
        </button>
      </div>
    </div>
  );
}
