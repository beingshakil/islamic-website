"use client";
import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Smooth (eased) mouse-wheel scrolling for the whole site, using Lenis on top of the
 * native page scroll, so sticky headers, scroll restoration and anchors keep working.
 * Skipped for visitors who ask for reduced motion. Scrollable boxes inside the page
 * (modals, dropdown lists) keep scrolling natively.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.1,
      anchors: { offset: -80 },
      allowNestedScroll: true,
    });
    return () => lenis.destroy();
  }, []);
  return null;
}
