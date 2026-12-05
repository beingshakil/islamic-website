"use client";
import Link from '@/components/LocaleLink';
import { findCountryBySlug } from '@/utils/countries';
import { HIJRI_MONTHS, hijriOf, islamicDate, isoToDate } from '@/utils/hijri';
import { islamicDatePath, toSlug } from '@/utils/routes';

/**
 * Hijri date for a country, consistent with /calendar/{country}/islamic-date-today
 * (same moon-sighting adjustment) and linking to it. Today's date unless `iso` picks
 * another day. For countries without a Hijri page, shows `fallback` (e.g. the API's date).
 */
export default function HijriDateLink({ country, fallback, className, iso }: { country: string; fallback?: string; className?: string; iso?: string | null }) {
  const c = findCountryBySlug(toSlug(country || ''));
  if (!c) return <span className={className}>{fallback || '...'}</span>;

  let text = islamicDate(c.timezone, c.hijriAdjust).hijri;
  if (iso) {
    const h = hijriOf(isoToDate(iso), c.hijriAdjust);
    text = `${String(h.day).padStart(2, '0')} ${HIJRI_MONTHS[h.month - 1]} ${h.year}`;
  }
  return (
    <Link href={islamicDatePath(c.name)} className={`${className ?? ''} hover:underline`} title={`Islamic date today in ${c.name}`}>
      <span suppressHydrationWarning>{text}</span>
    </Link>
  );
}
