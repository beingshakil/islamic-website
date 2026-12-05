import type { SacredText } from '@/utils/ramadanContent';

/** Arabic text with translation and source (dua, verse or hadith). */
export default function TextCard({ text, tone = 'tint' }: { text: SacredText; tone?: 'tint' | 'plain' }) {
  return (
    <figure className={`h-full flex flex-col items-center text-center rounded-2xl px-6 py-8 border ${tone === 'tint' ? 'bg-primary-50/70 dark:bg-[#0A2B20] border-primary-100 dark:border-primary-800/50' : 'bg-white dark:bg-[#0A2B20] border-gray-100 dark:border-primary-800/50'}`}>
      {tone === 'tint' && (
        <span className="text-xs font-semibold text-primary-600 dark:text-primary-300 bg-primary-100/70 dark:bg-primary-900/40 px-3 py-1 rounded-full mb-5">{text.label}</span>
      )}
      <blockquote dir="rtl" lang="ar" className="font-arabic text-2xl md:text-[1.7rem] leading-[2.1] text-charcoal dark:text-white mb-4">
        {text.arabic}
      </blockquote>
      <p className="text-base text-charcoal/80 dark:text-gray-300 leading-relaxed max-w-md mb-5">{text.translation}</p>
      <figcaption className="mt-auto flex items-center gap-2 text-sm font-medium text-primary-600 dark:text-primary-400">
        {text.source}
        {text.grade && (
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${text.grade === 'Sahih' ? 'bg-primary-600 text-white' : 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300'}`}>
            {text.grade}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

/** Dua card with a titled header (icon + name), as on the city sehri & iftar page. */
export function DuaCard({ text, icon = 'fa-solid fa-hands-praying' }: { text: SacredText; icon?: string }) {
  return (
    <figure className="h-full flex flex-col rounded-2xl bg-white dark:bg-[#0A2B20] border border-gray-100 dark:border-primary-800/50 shadow-[0_4px_20px_rgb(0,0,0,0.04)] px-6 py-6">
      <figcaption className="flex items-center gap-3 font-semibold text-charcoal dark:text-white">
        <span className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/30 text-accent flex items-center justify-center shrink-0">
          <i className={icon} aria-hidden="true"></i>
        </span>
        {text.label}
      </figcaption>
      <blockquote dir="rtl" lang="ar" className="font-arabic text-2xl leading-[2] text-charcoal dark:text-white text-center mt-6 mb-3">
        {text.arabic}
      </blockquote>
      <p className="text-center text-charcoal/80 dark:text-gray-300 leading-relaxed">{text.translation}</p>
      <p className="mt-auto pt-4 text-center text-xs font-medium text-primary-600 dark:text-primary-400">
        {text.source}
        {text.grade && <span className="ml-2 px-1.5 py-0.5 rounded bg-primary-50 dark:bg-primary-900/40">{text.grade}</span>}
      </p>
    </figure>
  );
}
