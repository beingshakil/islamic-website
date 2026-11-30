"use client";
import { type DisplayLang, type DuaItem, extractLangFields } from './types';

interface DuaCardProps {
  dua: DuaItem;
  displayLang: DisplayLang;
  isSaved: boolean;
  isCopied: boolean;
  onOpen: () => void;
  onCopy: () => void;
  onToggleSave: () => void;
}

export default function DuaCard({
  dua,
  displayLang,
  isSaved,
  isCopied,
  onOpen,
  onCopy,
  onToggleSave,
}: DuaCardProps) {
  const { enTitle, bnTitle, enText, bnText, enRef, bnRef } = extractLangFields(dua);
  const primaryTitle = displayLang === 'bn' ? bnTitle || enTitle : enTitle || bnTitle;
  const secondaryTitle = displayLang === 'both' && bnTitle && bnTitle !== primaryTitle ? bnTitle : '';
  const cardRef = (displayLang === 'bn' ? bnRef || enRef : enRef || bnRef) || 'Hisnul Muslim';
  const segCount = dua.segments?.length || 0;

  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className="relative overflow-hidden bg-white dark:bg-[#121816] border border-primary-100/90 dark:border-white/[0.08] rounded-3xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,61,46,0.03)] hover:border-primary-300 dark:hover:border-emerald-400/35 hover:shadow-[0_14px_34px_rgba(15,61,46,0.09)] dark:hover:shadow-none transition-all duration-300 flex flex-col justify-between cursor-pointer group active:scale-[0.99]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary-600/0 via-accent/60 to-primary-600/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
      />
      <div>
        {/* Card Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/60 border border-primary-100 dark:border-emerald-500/20 text-primary-700 dark:text-emerald-300 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-accent"></span>
              #{dua.id}
            </span>
            {segCount > 1 && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent/10 text-accent-dark dark:text-accent tabular-nums">
                {segCount} parts
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCopy();
              }}
              aria-label="Copy dua"
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs bg-primary-50/70 dark:bg-[#17201D] text-softgray dark:text-[#9CAE9E] hover:text-primary-700 dark:hover:text-emerald-300 transition-colors"
            >
              <i className={`fa-regular ${isCopied ? 'fa-circle-check text-emerald-500' : 'fa-copy'} text-xs`}></i>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave();
              }}
              aria-label={isSaved ? 'Remove bookmark' : 'Bookmark dua'}
              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs transition-colors ${
                isSaved
                  ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]'
                  : 'bg-primary-50/70 dark:bg-[#17201D] text-softgray dark:text-[#9CAE9E] hover:text-primary-700'
              }`}
            >
              <i className={`fa-${isSaved ? 'solid' : 'regular'} fa-bookmark text-xs`}></i>
            </button>
          </div>
        </div>

        {/* Title */}
        {primaryTitle && (
          <div className="mb-3">
            <h3 className="font-bold text-[15px] sm:text-base text-charcoal dark:text-[#F0F4F2] group-hover:text-primary-700 dark:group-hover:text-emerald-300 transition-colors leading-snug line-clamp-2">
              {primaryTitle}
            </h3>
            {secondaryTitle && (
              <p className="text-xs text-softgray dark:text-[#9CAE9E] mt-1 line-clamp-1">
                {secondaryTitle}
              </p>
            )}
          </div>
        )}

        {/* Arabic Sanctuary Box (pb-1 & generous max-height prevents diacritic slicing) */}
        {dua.arabic && (
          <div className="rounded-2xl bg-gradient-to-br from-[#FBF9F4] to-[#F5F0E5] dark:from-[#161F1C] dark:to-[#131B18] border border-accent/20 dark:border-white/[0.06] px-4 py-3.5 mb-3.5">
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic text-[22px] sm:text-2xl text-charcoal dark:text-[#F0F4F2] leading-[2.25] text-right max-h-[6.8rem] overflow-hidden pb-1"
            >
              {dua.arabic}
            </p>
          </div>
        )}

        {/* Editorial Translations */}
        <div className="space-y-2.5">
          {displayLang !== 'bn' && enText && (
            <div className="border-l-2 border-accent/70 pl-3 py-0.5">
              {displayLang === 'both' && (
                <span className="block text-[9px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent mb-0.5">
                  English
                </span>
              )}
              <p className="text-xs sm:text-[13px] text-charcoal/90 dark:text-[#E2EAE6] line-clamp-2 leading-relaxed">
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
              <p className="text-xs sm:text-[13px] text-softgray dark:text-[#9CAE9E] line-clamp-2 leading-relaxed">
                {bnText}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-primary-100/70 dark:border-white/[0.06] flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary-50/70 dark:bg-[#17201D] text-[11px] text-softgray dark:text-[#8DA197] truncate max-w-[68%]">
          <i className="fa-solid fa-book-open text-[10px] text-accent-dark/80 dark:text-accent/80 shrink-0"></i>
          <span className="truncate">{cardRef}</span>
        </span>
        <span className="shrink-0 px-2.5 py-1 rounded-lg font-semibold text-primary-700 dark:text-emerald-300 group-hover:bg-primary-50 dark:group-hover:bg-emerald-950/60 inline-flex items-center gap-1 transition-colors">
          Read <i className="fa-solid fa-arrow-right text-[9px] group-hover:translate-x-0.5 transition-transform"></i>
        </span>
      </div>
    </div>
  );
}
