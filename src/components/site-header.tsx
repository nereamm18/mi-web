import Link from 'next/link';

import { DrawerBackdrop, SidebarNav } from '@/components/sidebar-nav';
import { site } from '@/lib/site';

function Brand() {
  return (
    <Link className="flex items-center gap-2.5 rounded-lg focus-visible:ring-2 focus-visible:ring-brand/60" href="/">
      <img alt="" className="size-9 rounded-xl" src="/icon.svg" />
      <span className="font-display text-lg font-semibold tracking-tight text-white">{site.name}</span>
    </Link>
  );
}

function Watermark() {
  return (
    <p aria-hidden className="select-none px-3 pt-6 font-display text-6xl font-bold tracking-[0.2em] text-white/10">
      NMM
    </p>
  );
}

// The shared side navigation: fixed slate sidebar on lg+, a slate top bar with a drawer on phones.
export function SiteHeader() {
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-slate-800 px-4 py-6 lg:flex">
        <div className="px-2">
          <Brand />
          <p className="mt-2 text-xs leading-5 text-slate-400">Alertas de calor para equipos al aire libre</p>
        </div>
        <SidebarNav className="mt-8 flex-1" />
        <Watermark />
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-slate-800 px-4 lg:hidden">
        <Brand />
        <details className="group">
          <summary
            aria-label="Abrir menú"
            className="cursor-pointer list-none rounded-lg p-2 text-slate-200 transition-colors hover:bg-slate-700 [&::-webkit-details-marker]:hidden"
          >
            <svg aria-hidden className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          </summary>
          <DrawerBackdrop />
          <div className="fixed bottom-0 left-0 top-14 z-40 flex w-72 max-w-[85vw] flex-col overflow-y-auto bg-slate-800 px-4 py-6 shadow-2xl">
            <SidebarNav className="flex-1" />
            <Watermark />
          </div>
        </details>
      </header>
    </>
  );
}
