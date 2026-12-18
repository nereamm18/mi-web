'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function LocationButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  function handleLocate() {
    if (!navigator.geolocation) return;
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lon = pos.coords.longitude.toFixed(4);
        router.push(`/?lat=${lat}&lon=${lon}&nombre=Tu%20ubicaci%C3%B3n`);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }

  return (
    <button
      className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-800 shadow-sm transition-colors hover:bg-orange-50 disabled:opacity-60"
      disabled={loading}
      onClick={handleLocate}
      type="button"
    >
      <svg aria-hidden="true" className="size-4 text-brand" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path d="M12 21s-6-5.373-6-10a6 6 0 1 1 12 0c0 4.627-6 10-6 10Z" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="11" r="2.5" />
      </svg>
      {loading ? 'Ubicando…' : 'Usar mi ubicación'}
    </button>
  );
}
