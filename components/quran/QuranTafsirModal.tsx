"use client";
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from '@/components/LocaleLink';
import {
  ARABIC_SIZES,
  type DisplayLang,
  type QuranAyah,
  type QuranTafsirEdition,
  type QuranTafsirResponse,
} from './types';

interface QuranTafsirModalProps {
  target: { surah: number; ayah: number; preview?: QuranAyah } | null;
  displayLang: DisplayLang;
  arabicSizeIdx: number;
  onClose: () => void;
}

export default function QuranTafsirModal({
  target,
  displayLang,
  arabicSizeIdx,
  onClose,
}: QuranTafsirModalProps) {
  const [data, setData] = useState<QuranTafsirResponse | null>(null);
  const [editions, setEditions] = useState<{
    bengali: QuranTafsirEdition[];
    english: QuranTafsirEdition[];
    arabic: QuranTafsirEdition[];
  }>({ bengali: [], english: [], arabic: [] });
  const [bnSlug, setBnSlug] = useState('');
  const [enSlug, setEnSlug] = useState('');
  const [arSlug, setArSlug] = useState('');
  const [tafsirTab, setTafsirTab] = useState<'bn' | 'en' | 'ar'>(displayLang === 'en' ? 'en' : 'bn');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTafsirTab(displayLang === 'en' ? 'en' : 'bn');
  }, [displayLang]);

  useEffect(() => {
    if (!target) return;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    if (editions.bengali.length === 0 && editions.english.length === 0) {
      fetch(`${apiUrl}/quran/tafsirs`)
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json) {
            setEditions({
              bengali: Array.isArray(json.bengali) ? json.bengali : [],
              english: Array.isArray(json.english) ? json.english : [],
              arabic: Array.isArray(json.arabic) ? json.arabic : [],
            });
          }
        })
        .catch(() => {});
    }
  }, [target, editions.bengali.length, editions.english.length]);

  const loadTafsir = async (surah: number, ayah: number, nextBn = bnSlug, nextEn = enSlug, nextAr = arSlug) => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    setLoading(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      if (nextBn) sp.set('bnSlug', nextBn);
      if (nextEn) sp.set('enSlug', nextEn);
      if (nextAr) sp.set('arSlug', nextAr);
      const qs = sp.toString();
      const res = await fetch(`${apiUrl}/quran/ayah/${surah}/${ayah}/tafsir${qs ? `?${qs}` : ''}`);
      if (!res.ok) throw new Error(`Could not load Tafsir (error ${res.status}).`);
      const json: QuranTafsirResponse = await res.json();
      setData(json);
      if (!nextBn && json?.tafsir?.bn?.slug) setBnSlug(json.tafsir.bn.slug);
      if (!nextEn && json?.tafsir?.en?.slug) setEnSlug(json.tafsir.en.slug);
      if (!nextAr && json?.tafsir?.ar?.slug) setArSlug(json.tafsir.ar.slug);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not load Tafsir.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!target) {
      setData(null);
      return;
    }
    loadTafsir(target.surah, target.ayah);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.surah, target?.ayah]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  const ayah = data?.ayah || target?.preview;
  const activeTafsir =
    tafsirTab === 'bn' ? data?.tafsir?.bn : tafsirTab === 'en' ? data?.tafsir?.en : data?.tafsir?.ar;

  const copyTafsir = async () => {
    if (!target || !ayah) return;
    const text = [
      `${ayah.surah?.englishName || `Surah ${target.surah}`} (${target.surah}:${target.ayah})`,
      ayah.arabic,
      ayah.en ? `English: ${ayah.en}` : '',
      ayah.bn ? `বাংলা: ${ayah.bn}` : '',
      activeTafsir?.text ? `Tafsir: ${activeTafsir.text}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[88dvh] flex flex-col bg-[#FDFBF7] dark:bg-[#101614] border-t sm:border border-black/[0.06] dark:border-white/[0.08] rounded-t-[28px] sm:rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1 rounded-full bg-gray-300 dark:bg-white/20" />
            </div>

            {/* Sticky Top Bar */}
            <div className="px-4 sm:px-7 py-3 border-b border-primary-100/70 dark:border-white/[0.07] flex items-center justify-between gap-2 shrink-0 bg-white/85 dark:bg-[#121816]/90 backdrop-blur-md">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2.5 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/70 border border-primary-100 dark:border-emerald-500/20 text-xs font-bold text-primary-700 dark:text-emerald-300 tabular-nums truncate">
                  {ayah?.surah?.englishName || `Surah ${target.surah}`} • {target.surah}:{target.ayah}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href={`/quran/ayah/${target.surah}/${target.ayah}`}
                  className="h-9 px-3 rounded-full bg-primary-50 dark:bg-[#17201D] text-xs font-semibold text-primary-700 dark:text-emerald-300 inline-flex items-center gap-1.5"
                >
                  <span className="hidden sm:inline">Full Page</span>
                  <i className="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
                </Link>
                <button
                  type="button"
                  onClick={copyTafsir}
                  className="h-9 px-3 rounded-full bg-gray-100 dark:bg-[#17201D] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] inline-flex items-center gap-1.5"
                >
                  <i className={`fa-regular ${copied ? 'fa-circle-check text-emerald-500' : 'fa-copy'}`}></i>
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#17201D] text-softgray dark:text-[#9CAE9E] hover:text-charcoal dark:hover:text-white flex items-center justify-center"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto sleek-scrollbar px-4 sm:px-7 py-5 space-y-5">
              {ayah?.arabic && (
                <div className="rounded-2xl bg-white dark:bg-[#161F1C] border border-accent/25 dark:border-white/[0.07] p-5">
                  <p dir="rtl" lang="ar" className={`font-arabic text-charcoal dark:text-[#F0F4F2] text-right ${ARABIC_SIZES[arabicSizeIdx]}`}>
                    {ayah.arabic}
                  </p>
                </div>
              )}

              {/* Ayah Translation Summary */}
              {(ayah?.en || ayah?.bn) && (
                <div className="space-y-2.5 border-l-2 border-accent/50 pl-3.5 text-sm text-charcoal/90 dark:text-[#DCE5E0]">
                  {ayah.bn && <p className="leading-relaxed">{ayah.bn}</p>}
                  {ayah.en && <p className="text-xs sm:text-sm text-softgray dark:text-[#9CAE9E] leading-relaxed">{ayah.en}</p>}
                </div>
              )}

              {/* Tafsir Header + Tabs */}
              <div className="pt-2 border-t border-primary-100/80 dark:border-white/[0.07] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-charcoal dark:text-[#F0F4F2]">
                    তাফসীর / Tafsir
                  </h3>
                  <div className="inline-grid grid-cols-3 gap-0.5 p-1 rounded-xl bg-gray-100 dark:bg-[#17201D]">
                    {(
                      [
                        { id: 'bn', label: 'বাংলা' },
                        { id: 'en', label: 'English' },
                        { id: 'ar', label: 'العربية' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setTafsirTab(tab.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                          tafsirTab === tab.id
                            ? 'bg-primary-700 text-white shadow-sm'
                            : 'text-softgray dark:text-[#9CAE9E]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Edition Selector */}
                {((tafsirTab === 'bn' && editions.bengali.length > 0) ||
                  (tafsirTab === 'en' && editions.english.length > 0) ||
                  (tafsirTab === 'ar' && editions.arabic.length > 0)) && (
                  <select
                    value={tafsirTab === 'bn' ? bnSlug : tafsirTab === 'en' ? enSlug : arSlug}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (tafsirTab === 'bn') {
                        setBnSlug(val);
                        loadTafsir(target.surah, target.ayah, val, enSlug, arSlug);
                      } else if (tafsirTab === 'en') {
                        setEnSlug(val);
                        loadTafsir(target.surah, target.ayah, bnSlug, val, arSlug);
                      } else {
                        setArSlug(val);
                        loadTafsir(target.surah, target.ayah, bnSlug, enSlug, val);
                      }
                    }}
                    className="w-full sm:w-auto h-9 px-3 rounded-xl bg-white dark:bg-[#17201D] border border-primary-200/70 dark:border-white/[0.08] text-xs font-medium text-charcoal dark:text-[#F0F4F2]"
                  >
                    {(tafsirTab === 'bn'
                      ? editions.bengali
                      : tafsirTab === 'en'
                        ? editions.english
                        : editions.arabic
                    ).map((ed) => (
                      <option key={ed.slug} value={ed.slug}>
                        {ed.name}{ed.author ? ` (${ed.author})` : ''}
                      </option>
                    ))}
                  </select>
                )}

                {loading ? (
                  <p className="text-sm text-softgray dark:text-[#9CAE9E] py-6 text-center">Loading Tafsir...</p>
                ) : error ? (
                  <p className="text-sm text-red-500 py-4">{error}</p>
                ) : activeTafsir?.text ? (
                  <div
                    dir={tafsirTab === 'ar' ? 'rtl' : 'ltr'}
                    className={`text-sm sm:text-base text-charcoal dark:text-[#E5ECE8] leading-[1.9] whitespace-pre-line ${
                      tafsirTab === 'ar' ? 'font-arabic text-xl sm:text-2xl text-right leading-[2.2]' : ''
                    }`}
                  >
                    {activeTafsir.text}
                  </div>
                ) : (
                  <p className="text-sm text-softgray dark:text-[#9CAE9E] py-4">
                    No Tafsir available for this edition. Try switching edition or language tab above.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
