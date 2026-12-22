"use client";
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export default function PixelScripts() {
  const pathname = usePathname();
  const isFirstRender = useRef(true);

  // Fire page views on client-side route transitions (initial page load is already tracked in <head>)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (typeof window !== 'undefined') {
      const w = window as any;
      if (w.fbq) {
        w.fbq('track', 'PageView');
      }
      if (w.ttq) {
        w.ttq.page();
      }
      if (w.snaptr) {
        w.snaptr('track', 'PAGE_VIEW');
      }
    }
  }, [pathname]);

  return null;
}
