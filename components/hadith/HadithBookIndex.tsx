"use client";
import { useState } from 'react';
import { type BrowseMode, type HadithCollection, type HadithSection, type HadithTopicCategory } from './types';

interface HadithBookIndexProps {
  browseMode: BrowseMode;
  bookObj?: HadithCollection;
  bookLabel: (c: HadithCollection) => string;
  sections: HadithSection[];
  activeSection: string;
  sectionLabel: (s: HadithSection) => string;
  onSelectSection: (id: string) => void;
  topics: HadithTopicCategory[];
  activeTopic: string;
  topicLabel: (t: HadithTopicCategory) => string;
  onSelectTopic: (id: string) => void;
  locale: string;
}

export default function HadithBookIndex({
  browseMode,
  bookObj,
  bookLabel,
  sections,
  activeSection,
  sectionLabel,
  onSelectSection,
  topics,
  activeTopic,
  topicLabel,
  onSelectTopic,
  locale,
}: HadithBookIndexProps) {
  const [filter, setFilter] = useState('');
  const q = filter.trim().toLowerCase();

  const filteredSections = sections.filter((s) => {
    if (!q) return true;
    return (
      (s.title || '').toLowerCase().includes(q) ||
      (s.bnTitle || '').toLowerCase().includes(q) ||
      (s.en || '').toLowerCase().includes(q) ||
      (s.bn || '').toLowerCase().includes(q) ||
      String(s.section ?? s.id ?? s.number ?? '').includes(q)
    );
  });

  const filteredTopics = topics.filter((t) => {
    if (!q) return true;
    return (t.en || '').toLowerCase().includes(q) || (t.bn || '').toLowerCase().includes(q) || String(t.id).includes(q);
  });

  return (
    <div className="max-w-4xl mx-auto">
      {/* Book Cover + Stacked Paper Edges */}
      <div className="relative rounded-3xl bg-[#FCF8EE] dark:bg-[#131A17] border border-accent/35 dark:border-white/[0.08] border-l-[6px] sm:border-l-[10px] border-l-primary-800 dark:border-l-emerald-600/50 shadow-[6px_8px_0_rgba(200,169,106,0.18),12px_14px_0_rgba(15,61,46,0.06)] dark:shadow-[6px_8px_0_rgba(0,0,0,0.45)] overflow-hidden">
        {/* Embossed Book Cover Header */}
        <div className="relative bg-gradient-to-br from-primary-800 via-primary-700 to-primary-900 dark:from-[#0E241C] dark:via-[#122D23] dark:to-[#0A1913] px-5 sm:px-8 py-6 sm:py-8 text-center border-b-2 border-accent/50">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-islamic-pattern opacity-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-2xl border border-accent/35"
          />
          <div className="relative z-10 space-y-1.5">
            <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.25em] text-accent-light">
              {browseMode === 'topics' ? 'HadeethEnc Encyclopedia' : 'Table of Contents • সূচীপত্র'}
            </p>
            <h2 className="text-xl sm:text-3xl font-bold text-white tracking-tight">
              {browseMode === 'topics'
                ? '452 Islamic Topics'
                : bookObj
                  ? bookLabel(bookObj)
                  : 'Hadith Volume'}
            </h2>
            {browseMode === 'books' && bookObj && (
              <p className="text-xs sm:text-sm text-primary-100/85">
                {sections.length} Chapters {bookObj.totalHadiths ? `• ${bookObj.totalHadiths.toLocaleString()} Hadiths` : ''}
              </p>
            )}
          </div>
        </div>

        {/* Index Filter Bar */}
        <div className="px-4 sm:px-8 py-3.5 bg-[#F6EFE0]/70 dark:bg-[#17201C] border-b border-accent/20 dark:border-white/[0.06]">
          <label className="relative block">
            <span className="sr-only">Filter index</span>
            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-softgray dark:text-[#6E8278]"></i>
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={browseMode === 'topics' ? 'Find a topic in the index...' : 'Find a chapter in the index...'}
              className="w-full h-10 pl-9 pr-4 rounded-xl bg-white dark:bg-[#111715] border border-accent/25 dark:border-white/[0.08] text-xs sm:text-sm text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-500"
            />
          </label>
        </div>

        {/* Printed Index Lines with Dotted Leaders */}
        <div className="p-4 sm:p-8 max-h-[62dvh] overflow-y-auto sleek-scrollbar">
          <div className="space-y-1">
            {browseMode === 'topics'
              ? filteredTopics.map((t, idx) => {
                  const isAct = String(t.id) === activeTopic;
                  return (
                    <button
                      key={`idx-topic-${t.id}-${idx}`}
                      type="button"
                      onClick={() => onSelectTopic(String(t.id))}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-baseline gap-2 text-left transition-colors group ${
                        isAct
                          ? 'bg-primary-700/10 dark:bg-emerald-950/60 text-primary-800 dark:text-emerald-300 font-semibold'
                          : 'hover:bg-accent/10 dark:hover:bg-white/[0.04] text-charcoal dark:text-[#E7EEEA]'
                      }`}
                    >
                      <span className="text-xs font-bold text-accent-dark dark:text-accent tabular-nums shrink-0 w-8">
                        {idx + 1}.
                      </span>
                      <span className="text-xs sm:text-sm truncate">
                        {topicLabel(t)}
                        {t.bn && t.en && t.bn !== t.en && (
                          <span className="text-[11px] text-softgray dark:text-[#8DA197] ml-2">
                            ({locale === 'bn' ? t.en : t.bn})
                          </span>
                        )}
                      </span>
                      <span className="flex-1 border-b border-dotted border-accent/40 dark:border-white/15 mx-1 translate-y-[-3px]" />
                      {t.count != null && (
                        <span className="text-[11px] font-semibold text-softgray dark:text-[#9CAE9E] tabular-nums shrink-0">
                          {t.count} hadiths
                        </span>
                      )}
                    </button>
                  );
                })
              : filteredSections.map((sec, idx) => {
                  const secId = String(sec.section ?? sec.id ?? sec.number ?? idx + 1);
                  const isAct = secId === activeSection;
                  return (
                    <button
                      key={`idx-sec-${secId}-${idx}`}
                      type="button"
                      onClick={() => onSelectSection(secId)}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-baseline gap-2 text-left transition-colors group ${
                        isAct
                          ? 'bg-primary-700/10 dark:bg-emerald-950/60 text-primary-800 dark:text-emerald-300 font-semibold'
                          : 'hover:bg-accent/10 dark:hover:bg-white/[0.04] text-charcoal dark:text-[#E7EEEA]'
                      }`}
                    >
                      <span className="text-xs font-bold text-accent-dark dark:text-accent tabular-nums shrink-0 w-8">
                        {secId}.
                      </span>
                      <span className="text-xs sm:text-sm truncate">
                        {sectionLabel(sec)}
                      </span>
                      <span className="flex-1 border-b border-dotted border-accent/40 dark:border-white/15 mx-1 translate-y-[-3px]" />
                      <span className="text-[11px] font-semibold text-primary-700 dark:text-emerald-400 shrink-0 opacity-75 group-hover:opacity-100">
                        Open →
                      </span>
                    </button>
                  );
                })}
          </div>
        </div>
      </div>
    </div>
  );
}
