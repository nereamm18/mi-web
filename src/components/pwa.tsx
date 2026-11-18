'use client';

import { useEffect } from 'react';

/** Registers the service worker so the app can be installed on a phone. */
export function Pwa() {
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
