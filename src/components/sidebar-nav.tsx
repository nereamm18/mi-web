'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { MouseEvent } from 'react';

import { site } from '@/lib/site';

const icons: Record<string, string> = {
  '/': 'M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  '/alertas': 'M12 4a6 6 0 016 6v4l2 3H4l2-3v-4a6 6 0 016-6zM10 20a2 2 0 004 0',
  '/historico': 'M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6',
  '/trabajadores': 'M4 18a6 6 0 0112 0M10 6a3 3 0 100 6 3 3 0 000-6zM17 11a2.5 2.5 0 100-5M20 18a5 5 0 00-3-4.5M3 18h14',
  '/ubicaciones': 'M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12zM12 11.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  '/prevencion': 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3zM9 12l2 2 4-4',
  '/configuracion': 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4',
};

const close = (e: MouseEvent<HTMLElement>) => e.currentTarget.closest('details')?.removeAttribute('open');

export function SidebarNav({ className = '' }: { className?: string }) {
  const path = usePathname();
  return (
    <nav aria-label="Navegación principal" className={`grid content-start gap-1 ${className}`}>
      {site.nav.map((l) => {
        const active = l.href === '/' ? path === '/' : path.startsWith(l.href);
        return (
          <Link
            aria-current={active ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand/60 ${
              active ? 'bg-brand text-white shadow-lg shadow-orange-900/30' : 'text-slate-300 hover:bg-slate-700/70 hover:text-white'
            }`}
            href={l.href}
            key={l.href}
            onClick={close}
          >
            <svg aria-hidden className="size-5 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} viewBox="0 0 24 24">
              <path d={icons[l.href] ?? 'M5 12h14'} />
            </svg>
            {l.label}
          </Link>
        );
      })}

      <div className="mt-4 grid gap-1 border-t border-slate-700/70 pt-4">
        <Link
          aria-current={path === '/login' ? 'page' : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand/60 ${
            path === '/login' ? 'bg-brand text-white shadow-lg shadow-orange-900/30' : 'text-slate-300 hover:bg-slate-700/70 hover:text-white'
          }`}
          href="/login"
          onClick={close}
        >
          <svg aria-hidden className="size-5 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} viewBox="0 0 24 24">
            <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" />
          </svg>
          Iniciar sesión
        </Link>

        <Link
          aria-current={path === '/register' ? 'page' : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand/60 ${
            path === '/register' ? 'bg-brand text-white shadow-lg shadow-orange-900/30' : 'bg-orange-500/90 text-white hover:bg-orange-500'
          }`}
          href="/register"
          onClick={close}
        >
          <svg aria-hidden className="size-5 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} viewBox="0 0 24 24">
            <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 11a4 4 0 100-8 4 4 0 000 8zM20 8v6M23 11h-6" />
          </svg>
          Registrarse
        </Link>
      </div>
    </nav>
  );
}

export function DrawerBackdrop() {
  return <div aria-hidden className="fixed inset-x-0 bottom-0 top-14 z-30 bg-slate-900/50" onClick={close} />;
}
