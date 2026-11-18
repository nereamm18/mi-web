import Link from 'next/link';

import { Card } from '@/components/ui';
import { RISK, type RiskLevel } from '@/lib/heat';
import type { Site } from '@/lib/heat';

/** One colour family per risk level, used everywhere: badges, hour cells, chart. */
export const LEVEL: Record<RiskLevel, { cell: string; soft: string; text: string; dot: string; hero: string; short: string }> = {
  bajo: { cell: 'bg-emerald-500 text-white', soft: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20', text: 'text-emerald-700', dot: 'bg-emerald-500', hero: 'from-emerald-600 to-teal-700', short: 'Bajo' },
  moderado: { cell: 'bg-amber-400 text-amber-950', soft: 'bg-amber-50 text-amber-900 ring-amber-600/25', text: 'text-amber-700', dot: 'bg-amber-400', hero: 'from-amber-500 to-orange-600', short: 'Moderado' },
  alto: { cell: 'bg-orange-600 text-white', soft: 'bg-orange-50 text-orange-800 ring-orange-600/25', text: 'text-orange-700', dot: 'bg-orange-600', hero: 'from-orange-600 to-red-600', short: 'Alto' },
  extremo: { cell: 'bg-red-700 text-white', soft: 'bg-red-50 text-red-800 ring-red-600/25', text: 'text-red-700', dot: 'bg-red-700', hero: 'from-red-700 to-rose-900', short: 'Extremo' },
};
export const LEVELS: RiskLevel[] = ['bajo', 'moderado', 'alto', 'extremo'];

export const fmtT = (n: number) => `${n.toLocaleString('es-ES', { maximumFractionDigits: 1 })} °C`;
export const fmtN = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
export const fmtDay = (date: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  new Date(date + 'T12:00').toLocaleDateString('es-ES', opts);
export const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
export const worstOf = (levels: RiskLevel[]) =>
  levels.reduce<RiskLevel>((w, l) => (RISK[l].rank > RISK[w].rank ? l : w), 'bajo');

export function LevelBadge({ level, long }: { level: RiskLevel; long?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${LEVEL[level].soft}`}>
      <span className={`size-1.5 rounded-full ${LEVEL[level].dot}`} />
      {long ? RISK[level].label : LEVEL[level].short}
    </span>
  );
}

export function Legend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-600">
      {LEVELS.map((l) => (
        <span className="inline-flex items-center gap-1.5" key={l}>
          <span className={`size-3 rounded ${LEVEL[l].dot}`} /> {LEVEL[l].short}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded ring-2 ring-slate-800" /> Horario laboral
      </span>
    </div>
  );
}

/** Links to switch site (?sitio=id); only with 2+ sites. */
export function SiteSwitcher({ sites, selected, path }: { sites: Site[]; selected: Site; path: string }) {
  if (sites.length < 2) return null;
  return (
    <nav aria-label="Centro de trabajo" className="flex max-w-full flex-wrap gap-2">
      {sites.map((s) => (
        <Link
          className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand/40 ${
            s.id === selected.id ? 'bg-slate-800 text-white' : 'bg-white text-zinc-700 ring-1 ring-orange-100 hover:bg-orange-50'
          }`}
          href={`${path}?sitio=${s.id}`}
          key={s.id}
        >
          {s.name}
        </Link>
      ))}
    </nav>
  );
}

export function WeatherDown() {
  return (
    <Card>
      <p className="text-zinc-700">No se pudo cargar la previsión. Inténtalo de nuevo en unos minutos.</p>
    </Card>
  );
}

export function NoSite() {
  return (
    <Card>
      <p className="text-zinc-700">
        Aún no hay ningún centro de trabajo.{' '}
        <Link className="font-semibold text-brand underline" href="/ubicaciones">
          Añade el primero en Ubicaciones
        </Link>
        .
      </p>
    </Card>
  );
}

export const Icon = ({ d, className = 'size-5' }: { d: string; className?: string }) => (
  <svg aria-hidden className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} viewBox="0 0 24 24">
    <path d={d} />
  </svg>
);

/** '07:00–11:00' for a period whose `end` is the start of its last hour. */
export const periodRange = (start: string, end: string) => `${start.slice(11, 16)}–${hh((Number(end.slice(11, 13)) + 1) % 24)}`;
