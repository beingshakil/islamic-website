"use client";
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import Link, { useLocale } from '@/components/LocaleLink';
import { LOCALES, LOCALE_LIST, localizePath } from '@/utils/i18n';

const MENU_GROUPS = [
  {
    title: 'Prayer Times',
    items: [
      { href: '/prayer-times', label: 'Prayer Times', icon: 'fa-regular fa-clock' },
      { href: '/countries', label: 'Prayer Times by Country', icon: 'fa-solid fa-earth-asia' },
      { href: '/ramadan', label: 'Ramadan & Sehri/Iftar', icon: 'fa-solid fa-moon' },
      { href: '/prayer-times/monthly', label: 'Monthly Calendar', icon: 'fa-regular fa-calendar' },
      { href: '/prayer-times/yearly', label: 'Yearly Schedule', icon: 'fa-regular fa-calendar-days' },
    ],
  },
  {
    title: 'Tools',
    items: [
      { href: '/tools/qibla', label: 'Qibla Direction', icon: 'fa-solid fa-compass' },
      { href: '/tools/zakat-calculator', label: 'Zakat Calculator', icon: 'fa-solid fa-calculator' },
      { href: '/tools/99-names', label: '99 Names of Allah', icon: 'fa-regular fa-gem' },
      { href: '/calendar', label: 'Islamic Calendar', icon: 'fa-regular fa-calendar-check' },
    ],
  },
  {
    title: 'Resources',
    items: [
      { href: '/quran', label: 'Al-Quran', icon: 'fa-solid fa-book-quran' },
      { href: '/hadith', label: 'Hadith', icon: 'fa-solid fa-scroll' },
      { href: '/duas', label: 'Dua Collection', icon: 'fa-solid fa-hands-praying' },
    ],
  },
  {
    title: 'Support',
    items: [
      { href: '#', label: 'Contact Us', icon: 'fa-regular fa-envelope' },
      { href: '#', label: 'Donate', icon: 'fa-regular fa-heart' },
    ],
  },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const lang = useLocale();
  const pathname = usePathname() || '/';

  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'));
  }, []);

  useEffect(() => {
    setIsMenuOpen(false);
    setIsLangOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        setIsLangOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const isMobile = window.innerWidth < 640;
    if (!isMobile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMenuOpen]);

  // Toggle Dark Mode
  const toggleDarkMode = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      /* ignore */
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-background/90 dark:bg-[#0B0F0E]/85 backdrop-blur-md border-b border-gray-200 dark:border-white/[0.07] shadow-sm dark:shadow-none transition-colors duration-300">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px] gap-4">
          {/* LEFT: Logo */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-10 h-10 rounded-xl bg-primary-700 dark:bg-primary-600 flex items-center justify-center shadow-sm group-hover:bg-primary-600 dark:group-hover:bg-primary-500 transition-colors">
              <i className="fa-solid fa-moon text-white text-sm"></i>
            </div>
            <span className="font-bold text-xl text-charcoal dark:text-white tracking-tight leading-none">
              Prayer<span className="text-primary-500">Times</span>
            </span>
          </Link>

          {/* RIGHT: Actions */}
          <div className="flex items-center gap-4">
            {/* Language Selection */}
            <div className="relative">
              <button
                onClick={() => setIsLangOpen(!isLangOpen)}
                className="hidden sm:flex items-center gap-1.5 text-sm text-softgray dark:text-gray-400 hover:text-primary-700 dark:hover:text-primary-400 px-3 py-2 rounded-xl hover:bg-white/50 dark:hover:bg-gray-800/50 transition-all"
                title="Language"
              >
                <i className="fa-solid fa-globe text-base"></i>
                <span className="text-sm font-medium">{lang.toUpperCase()}</span>
                <i className={`fa-solid fa-chevron-down text-[10px] transition-transform duration-200 ${isLangOpen ? 'rotate-180' : ''}`}></i>
              </button>

              {isLangOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-36 bg-white dark:bg-[#121816] rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-2xl border border-gray-100 dark:border-white/[0.08] overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  {LOCALE_LIST.map((code) => (
                    <Link
                      key={code}
                      href={pathname}
                      locale={code}
                      hrefLang={code}
                      onClick={() => setIsLangOpen(false)}
                      className={`block w-full text-center px-4 py-3 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-[#17201D] transition-colors ${code === lang ? 'text-primary-700 dark:text-emerald-400' : 'text-charcoal dark:text-[#F0F4F2]'}`}
                    >
                      {LOCALES[code].nativeName}{code !== 'en' ? ` (${code.toUpperCase()})` : ''}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Dark mode toggle */}
            <button
              onClick={toggleDarkMode}
              className="w-10 h-10 flex items-center justify-center rounded-full text-softgray dark:text-gray-400 hover:text-primary-700 dark:hover:text-primary-400 hover:bg-white dark:hover:bg-gray-800 transition-all duration-300"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              <i className={`fa-solid ${isDarkMode ? 'fa-sun' : 'fa-moon'} text-base animate-in zoom-in duration-300`}></i>
            </button>

            {/* Donate button */}
            <Link href="#" className="hidden sm:flex items-center gap-2 text-sm font-semibold text-white bg-primary-700 dark:bg-primary-600 px-5 py-2.5 rounded-xl hover:bg-primary-600 dark:hover:bg-primary-500 hover:shadow-[0_4px_20px_rgba(15,61,46,0.2)] dark:hover:shadow-none transition-all duration-300 transform hover:-translate-y-0.5">
              <i className="fa-regular fa-heart text-sm"></i>
              Support Us
            </Link>

            {/* Mega Menu Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-200 dark:border-white/[0.1] text-charcoal dark:text-[#F0F4F2] hover:text-primary-700 dark:hover:text-emerald-300 hover:border-primary-300 dark:hover:border-white/[0.2] hover:bg-white dark:hover:bg-[#17201D] transition-all focus:outline-none shadow-sm bg-background dark:bg-[#121816]"
                title="Menu"
              >
                <i className="fa-solid fa-bars-staggered text-lg"></i>
              </button>

              {/* Desktop Popover */}
              <AnimatePresence>
                {isMenuOpen && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="hidden sm:block fixed inset-0 bg-black/20 backdrop-blur-[2px] z-[60]"
                      onClick={() => setIsMenuOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: -4 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="hidden sm:block absolute right-0 top-full mt-3 w-[560px] max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-100px)] overflow-y-auto origin-top-right bg-white/95 dark:bg-[#0A2B20]/95 backdrop-blur-xl rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.14),inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] border border-black/[0.06] dark:border-white/[0.08] z-[70]"
                    >
                      <div className="flex items-center justify-between px-7 py-3.5 border-b border-black/[0.05] dark:border-white/[0.06]">
                        <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary-600 dark:text-primary-400">
                          Explore PrayerTimes
                        </span>
                        <button
                          onClick={() => setIsMenuOpen(false)}
                          aria-label="Close menu"
                          className="w-8 h-8 flex items-center justify-center rounded-full text-softgray dark:text-gray-400 hover:text-charcoal dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#061C14] transition-colors"
                        >
                          <i className="fa-solid fa-xmark text-base"></i>
                        </button>
                      </div>

                      <div className="p-7">
                        <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                          {MENU_GROUPS.map((group, idx) => (
                            <div
                              key={group.title}
                              className={idx >= 2 ? 'border-t border-black/[0.05] dark:border-white/[0.06] pt-6' : ''}
                            >
                              <h3 className="text-[11px] font-bold text-accent uppercase tracking-[0.16em] mb-3 px-2">
                                {group.title}
                              </h3>
                              <ul className="space-y-1">
                                {group.items.map((item) => (
                                  <li key={item.label}>
                                    <Link
                                      href={item.href}
                                      onClick={() => setIsMenuOpen(false)}
                                      className="flex items-center gap-3 px-2 py-2 rounded-xl text-[15px] font-medium text-charcoal dark:text-gray-200 hover:text-primary-700 dark:hover:text-primary-300 hover:bg-primary-50/70 dark:hover:bg-primary-900/35 transition-colors group"
                                    >
                                      <span className="w-8 h-8 rounded-lg bg-primary-50/90 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 group-hover:bg-primary-100 dark:group-hover:bg-primary-800/60 flex items-center justify-center shrink-0 transition-colors">
                                        <i className={`${item.icon} text-xs`}></i>
                                      </span>
                                      <span className="truncate">{item.label}</span>
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>

              {/* Mobile Slide-Over Drawer (portaled to body so header backdrop-blur never clips fixed positioning) */}
              {typeof document !== 'undefined' &&
                createPortal(
                  <AnimatePresence>
                    {isMenuOpen && (
                      <div className="sm:hidden fixed inset-0 z-[100]">
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
                          onClick={() => setIsMenuOpen(false)}
                        />
                        <motion.div
                          initial={{ x: '100%' }}
                          animate={{ x: 0 }}
                          exit={{ x: '100%' }}
                          transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                          drag="x"
                          dragConstraints={{ left: 0, right: 0 }}
                          dragElastic={{ left: 0, right: 0.35 }}
                          onDragEnd={(_, info) => {
                            if (info.offset.x > 80 || info.velocity.x > 400) {
                              setIsMenuOpen(false);
                            }
                          }}
                          className="fixed inset-y-0 right-0 w-[86vw] max-w-[360px] h-[100dvh] bg-white dark:bg-[#0A2B20] shadow-2xl border-l border-black/[0.06] dark:border-white/[0.08] flex flex-col touch-pan-y"
                        >
                          {/* Drawer Header */}
                          <div className="flex items-center justify-between px-5 h-[72px] shrink-0 border-b border-black/[0.06] dark:border-white/[0.08]">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-primary-700 dark:bg-primary-600 flex items-center justify-center">
                                <i className="fa-solid fa-moon text-white text-xs"></i>
                              </div>
                              <span className="font-bold text-base text-charcoal dark:text-white tracking-tight">
                                Prayer<span className="text-primary-500">Times</span>
                              </span>
                            </div>
                            <button
                              onClick={() => setIsMenuOpen(false)}
                              aria-label="Close menu"
                              className="w-9 h-9 flex items-center justify-center rounded-full text-softgray dark:text-gray-400 hover:text-charcoal dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#061C14] transition-colors"
                            >
                              <i className="fa-solid fa-xmark text-lg"></i>
                            </button>
                          </div>

                          {/* Scrollable Navigation Links */}
                          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
                            {MENU_GROUPS.map((group, gIdx) => (
                              <div key={group.title}>
                                <h3 className="text-[11px] font-bold text-accent uppercase tracking-[0.16em] mb-2.5 px-2.5">
                                  {group.title}
                                </h3>
                                <ul className="space-y-1">
                                  {group.items.map((item, iIdx) => {
                                    const targetPath = item.href !== '#' ? localizePath(lang, item.href) : '';
                                    const isActive = Boolean(targetPath && (pathname === targetPath || pathname.startsWith(`${targetPath}/`)));
                                    return (
                                      <motion.li
                                        key={item.label}
                                        initial={{ opacity: 0, x: 14 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{
                                          delay: 0.04 + (gIdx * 3 + iIdx) * 0.02,
                                          duration: 0.22,
                                          ease: [0.16, 1, 0.3, 1],
                                        }}
                                      >
                                        <Link
                                          href={item.href}
                                          onClick={() => setIsMenuOpen(false)}
                                          className={`flex items-center justify-between px-2.5 py-2.5 rounded-xl text-[15px] active:scale-[0.99] transition-all group ${isActive
                                              ? 'bg-primary-50/90 dark:bg-primary-900/45 text-primary-700 dark:text-primary-300 font-semibold'
                                              : 'font-medium text-charcoal dark:text-gray-200 hover:bg-primary-50/70 dark:hover:bg-primary-900/35'
                                            }`}
                                        >
                                          <span className="flex items-center gap-3 min-w-0">
                                            <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${isActive
                                                ? 'bg-primary-700 text-white dark:bg-primary-500'
                                                : 'bg-primary-50/90 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400'
                                              }`}>
                                              <i className={`${item.icon} text-xs`}></i>
                                            </span>
                                            <span className="truncate">{item.label}</span>
                                          </span>
                                          {isActive ? (
                                            <span className="w-1.5 h-1.5 rounded-full bg-primary-600 dark:bg-primary-400 shrink-0 mr-1" />
                                          ) : (
                                            <i className="fa-solid fa-chevron-right text-[10px] text-gray-300 dark:text-primary-700 group-hover:translate-x-0.5 transition-transform"></i>
                                          )}
                                        </Link>
                                      </motion.li>
                                    );
                                  })}
                                </ul>
                              </div>
                            ))}
                          </div>

                          {/* Thumb-zone Footer: Segmented Language + Theme + Support CTA */}
                          <div className="shrink-0 p-4 border-t border-black/[0.06] dark:border-white/[0.08] bg-white/95 dark:bg-[#0A2B20]/95 space-y-2.5">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 grid grid-cols-2 gap-1 p-1 rounded-xl bg-gray-100 dark:bg-[#061C14] border border-black/[0.04] dark:border-white/[0.06]">
                                {LOCALE_LIST.map((code) => (
                                  <Link
                                    key={code}
                                    href={pathname}
                                    locale={code}
                                    hrefLang={code}
                                    onClick={() => setIsMenuOpen(false)}
                                    className={`text-center py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                                      code === lang
                                        ? 'bg-white dark:bg-primary-700 text-primary-700 dark:text-white shadow-sm'
                                        : 'text-softgray dark:text-gray-400 hover:text-charcoal dark:hover:text-gray-200'
                                    }`}
                                  >
                                    {LOCALES[code].nativeName}
                                  </Link>
                                ))}
                              </div>
                              <button
                                onClick={toggleDarkMode}
                                aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                                className="h-[38px] px-3.5 rounded-xl bg-gray-100 dark:bg-[#061C14] border border-black/[0.04] dark:border-white/[0.06] text-charcoal dark:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-primary-900/50 flex items-center justify-center gap-1.5 text-xs font-semibold shrink-0 transition-colors"
                              >
                                <i className={`fa-solid ${isDarkMode ? 'fa-sun text-amber-400' : 'fa-moon text-primary-600'} text-xs`}></i>
                                <span>{isDarkMode ? 'Light' : 'Dark'}</span>
                              </button>
                            </div>
                            <Link
                              href="#"
                              onClick={() => setIsMenuOpen(false)}
                              className="flex items-center justify-center gap-2 w-full text-sm font-semibold text-white bg-primary-700 dark:bg-primary-600 px-5 py-3 rounded-xl hover:bg-primary-600 transition-colors shadow-sm"
                            >
                              <i className="fa-regular fa-heart text-sm"></i>
                              Support Us
                            </Link>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>,
                  document.body
                )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
