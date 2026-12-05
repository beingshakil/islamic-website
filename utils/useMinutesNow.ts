"use client";
import { useEffect, useState } from 'react';

/**
 * Minutes since midnight in `timeZone` (the city's clock, not the visitor's), refreshed every 30 s.
 * Null until mounted: the server-rendered page is cached, so "now" is only known in the browser
 * (and this avoids hydration mismatches).
 */
export function useMinutesNow(timeZone?: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const read = () => {
      try {
        const parts = new Intl.DateTimeFormat('en-GB', { timeZone: timeZone || undefined, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
          .formatToParts(new Date());
        const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
        setNow(get('hour') * 60 + get('minute'));
      } catch {
        const d = new Date();
        setNow(d.getHours() * 60 + d.getMinutes());
      }
    };
    read();
    const id = setInterval(read, 30_000);
    return () => clearInterval(id);
  }, [timeZone]);
  return now;
}
