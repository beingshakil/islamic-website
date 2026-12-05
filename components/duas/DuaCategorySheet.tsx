"use client";
import { AnimatePresence, motion } from 'framer-motion';
import { type DuaCategory } from './types';

interface DuaCategorySheetProps {
  isOpen: boolean;
  onClose: () => void;
  catSearch: string;
  onCatSearchChange: (val: string) => void;
  filteredCats: DuaCategory[];
  activeCategory: string;
  onSelectCategory: (id: string) => void;
  catLabel: (c: DuaCategory) => string;
  locale: string;
}

export default function DuaCategorySheet({
  isOpen,
  onClose,
  catSearch,
  onCatSearchChange,
  filteredCats,
  activeCategory,
  onSelectCategory,
  catLabel,
  locale,
}: DuaCategorySheetProps) {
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
                Dua Categories
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close categories"
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#17201D] text-softgray flex items-center justify-center"
              >
                <i className="fa-solid fa-xmark text-sm"></i>
              </button>
            </div>
            <div className="p-3 border-b border-black/[0.05] dark:border-white/[0.06]">
              <input
                type="text"
                value={catSearch}
                onChange={(e) => onCatSearchChange(e.target.value)}
                placeholder="Filter categories..."
                className="w-full h-10 px-3.5 rounded-xl bg-gray-50 dark:bg-[#17201D] border border-gray-200 dark:border-white/[0.08] text-sm text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-500"
              />
            </div>
            <ul className="overflow-y-auto sleek-scrollbar px-3 py-2 space-y-1">
              {filteredCats.map((cat, idx) => {
                const isAct = String(cat.id) === activeCategory;
                return (
                  <li key={`sheet-${cat.id}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(String(cat.id))}
                      className={`w-full px-3.5 py-3 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors ${
                        isAct
                          ? 'bg-primary-50 dark:bg-emerald-950/60 text-primary-700 dark:text-emerald-300 font-semibold'
                          : 'text-charcoal dark:text-[#F0F4F2] active:bg-gray-100 dark:active:bg-[#17201D]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm truncate">{catLabel(cat)}</p>
                        {cat.bn && cat.en && cat.bn !== cat.en && (
                          <p className="text-xs text-softgray dark:text-[#9CAE9E] truncate mt-0.5">
                            {locale === 'bn' ? cat.en : cat.bn}
                          </p>
                        )}
                      </div>
                      {cat.duaCount != null && (
                        <span className="px-2 py-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-[11px] text-softgray dark:text-[#9CAE9E] tabular-nums shrink-0">
                          {cat.duaCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
              {filteredCats.length === 0 && (
                <li className="px-4 py-6 text-xs text-softgray text-center">No categories found</li>
              )}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
