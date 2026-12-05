"use client";
import { useState } from 'react';

/** Share the page (native share sheet, else copy the link) and download the calendar as CSV. */
export default function CalendarActions({ title, filename, rows }: { title: string; filename: string; rows: string[][] }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* cancelled */ }
  };

  const download = () => {
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    a.click();
    URL.revokeObjectURL(url);
  };

  const btn = 'inline-flex items-center gap-2 text-sm font-semibold px-5 py-2 rounded-full transition-colors';
  return (
    <div className="flex items-center justify-center gap-3">
      <button type="button" onClick={share} className={`${btn} text-charcoal dark:text-white bg-white dark:bg-[#0A2B20] border border-gray-200 dark:border-primary-800 hover:border-primary-300`}>
        <i className="fa-solid fa-share-nodes" aria-hidden="true"></i> {copied ? 'Link copied' : 'Share'}
      </button>
      <button type="button" onClick={download} disabled={rows.length < 2} className={`${btn} text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50`}>
        <i className="fa-solid fa-download" aria-hidden="true"></i> Download
      </button>
    </div>
  );
}
