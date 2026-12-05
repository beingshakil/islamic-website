"use client";
import { useEffect, useRef, useState } from 'react';
import Link from '@/components/LocaleLink';
import {
  type DisplayLang,
  type QuranAyah,
  type QuranTafsirEdition,
  type QuranTafsirResponse,
} from './types';

interface QuranAyahDetailClientProps {
  surahNum: number;
  ayahNum: number;
  initialData: QuranTafsirResponse | null;
  initialEditions: {
    bengali: QuranTafsirEdition[];
    english: QuranTafsirEdition[];
    arabic: QuranTafsirEdition[];
  };
}

export default function QuranAyahDetailClient({
  surahNum,
  ayahNum,
  initialData,
  initialEditions,
}: QuranAyahDetailClientProps) {
  const [data, setData] = useState<QuranTafsirResponse | null>(initialData);
  const [editions, setEditions] = useState(initialEditions);
  const [bnSlug, setBnSlug] = useState(initialData?.tafsir?.bn?.slug || '');
  const [enSlug, setEnSlug] = useState(initialData?.tafsir?.en?.slug || '');
  const [arSlug, setArSlug] = useState(initialData?.tafsir?.ar?.slug || '');
  const [displayLang, setDisplayLang] = useState<DisplayLang>('bn');
  const [tafsirTab, setTafsirTab] = useState<'bn' | 'en' | 'ar'>('bn');
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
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
  }, [editions.bengali.length, editions.english.length]);

  const fetchTafsir = async (nextBn = bnSlug, nextEn = enSlug, nextAr = arSlug) => {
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
      const res = await fetch(`${apiUrl}/quran/ayah/${surahNum}/${ayahNum}/tafsir${qs ? `?${qs}` : ''}`);
      if (!res.ok) throw new Error(`Could not load Tafsir (error ${res.status}).`);
      const json: QuranTafsirResponse = await res.json();
      setData(json);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not load Tafsir.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialData) {
      fetchTafsir();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahNum, ayahNum]);

  const ayah: QuranAyah | undefined = data?.ayah;
  const surahName = ayah?.surah?.englishName || `Surah ${surahNum}`;

  const toggleAudio = () => {
    if (!ayah?.audio || !audioRef.current) return;
    const audio = audioRef.current;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      if (audio.src !== ayah.audio) audio.src = ayah.audio;
      audio.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const copyFull = async () => {
    if (!ayah) return;
    const tafsirText =
      tafsirTab === 'bn'
        ? data?.tafsir?.bn?.text
        : tafsirTab === 'en'
          ? data?.tafsir?.en?.text
          : data?.tafsir?.ar?.text;
    const text = [
      `${surahName} (${surahNum}:${ayahNum})`,
      ayah.arabic,
      ayah.en ? `English: ${ayah.en}` : '',
      ayah.bn ? `বাংলা: ${ayah.bn}` : '',
      tafsirText ? `Tafsir: ${tafsirText}` : '',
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

  const activeTafsir =
    tafsirTab === 'bn' ? data?.tafsir?.bn : tafsirTab === 'en' ? data?.tafsir?.en : data?.tafsir?.ar;

  return (
    <div className="bg-background dark:bg-[#0B0F0E] min-h-screen pb-20 transition-colors duration-300">
      <audio ref={audioRef} onEnded={() => setIsPlaying(false)} className="hidden" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-6">
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/quran?surah=${surahNum}`}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#121816] border border-primary-200/70 dark:border-white/[0.08] text-xs sm:text-sm font-semibold text-charcoal dark:text-[#F0F4F2] hover:border-primary-400 transition-colors"
          >
            <i className="fa-solid fa-arrow-left text-xs"></i>
            Back to {surahName}
          </Link>

          <div className="flex items-center gap-2">
            {ayahNum > 1 && (
              <Link
                href={`/quran/ayah/${surahNum}/${ayahNum - 1}`}
                className="h-9 px-3 rounded-xl bg-white dark:bg-[#121816] border border-primary-200/70 dark:border-white/[0.08] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] inline-flex items-center gap-1"
              >
                <i className="fa-solid fa-chevron-left text-[10px]"></i>
                Prev Ayah
              </Link>
            )}
            <Link
              href={`/quran/ayah/${surahNum}/${ayahNum + 1}`}
              className="h-9 px-3 rounded-xl bg-primary-700 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              Next Ayah
              <i className="fa-solid fa-chevron-right text-[10px]"></i>
            </Link>
          </div>
        </div>

        {loading && !ayah ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl p-12 text-center text-sm text-softgray dark:text-[#9CAE9E]">
            Loading Ayah &amp; Tafsir...
          </div>
        ) : error && !ayah ? (
          <div className="bg-white dark:bg-[#121816] rounded-3xl p-12 text-center text-sm text-red-500">
            {error}
          </div>
        ) : (
          <>
            {/* Ayah Sanctuary Card */}
            <div className="bg-white dark:bg-[#121816] border border-primary-100/90 dark:border-white/[0.08] rounded-3xl p-5 sm:p-7 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-primary-50 dark:bg-emerald-950/60 border border-primary-100 dark:border-emerald-500/20 text-xs font-bold text-primary-700 dark:text-emerald-300 tabular-nums">
                    {surahName} • {surahNum}:{ayahNum}
                  </span>
                  {ayah?.juz != null && (
                    <span className="text-xs text-softgray dark:text-[#9CAE9E]">Juz {ayah.juz}</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {ayah?.audio && (
                    <button
                      type="button"
                      onClick={toggleAudio}
                      className={`h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isPlaying
                          ? 'bg-primary-700 text-white'
                          : 'bg-primary-50 dark:bg-[#17201D] text-primary-700 dark:text-emerald-300'
                      }`}
                    >
                      <i className={`fa-solid ${isPlaying ? 'fa-pause' : 'fa-play'} text-[10px]`}></i>
                      {isPlaying ? 'Pause' : 'Listen'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={copyFull}
                    className="h-9 px-3.5 rounded-full bg-gray-100 dark:bg-[#17201D] text-xs font-semibold text-charcoal dark:text-[#F0F4F2] inline-flex items-center gap-1.5"
                  >
                    <i className={`fa-regular ${copied ? 'fa-circle-check text-emerald-500' : 'fa-copy'}`}></i>
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              {ayah?.arabic && (
                <div className="rounded-2xl bg-gradient-to-br from-[#FBF9F4] to-[#F5F0E5] dark:from-[#161F1C] dark:to-[#131B18] border border-accent/25 dark:border-white/[0.06] p-5 sm:p-7">
                  <p dir="rtl" lang="ar" className="font-arabic text-3xl sm:text-4xl text-charcoal dark:text-[#F0F4F2] leading-[2.3] text-right">
                    {ayah.arabic}
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <div className="inline-grid grid-cols-3 gap-0.5 p-1 rounded-xl bg-gray-100 dark:bg-[#17201D]">
                  {(
                    [
                      { id: 'en', label: 'EN' },
                      { id: 'bn', label: 'বাংলা' },
                      { id: 'both', label: 'Both' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDisplayLang(tab.id)}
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

              <div className="space-y-4">
                {displayLang !== 'bn' && (ayah?.pronunciation?.en || ayah?.en) && (
                  <div className="border-l-2 border-accent/70 pl-4 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
                      English
                    </p>
                    {ayah.pronunciation?.en && (
                      <p className="text-xs sm:text-sm italic text-primary-700 dark:text-emerald-300 leading-relaxed">
                        {ayah.pronunciation.en}
                      </p>
                    )}
                    {ayah.en && (
                      <p className="text-sm sm:text-base text-charcoal dark:text-[#EEF3F0] leading-[1.75]">
                        {ayah.en}
                      </p>
                    )}
                  </div>
                )}

                {displayLang !== 'en' && (ayah?.pronunciation?.bn || ayah?.bn) && (
                  <div className="border-l-2 border-primary-500/60 dark:border-emerald-400/50 pl-4 space-y-1.5">
                    <p className="text-[10px] font-bold text-primary-700 dark:text-emerald-300">
                      বাংলা
                    </p>
                    {ayah.pronunciation?.bn && ayah.pronunciation.bn !== ayah.bn && (
                      <p className="text-xs sm:text-sm text-primary-700 dark:text-emerald-300 leading-relaxed">
                        {ayah.pronunciation.bn}
                      </p>
                    )}
                    {ayah.bn && (
                      <p className="text-sm sm:text-base text-charcoal/90 dark:text-[#D5DFDA] leading-[1.8]">
                        {ayah.bn}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Tafsir / ব্যাখ্যা Section */}
            <div className="bg-white dark:bg-[#121816] border border-primary-100/90 dark:border-white/[0.08] rounded-3xl p-5 sm:p-7 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-primary-100/70 dark:border-white/[0.06]">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-accent-dark dark:text-accent">
                    Tafsir &amp; Explanation
                  </p>
                  <h2 className="text-lg sm:text-xl font-bold text-charcoal dark:text-[#F0F4F2]">
                    তাফসীর / ব্যাখ্যা
                  </h2>
                </div>

                <div className="inline-grid grid-cols-3 gap-0.5 p-1 rounded-xl bg-primary-50 dark:bg-[#17201D]">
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
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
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

              {/* Tafsir Edition Selector */}
              {((tafsirTab === 'bn' && editions.bengali.length > 0) ||
                (tafsirTab === 'en' && editions.english.length > 0) ||
                (tafsirTab === 'ar' && editions.arabic.length > 0)) && (
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="tafsir-edition" className="text-xs font-semibold text-softgray dark:text-[#9CAE9E]">
                    Edition:
                  </label>
                  <select
                    id="tafsir-edition"
                    value={tafsirTab === 'bn' ? bnSlug : tafsirTab === 'en' ? enSlug : arSlug}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (tafsirTab === 'bn') {
                        setBnSlug(val);
                        fetchTafsir(val, enSlug, arSlug);
                      } else if (tafsirTab === 'en') {
                        setEnSlug(val);
                        fetchTafsir(bnSlug, val, arSlug);
                      } else {
                        setArSlug(val);
                        fetchTafsir(bnSlug, enSlug, val);
                      }
                    }}
                    className="h-9 px-3 rounded-xl bg-gray-50 dark:bg-[#17201D] border border-primary-200/70 dark:border-white/[0.08] text-xs font-medium text-charcoal dark:text-[#F0F4F2] focus:outline-none focus:border-primary-500"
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
                </div>
              )}

              {loading ? (
                <p className="text-sm text-softgray dark:text-[#9CAE9E] py-6">Loading Tafsir...</p>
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
                  No Tafsir text available for this edition. Try switching edition or language tab above.
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
