"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { findCountryBySlug } from '@/utils/countries';
import { longDate, shiftIso, shortDate, todayIsoIn } from '@/utils/dates';
import { HIJRI_MONTHS, hijriOf, isoToDate } from '@/utils/hijri';
import { toSlug } from '@/utils/routes';

interface DateSwitcherProps {
  /** Selected day ("2026-12-12"), or null for today. */
  value: string | null;
  /** Called with the new day, or null when it is today again. */
  onChange: (iso: string | null) => void;
  /** City's time zone, so "today" is the city's today. */
  timezone?: string;
  /** Country name, for its moon-sighting adjustment of the Hijri dates. */
  country?: string;
  className?: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const POPOVER_W = 336;

const monthLabel = (y: number, m: number) =>
  new Date(Date.UTC(y, m, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** 6 weeks of ISO days covering a month, starting on Sunday. */
function monthGrid(y: number, m: number) {
  const first = new Date(Date.UTC(y, m, 1));
  const start = new Date(first.getTime() - first.getUTCDay() * 86_400_000).toISOString().slice(0, 10);
  return Array.from({ length: 42 }, (_, i) => shiftIso(start, i));
}

/**
 * Date control for prayer pages: arrows step a day, the date opens a calendar with Hijri
 * days, and "Today" comes back. The calendar is portalled to <body> so headers with
 * overflow-hidden can't clip it.
 */
export default function DateSwitcher({ value, onChange, timezone, country, className = '' }: DateSwitcherProps) {
  const today = todayIsoIn(timezone);
  const iso = value ?? today;
  const adjust = findCountryBySlug(toSlug(country || ''))?.hijriAdjust ?? 0;
  const set = (next: string) => onChange(next === today ? null : next);

  const trigger = useRef<HTMLSpanElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const [view, setView] = useState(() => ({ y: Number(iso.slice(0, 4)), m: Number(iso.slice(5, 7)) - 1 }));

  const place = useCallback(() => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - POPOVER_W / 2), window.innerWidth - POPOVER_W - 8);
    setPos({ top: r.bottom + 10, left });
  }, []);

  const toggle = () => {
    if (!open) setView({ y: Number(iso.slice(0, 4)), m: Number(iso.slice(5, 7)) - 1 });
    setOpen(!open);
  };

  useLayoutEffect(() => { if (open) place(); }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!popover.current?.contains(t) && !trigger.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  }, [open, place]);

  const pick = (d: string) => { set(d); setOpen(false); };
  const stepMonth = (n: number) => setView(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: ((m + n) % 12 + 12) % 12 }));

  const h = hijriOf(isoToDate(iso), adjust);
  const days = monthGrid(view.y, view.m);
  const inMonth = (d: string) => Number(d.slice(5, 7)) - 1 === view.m;
  const monthDays = days.filter(inMonth);
  const hFirst = hijriOf(isoToDate(monthDays[0]), adjust);
  const hLast = hijriOf(isoToDate(monthDays[monthDays.length - 1]), adjust);
  const hijriSpan = hFirst.month === hLast.month
    ? `${HIJRI_MONTHS[hFirst.month - 1]} ${hFirst.year}`
    : `${HIJRI_MONTHS[hFirst.month - 1]} – ${HIJRI_MONTHS[hLast.month - 1]} ${hLast.year}`;

  const arrow = 'w-7 h-7 rounded-full flex items-center justify-center text-primary-600 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-900/50 transition-colors';

  return (
    <>
      <span
        ref={trigger}
        className={`inline-flex items-center gap-0.5 rounded-full bg-white dark:bg-[#0A2B20] border border-primary-200 dark:border-primary-700 shadow-sm p-0.5 ${className}`}
      >
        <button type="button" onClick={() => set(shiftIso(iso, -1))} className={arrow} aria-label="Previous day" title="Previous day">
          <i className="fa-solid fa-chevron-left text-[10px]" aria-hidden="true"></i>
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={`inline-flex items-center gap-2 rounded-full pl-1 pr-3 py-1 font-semibold transition-colors ${open ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200' : 'text-charcoal dark:text-gray-100 hover:bg-primary-50 dark:hover:bg-primary-900/50'}`}
          title="Choose a date"
        >
          <span className="w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center">
            <i className="fa-regular fa-calendar text-[11px]" aria-hidden="true"></i>
          </span>
          <span suppressHydrationWarning className="tabular-nums">{shortDate(iso)}</span>
          <i className={`fa-solid fa-chevron-down text-[9px] text-primary-500 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true"></i>
        </button>
        <button type="button" onClick={() => set(shiftIso(iso, 1))} className={arrow} aria-label="Next day" title="Next day">
          <i className="fa-solid fa-chevron-right text-[10px]" aria-hidden="true"></i>
        </button>
      </span>
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="inline-flex items-center gap-1 text-xs font-bold text-white bg-accent hover:bg-accent-dark px-2.5 py-1 rounded-full transition-colors"
        >
          <i className="fa-solid fa-rotate-left text-[10px]" aria-hidden="true"></i> Today
        </button>
      )}

      {open && createPortal(
        <div
          ref={popover}
          role="dialog"
          aria-label="Choose a date"
          style={{ top: pos.top, left: pos.left, width: POPOVER_W }}
          className="fixed z-[100] rounded-3xl overflow-hidden bg-white dark:bg-[#0A2B20] border border-gray-100 dark:border-primary-800 shadow-[0_20px_60px_rgba(15,48,36,0.25)] text-left"
          data-lenis-prevent
        >
          {/* Selected day */}
          <div className="bg-dark-green-gradient text-white px-5 py-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">{iso === today ? 'Today' : 'Selected day'}</p>
            <p className="text-lg font-bold leading-tight mt-0.5">{longDate(iso)}</p>
            <p className="text-sm text-primary-200 mt-0.5 flex items-center gap-1.5">
              <i className="fa-regular fa-moon text-accent text-xs" aria-hidden="true"></i>
              {h.day} {HIJRI_MONTHS[h.month - 1]} {h.year} AH
            </p>
          </div>

          <div className="px-4 pt-3 pb-4">
            {/* Month navigation */}
            <div className="flex items-center justify-between mb-2">
              <button type="button" onClick={() => stepMonth(-1)} className={arrow} aria-label="Previous month">
                <i className="fa-solid fa-chevron-left text-[11px]" aria-hidden="true"></i>
              </button>
              <div className="text-center">
                <p className="font-bold text-charcoal dark:text-white">{monthLabel(view.y, view.m)}</p>
                <p className="text-[11px] text-primary-600 dark:text-primary-400 font-medium">{hijriSpan}</p>
              </div>
              <button type="button" onClick={() => stepMonth(1)} className={arrow} aria-label="Next month">
                <i className="fa-solid fa-chevron-right text-[11px]" aria-hidden="true"></i>
              </button>
            </div>

            {/* Days */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((w) => (
                <span key={w} className={`text-[10px] font-bold uppercase tracking-wider py-1.5 ${w === 'Fri' ? 'text-accent-dark dark:text-accent' : 'text-softgray dark:text-gray-500'}`}>{w}</span>
              ))}
              {days.map((d) => {
                const selected = d === iso;
                const isToday = d === today;
                const outside = !inMonth(d);
                const hd = hijriOf(isoToDate(d), adjust).day;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => pick(d)}
                    aria-label={longDate(d)}
                    aria-pressed={selected}
                    className={`relative h-11 rounded-xl flex flex-col items-center justify-center leading-none transition-colors ${
                      selected
                        ? 'bg-primary-600 text-white shadow-md shadow-primary-600/30'
                        : isToday
                          ? 'bg-accent/15 text-charcoal dark:text-white ring-1 ring-accent'
                          : outside
                            ? 'text-gray-300 dark:text-gray-600 hover:bg-gray-50 dark:hover:bg-primary-900/30'
                            : 'text-charcoal dark:text-gray-100 hover:bg-primary-50 dark:hover:bg-primary-900/40'
                    }`}
                  >
                    <span className="text-sm font-semibold tabular-nums">{Number(d.slice(8))}</span>
                    <span className={`text-[9px] mt-1 tabular-nums ${selected ? 'text-primary-100' : outside ? 'text-gray-300 dark:text-gray-600' : 'text-primary-500 dark:text-primary-400'}`}>{hd}</span>
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-primary-800/60">
              <span className="text-[11px] text-softgray dark:text-gray-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full ring-1 ring-accent bg-accent/30" aria-hidden="true"></span> Today
                <span className="ml-2 text-primary-500">Small number:</span> Hijri day
              </span>
              <button type="button" onClick={() => pick(today)} className="text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 px-3.5 py-1.5 rounded-full transition-colors">
                Go to today
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
