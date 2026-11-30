"use client";
import { AnimatePresence, motion } from 'framer-motion';
import { type BrowseMode, type HadithSection, type HadithTopicCategory } from './types';

interface HadithPickerSheetProps {
  isOpen: boolean;
  browseMode: BrowseMode;
  locale: string;
  pickerSearch: string;
  onPickerSearchChange: (val: string) => void;
  onClose: () => void;
  filteredTopics: HadithTopicCategory[];
  activeTopic: string;
  onSelectTopic: (id: string) => void;
  topicLabel: (t: HadithTopicCategory) => string;
  filteredSections: HadithSection[];
  activeSection: string;
  onSelectSection: (id: string) => void;
  sectionLabel: (s: HadithSection) => string;
}

export default function HadithPickerSheet({
  isOpen,
  browseMode,
  locale,
  pickerSearch,
  onPickerSearchChange,
  onClose,
  filteredTopics,
  activeTopic,
  onSelectTopic,
  topicLabel,
  filteredSections,
  activeSection,
  onSelectSection,
  sectionLabel,
}: HadithPickerSheetProps) {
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
            className="w-full max-h-[82dvh] bg-[#FCF9F2] dark:bg-[#121816] rounded-t-[28px] border-t border-accent/30 dark:border-white/10 shadow-2xl flex flex-col"
          >
            <div className="pt-3 pb-2 flex justify-center">
              <span className="w-10 h-1 rounded-full bg-gray-300 dark:bg-white/20" />
            </div>
            <div className="px-5 pb-3 border-b border-accent/20 dark:border-white/[0.06] flex items-center justify-between">
              <h3 className="text-base font-bold text-charcoal dark:text-[#F0F4F2]">
                {browseMode === 'topics' ? 'Hadith Topics (452)' : 'Book Chapters'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-white dark:bg-[#17201D] border border-accent/20 dark:border-white/10 text-softgray flex items-center justify-center"
              >
                <i className="fa-solid fa-xmark text-sm"></i>
              </button>
            </div>
            <div className="p-3 border-b border-accent/15 dark:border-white/[0.06]">
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => onPickerSearchChange(e.target.value)}
                placeholder={browseMode === 'topics' ? 'Filter topics...' : 'Filter chapters...'}
                className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#17201D] border border-accent/25 dark:border-white/[0.08] text-sm text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-500"
              />
            </div>
            <ul className="overflow-y-auto sleek-scrollbar px-3 py-2 space-y-1">
              {browseMode === 'topics'
                ? filteredTopics.map((t, idx) => {
                    const isAct = String(t.id) === activeTopic;
                    return (
                      <li key={`sheet-topic-${t.id}-${idx}`}>
                        <button
                          type="button"
                          onClick={() => onSelectTopic(String(t.id))}
                          className={`w-full px-3.5 py-3 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors ${
                            isAct
                              ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                              : 'text-charcoal dark:text-[#F0F4F2] active:bg-black/5 dark:active:bg-[#17201D]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm truncate">{topicLabel(t)}</p>
                            {t.bn && t.en && t.bn !== t.en && (
                              <p className="text-xs text-softgray dark:text-[#9CAE9E] truncate mt-0.5">
                                {locale === 'bn' ? t.en : t.bn}
                              </p>
                            )}
                          </div>
                          {t.count != null && (
                            <span className="px-2 py-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-[11px] text-softgray dark:text-[#9CAE9E] tabular-nums shrink-0">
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
                      <li key={`sheet-sec-${secId}-${idx}`}>
                        <button
                          type="button"
                          onClick={() => onSelectSection(secId)}
                          className={`w-full px-3.5 py-3 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors ${
                            isAct
                              ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                              : 'text-charcoal dark:text-[#F0F4F2] active:bg-black/5 dark:active:bg-[#17201D]'
                          }`}
                        >
                          <span className="text-sm truncate">
                            <span className="text-xs text-softgray mr-1.5 tabular-nums">{secId}.</span>
                            {sectionLabel(sec)}
                          </span>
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
