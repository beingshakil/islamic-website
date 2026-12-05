"use client";
import { useEffect, useRef, useState } from 'react';
import { ARABIC_SIZES, type DisplayLang, type QuranAyah } from './types';

interface QuranAyahCardProps {
  ayah: QuranAyah;
  fallbackSurahNumber?: number;
  fallbackSurahName?: string;
  displayLang: DisplayLang;
  arabicSizeIdx: number;
  isPlaying: boolean;
  isAudioActive: boolean;
  audioProgress: number;
  isSaved: boolean;
  isLastRead: boolean;
  isJustResumed?: boolean;
  isCopied: boolean;
  onToggleAudio: () => void;
  onToggleSave: () => void;
  onMarkLastRead: () => void;
  onCopy: () => void;
  onOpenTafsir: () => void;
}

export default function QuranAyahCard({
  ayah,
  fallbackSurahNumber,
  fallbackSurahName,
  displayLang,
  arabicSizeIdx,
  isPlaying,
  isAudioActive,
  audioProgress,
  isSaved,
  isLastRead,
  isJustResumed = false,
  isCopied,
  onToggleAudio,
  onToggleSave,
  onMarkLastRead,
  onCopy,
  onOpenTafsir,
}: QuranAyahCardProps) {
  const isBn = displayLang === 'bn';
  const surahNum = ayah.surah?.number ?? fallbackSurahNumber ?? 1;
  const surahLabel = ayah.surah?.englishName || fallbackSurahName || `Surah ${surahNum}`;
  const [bnPlaying, setBnPlaying] = useState(false);
  const bnAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (bnAudioRef.current) {
        bnAudioRef.current.pause();
        bnAudioRef.current = null;
      }
    };
  }, [ayah.audioBn]);

  const toggleBnAudio = () => {
    if (!ayah.audioBn) return;
    if (!bnAudioRef.current) {
      const audio = new Audio(ayah.audioBn);
      audio.onended = () => setBnPlaying(false);
      audio.onerror = () => setBnPlaying(false);
      bnAudioRef.current = audio;
    }
    if (bnPlaying) {
      bnAudioRef.current.pause();
      setBnPlaying(false);
    } else {
      bnAudioRef.current.play().then(() => setBnPlaying(true)).catch(() => setBnPlaying(false));
    }
  };

  return (
    <article
      id={`ayah-${surahNum}-${ayah.number}`}
      data-ayah-surah={surahNum}
      data-ayah-num={ayah.number}
      className={`relative overflow-hidden bg-white dark:bg-[#121816] border rounded-3xl p-4 sm:p-6 transition-all duration-300 ${
        isAudioActive
          ? 'border-primary-500 dark:border-emerald-400/70 shadow-[0_10px_34px_rgba(15,61,46,0.14)] ring-1 ring-primary-400/30'
          : isJustResumed
            ? 'border-accent dark:border-accent shadow-[0_0_0_3px_rgba(200,169,106,0.28)]'
            : isLastRead
              ? 'border-accent/60 dark:border-accent/50 shadow-[0_4px_18px_rgba(200,169,106,0.1)]'
              : 'border-primary-100/90 dark:border-white/[0.08] shadow-[0_2px_12px_rgba(15,61,46,0.03)] hover:border-primary-300 dark:hover:border-emerald-400/30'
      }`}
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/60 border border-primary-100 dark:border-emerald-500/20 text-primary-700 dark:text-emerald-300 tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-accent"></span>
            {surahNum}:{ayah.number}
          </span>

          {isPlaying && (
            <span className="inline-flex items-end gap-[2px] h-3.5 px-2 py-0.5 rounded-full bg-primary-700/10 dark:bg-emerald-500/15" aria-label="Reciting">
              <span className="w-[2.5px] h-full bg-primary-700 dark:bg-emerald-400 rounded-full animate-pulse" />
              <span className="w-[2.5px] h-2/3 bg-accent rounded-full animate-pulse [animation-delay:150ms]" />
              <span className="w-[2.5px] h-full bg-primary-700 dark:bg-emerald-400 rounded-full animate-pulse [animation-delay:300ms]" />
            </span>
          )}

          {isLastRead && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/20 text-accent-dark dark:text-accent">
              <i className="fa-solid fa-thumbtack text-[9px]"></i>
              {isBn ? 'শেষ পঠিত' : 'Last Read'}
            </span>
          )}

          <span className="text-[11px] font-medium text-softgray dark:text-[#9CAE9E] truncate hidden sm:inline">
            {surahLabel}
            {ayah.juz != null ? ` • Juz ${ayah.juz}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {ayah.audio && (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={isPlaying ? 'Pause recitation' : 'Play recitation'}
              className={`h-9 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                isAudioActive
                  ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]'
                  : 'bg-primary-50/80 dark:bg-[#17201D] text-primary-700 dark:text-emerald-300 hover:bg-primary-100 dark:hover:bg-[#1E2A25]'
              }`}
            >
              <i className={`fa-solid ${isPlaying ? 'fa-pause' : 'fa-play'} text-[10px]`}></i>
              <span className="hidden sm:inline">
                {isPlaying ? (isBn ? 'চলছে' : 'Playing') : (isBn ? 'শুনুন' : 'Listen')}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onMarkLastRead}
            title="Mark as Last Read"
            aria-label="Mark as Last Read"
            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs transition-colors ${
              isLastRead
                ? 'bg-accent text-white'
                : 'bg-primary-50/70 dark:bg-[#17201D] text-softgray dark:text-[#9CAE9E] hover:text-accent-dark'
            }`}
          >
            <i className="fa-solid fa-thumbtack text-xs"></i>
          </button>
          <button
            type="button"
            onClick={onCopy}
            aria-label="Copy ayah"
            className="w-9 h-9 rounded-full flex items-center justify-center text-xs bg-primary-50/70 dark:bg-[#17201D] text-softgray dark:text-[#9CAE9E] hover:text-primary-700 dark:hover:text-emerald-300 transition-colors"
          >
            <i className={`fa-regular ${isCopied ? 'fa-circle-check text-emerald-500' : 'fa-copy'} text-xs`}></i>
          </button>
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? 'Remove bookmark' : 'Bookmark ayah'}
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

      {/* Arabic Verse Box with RTL Proportional Sweep when Audio is Playing */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#FBF9F4] to-[#F5F0E5] dark:from-[#161F1C] dark:to-[#131B18] border border-accent/20 dark:border-white/[0.06] px-4 sm:px-6 py-4 sm:py-5 mb-4">
        {isAudioActive && (
          <div
            aria-hidden="true"
            style={{ width: `${Math.min(100, Math.max(0, audioProgress))}%` }}
            className="pointer-events-none absolute inset-y-0 right-0 bg-gradient-to-l from-accent/20 via-primary-500/10 to-transparent transition-[width] duration-150 ease-linear"
          />
        )}

        <p dir="rtl" lang="ar" className={`relative z-10 font-arabic text-charcoal dark:text-[#F0F4F2] text-right ${ARABIC_SIZES[arabicSizeIdx]}`}>
          {ayah.arabic}
        </p>

        {isAudioActive && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-primary-100/70 dark:bg-white/[0.06]" dir="rtl">
            <div
              style={{ width: `${Math.min(100, Math.max(0, audioProgress))}%` }}
              className="h-full bg-gradient-to-l from-primary-600 via-accent to-accent-dark transition-[width] duration-150 ease-linear"
            />
          </div>
        )}
      </div>

      {/* Translations & Pronunciation */}
      <div className="space-y-3.5">
        {displayLang !== 'bn' && (ayah.pronunciation?.en || ayah.en) && (
          <div className="border-l-2 border-accent/70 pl-3.5 space-y-1">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
              English
            </span>
            {ayah.pronunciation?.en && (
              <p className="text-xs sm:text-[13px] italic text-primary-700/90 dark:text-emerald-300/90 leading-relaxed">
                {ayah.pronunciation.en}
              </p>
            )}
            {ayah.en && (
              <p className="text-sm sm:text-[15px] text-charcoal dark:text-[#EEF3F0] leading-[1.75]">
                {ayah.en}
              </p>
            )}
          </div>
        )}

        {displayLang !== 'en' && (ayah.pronunciation?.bn || ayah.bn || ayah.audioBn) && (
          <div className="border-l-2 border-primary-500/60 dark:border-emerald-400/50 pl-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="block text-[10px] font-bold text-primary-700 dark:text-emerald-300">
                বাংলা
              </span>
              {ayah.audioBn && (
                <button
                  type="button"
                  onClick={toggleBnAudio}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 transition-colors ${
                    bnPlaying
                      ? 'bg-primary-700 dark:bg-emerald-500 text-white dark:text-[#0B0F0E]'
                      : 'bg-primary-50 dark:bg-[#17201D] text-primary-700 dark:text-emerald-300 hover:bg-primary-100'
                  }`}
                >
                  <i className={`fa-solid ${bnPlaying ? 'fa-pause' : 'fa-volume-high'} text-[9px]`}></i>
                  <span>{bnPlaying ? 'থামুন' : 'বাংলা অডিও'}</span>
                </button>
              )}
            </div>
            {ayah.pronunciation?.bn && ayah.pronunciation.bn !== ayah.bn && (
              <p className="text-xs sm:text-[13px] text-primary-700/90 dark:text-emerald-300/90 leading-relaxed">
                {ayah.pronunciation.bn}
              </p>
            )}
            {ayah.bn && (
              <p className="text-[15px] sm:text-base text-charcoal/95 dark:text-[#DFE8E3] leading-[1.9]">
                {ayah.bn}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer: Tafsir / ব্যাখ্যা Modal Trigger */}
      <div className="mt-4 pt-3 border-t border-primary-100/70 dark:border-white/[0.06] flex items-center justify-between gap-2 text-xs">
        <span className="text-[11px] text-softgray dark:text-[#8DA197]">
          {ayah.page != null
            ? isBn
              ? `মুসহাফ পৃষ্ঠা ${ayah.page}`
              : `Mushaf Page ${ayah.page}`
            : `${surahLabel} • ${isBn ? 'আয়াত' : 'Ayah'} ${ayah.number}`}
        </span>
        <button
          type="button"
          onClick={onOpenTafsir}
          className="px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-emerald-950/60 hover:bg-primary-100 dark:hover:bg-emerald-900/60 font-semibold text-primary-700 dark:text-emerald-300 inline-flex items-center gap-1.5 transition-colors"
        >
          <span>{isBn ? 'তাফসীর / ব্যাখ্যা' : 'Tafsir / ব্যাখ্যা'}</span>
          <i className="fa-solid fa-book-open text-[10px]"></i>
        </button>
      </div>
    </article>
  );
}
