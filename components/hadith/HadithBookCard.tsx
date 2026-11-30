"use client";
import { type BrowseMode, type DisplayLang, type HadithItem, extractHadithFields } from './types';

interface HadithBookCardProps {
  hadith: HadithItem;
  displayLang: DisplayLang;
  browseMode: BrowseMode;
  bookNameFallback?: string;
  isSaved: boolean;
  isCopied: boolean;
  onOpen: () => void;
  onCopy: () => void;
  onToggleSave: () => void;
}

export default function HadithBookCard({
  hadith,
  displayLang,
  browseMode,
  bookNameFallback,
  isSaved,
  isCopied,
  onOpen,
  onCopy,
  onToggleSave,
}: HadithBookCardProps) {
  const { num, enTitle, bnTitle, enText, bnText, refStr } = extractHadithFields(hadith);
  const badgeBook = hadith.bookName || bookNameFallback || (browseMode === 'topics' ? 'Topic' : 'Hadith');
  const primaryTitle = displayLang === 'bn' ? bnTitle || enTitle : enTitle || bnTitle;
  const secondaryTitle = displayLang === 'both' && bnTitle && bnTitle !== primaryTitle ? bnTitle : '';

  return (
    <article
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className="relative overflow-hidden bg-[#FCF9F2] dark:bg-[#131A17] border border-accent/30 dark:border-white/[0.08] rounded-3xl p-4 sm:p-5 shadow-[0_3px_14px_rgba(15,61,46,0.04)] hover:border-accent/65 dark:hover:border-emerald-400/35 hover:shadow-[0_14px_34px_rgba(15,61,46,0.09)] dark:hover:shadow-none transition-all duration-300 flex flex-col justify-between cursor-pointer group active:scale-[0.99]"
    >
      {/* Subtle Book Binding Accent on Left Edge */}
      <div
        aria-hidden="true"
        className="absolute inset-y-4 left-0 w-1 rounded-r-full bg-gradient-to-b from-accent/60 via-primary-600/50 to-accent/60 opacity-75 group-hover:opacity-100 transition-opacity"
      />

      {/* Inner Ornamental Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-[20px] border border-accent/10 dark:border-white/[0.03]"
      />

      <div className="relative pl-1.5">
        {/* Folio Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-primary-50/90 dark:bg-emerald-950/60 border border-primary-200/70 dark:border-emerald-500/20 text-primary-700 dark:text-emerald-300 tabular-nums">
            <i className="fa-solid fa-book-quran text-[10px] text-accent-dark dark:text-accent"></i>
            {badgeBook} #{num}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCopy();
              }}
              aria-label="Copy hadith"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs bg-white/80 dark:bg-[#19231F] border border-accent/15 dark:border-white/[0.06] text-softgray dark:text-[#9CAE9E] hover:text-primary-700 dark:hover:text-emerald-300 transition-colors"
            >
              <i className={`fa-regular ${isCopied ? 'fa-circle-check text-emerald-500' : 'fa-copy'} text-xs`}></i>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave();
              }}
              aria-label={isSaved ? 'Remove bookmark' : 'Bookmark hadith'}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs transition-colors border ${
                isSaved
                  ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E] border-primary-700 dark:border-emerald-500'
                  : 'bg-white/80 dark:bg-[#19231F] border-accent/15 dark:border-white/[0.06] text-softgray dark:text-[#9CAE9E] hover:text-primary-700'
              }`}
            >
              <i className={`fa-${isSaved ? 'solid' : 'regular'} fa-bookmark text-xs`}></i>
            </button>
          </div>
        </div>

        {/* Title (for Topic Hadiths) */}
        {primaryTitle && (
          <div className="mb-3">
            <h3 className="font-bold text-[15px] sm:text-base text-charcoal dark:text-[#F0F4F2] group-hover:text-primary-700 dark:group-hover:text-emerald-300 transition-colors leading-snug line-clamp-2">
              {primaryTitle}
            </h3>
            {secondaryTitle && (
              <p className="text-xs text-softgray dark:text-[#9CAE9E] mt-1 line-clamp-2">
                {secondaryTitle}
              </p>
            )}
          </div>
        )}

        {/* Arabic Manuscript Box */}
        {hadith.arabic && (
          <div className="rounded-2xl bg-white/85 dark:bg-[#17201C] border border-accent/20 dark:border-white/[0.06] px-4 py-3.5 mb-3.5">
            <p dir="rtl" lang="ar" className="font-arabic text-xl sm:text-2xl text-charcoal dark:text-[#F0F4F2] leading-[2.15] text-right line-clamp-2">
              {hadith.arabic}
            </p>
          </div>
        )}

        {/* Translations */}
        <div className="space-y-2.5">
          {displayLang !== 'bn' && enText && (
            <div className="border-l-2 border-accent/70 pl-3 py-0.5">
              {displayLang === 'both' && (
                <span className="block text-[9px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent mb-0.5">
                  English
                </span>
              )}
              <p className="text-xs sm:text-[13px] text-charcoal/90 dark:text-[#E2EAE6] line-clamp-3 leading-relaxed">
                {enText}
              </p>
            </div>
          )}
          {displayLang !== 'en' && bnText && (
            <div className="border-l-2 border-primary-500/60 dark:border-emerald-400/50 pl-3 py-0.5">
              {displayLang === 'both' && (
                <span className="block text-[9px] font-bold text-primary-700 dark:text-emerald-300 mb-0.5">
                  বাংলা
                </span>
              )}
              <p className="text-xs sm:text-[13px] text-softgray dark:text-[#9CAE9E] line-clamp-3 leading-relaxed">
                {bnText}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Folio Footer */}
      <div className="relative pl-1.5 mt-4 pt-3 border-t border-accent/20 dark:border-white/[0.06] flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-softgray dark:text-[#8DA197] truncate max-w-[65%]">
          <i className="fa-solid fa-scroll text-[10px] text-accent-dark/80 dark:text-accent/80 shrink-0"></i>
          <span className="truncate">
            {refStr || hadith.grades?.[0]?.grade || (browseMode === 'topics' ? 'With Explanation' : bookNameFallback || 'Hadith')}
          </span>
        </span>
        <span className="shrink-0 px-2.5 py-1 rounded-lg font-semibold text-primary-700 dark:text-emerald-300 group-hover:bg-primary-50 dark:group-hover:bg-emerald-950/60 inline-flex items-center gap-1 transition-colors">
          Open Page <i className="fa-solid fa-book-open text-[9px] group-hover:translate-x-0.5 transition-transform"></i>
        </span>
      </div>
    </article>
  );
}
