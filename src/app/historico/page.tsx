import { fmtDay, fmtT, NoSite, SiteSwitcher } from '@/components/heat-ui';
import { AppPage, Card, Stat } from '@/components/ui';
import { loadSites } from '@/lib/data';
import { getWeeklyHistory } from '@/lib/heat';

export const metadata = { title: 'Histórico' };

export default async function Historico({ searchParams }: { searchParams: Promise<{ sitio?: string }> }) {
  const { sitio } = await searchParams;
  const { sites, selected } = await loadSites(sitio);
  if (!selected)
    return (
      <AppPage title="Histórico de temperaturas">
        <NoSite />
      </AppPage>
    );
  const weeks = await getWeeklyHistory(selected);
  const s = selected;

  return (
    <AppPage
      action={<SiteSwitcher path="/historico" selected={s} sites={sites} />}
      description={`Temperaturas semanales de las últimas 52 semanas en ${s.name} (${s.place})`}
      title="Histórico de temperaturas"
    >
      {!weeks || weeks.length === 0 ? (
        <Card>
          <p className="text-zinc-700">No se pudo cargar el histórico. Inténtalo de nuevo en unos minutos.</p>
        </Card>
      ) : (
        <Chart s={s} weeks={weeks} />
      )}
    </AppPage>
  );
}

function Chart({ weeks, s }: { weeks: NonNullable<Awaited<ReturnType<typeof getWeeklyHistory>>>; s: { thresholdCaution: number; thresholdDanger: number; thresholdExtreme: number } }) {
  const hottest = weeks.reduce((a, b) => (b.avgMax > a.avgMax ? b : a));
  const absMax = weeks.reduce((a, b) => (b.max > a.max ? b : a));
  const overDanger = weeks.filter((w) => w.max >= s.thresholdDanger).length;
  const lo = Math.floor(Math.min(0, ...weeks.map((w) => w.avgMin)) / 5) * 5;
  const hi = Math.ceil(Math.max(s.thresholdDanger, ...weeks.map((w) => w.max)) / 5) * 5 + 2;
  const pct = (t: number) => ((t - lo) / (hi - lo)) * 100;
  const lines = [
    { t: s.thresholdCaution, label: 'Precaución', c: 'border-amber-500 text-amber-700' },
    { t: s.thresholdDanger, label: 'Peligro', c: 'border-orange-600 text-orange-700' },
    { t: s.thresholdExtreme, label: 'Extremo', c: 'border-red-700 text-red-700' },
  ].filter((l) => l.t <= hi);
  const barColour = (t: number) =>
    t >= s.thresholdExtreme ? 'bg-red-700' : t >= s.thresholdDanger ? 'bg-orange-600' : t >= s.thresholdCaution ? 'bg-amber-400' : 'bg-orange-200';

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat hint={`Semana del ${fmtDay(hottest.week, { day: 'numeric', month: 'long', year: 'numeric' })}`} label="Semana más calurosa" value={fmtT(hottest.avgMax)} />
        <Stat hint={`Semana del ${fmtDay(absMax.week, { day: 'numeric', month: 'long', year: 'numeric' })}`} label="Máxima absoluta" value={fmtT(absMax.max)} />
        <Stat hint={`Máxima de ${fmtT(s.thresholdDanger)} o más`} label="Semanas por encima del umbral de peligro" value={overDanger} />
      </div>
      <Card title="Temperatura máxima por semana">
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-600">
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-2 rounded-sm bg-orange-200" /> Media de máximas</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-slate-800" /> Máxima de la semana</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-orange-600" /> Umbrales del centro</span>
        </div>
        <div className="mt-6 flex gap-2">
          <div className="relative h-72 w-8 shrink-0 text-right text-[11px] tabular-nums text-zinc-500">
            {[lo, (lo + hi) / 2, hi].map((t) => (
              <span className="absolute right-0 translate-y-1/2" key={t} style={{ bottom: `${pct(t)}%` }}>
                {Math.round(t)}°
              </span>
            ))}
          </div>
          <div className="relative h-72 min-w-0 flex-1 border-b border-l border-zinc-200">
            {lines.map((l) => (
              <div className={`absolute inset-x-0 border-t-2 border-dashed ${l.c}`} key={l.label} style={{ bottom: `${pct(l.t)}%` }}>
                <span className="absolute right-0 -top-5 rounded bg-white/90 px-1 text-[11px] font-semibold">
                  {l.label} {fmtT(l.t)}
                </span>
              </div>
            ))}
            <div className="flex h-full gap-px sm:gap-0.5">
              {weeks.map((w) => (
                <div className="relative flex h-full flex-1 flex-col justify-end" key={w.week} title={`Semana del ${fmtDay(w.week, { day: 'numeric', month: 'short' })}: media de máximas ${fmtT(w.avgMax)}, máxima ${fmtT(w.max)}`}>
                  <div className={`rounded-t-sm ${barColour(w.avgMax)}`} style={{ height: `${Math.max(1, pct(w.avgMax))}%` }} />
                  <span className="absolute left-1/2 size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-slate-800" style={{ bottom: `${pct(w.max)}%` }} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="ml-10 mt-2 flex text-[11px] text-zinc-500">
          {weeks.map((w, i) => (
            <span className="relative flex-1" key={w.week}>
              {i % 8 === 0 && <span className="absolute left-0 whitespace-nowrap capitalize">{fmtDay(w.week, { month: 'short' })}</span>}
            </span>
          ))}
        </div>
        <p className="mt-8 text-xs text-zinc-600">Datos históricos: Open-Meteo. Temperatura del aire a 2 m (no sensación térmica).</p>
      </Card>
    </>
  );
}
