import RichText from '@/components/prayer/RichText';

/**
 * FAQ accordion with +/− toggles. Native <details>, so answers stay in the HTML
 * (crawlable) while collapsed. Answers may mark values **bold** (see RichText).
 */
export default function FaqAccordion({ faqs, openFirst = false }: { faqs: { q: string; a: string }[]; openFirst?: boolean }) {
  return (
    <div className="space-y-3">
      {faqs.map((f, i) => (
        <details
          key={f.q}
          open={openFirst && i === 0}
          className="group bg-white dark:bg-[#0A2B20] border border-gray-100 dark:border-primary-800/50 rounded-2xl shadow-[0_2px_10px_rgb(0,0,0,0.03)] transition-colors"
        >
          <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <h3 className="font-semibold text-base text-charcoal dark:text-gray-100 group-open:text-primary-700 dark:group-open:text-primary-300 transition-colors">
              {f.q}
            </h3>
            {/* Toggle on wrappers: Font Awesome's display rule on <i> overrides Tailwind's `hidden`. */}
            <span className="shrink-0 text-primary-600 dark:text-primary-400" aria-hidden="true">
              <span className="group-open:hidden"><i className="fa-solid fa-plus"></i></span>
              <span className="hidden group-open:inline"><i className="fa-solid fa-minus"></i></span>
            </span>
          </summary>
          <p className="px-5 pb-5 text-base text-charcoal dark:text-gray-300 leading-relaxed">
            <RichText text={f.a} />
          </p>
        </details>
      ))}
    </div>
  );
}
