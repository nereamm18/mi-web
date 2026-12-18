'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

const STORAGE_KEY = 'heatwave_prefs_v1';

export function AutoLocate() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tried = useRef(false);

  useEffect(() => {
    if (tried.current) return;
    if (searchParams.get('lat') && searchParams.get('lon')) return;
    if (searchParams.get('sitio')) return;

    try {
      const match = document.cookie.match(new RegExp(`(?:^|; )${STORAGE_KEY}=([^;]*)`));
      const prefs = match ? JSON.parse(decodeURIComponent(match[1])) : null;
      if (!prefs?.autoLocate) return;
    } catch {
      return;
    }

    if (!navigator.geolocation) return;
    tried.current = true;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lon = pos.coords.longitude.toFixed(4);
        router.replace(`${pathname}?lat=${lat}&lon=${lon}&nombre=Tu+ubicaci%C3%B3n`);
      },
      () => {
        // Si el usuario rechaza el permiso, se mantiene la ciudad por defecto
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }, [pathname, router, searchParams]);

  return null;
}
