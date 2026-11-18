import { deleteCrew } from '@/app/actions';
import { ConfirmButton } from '@/components/confirm-button';
import { CrewForm } from '@/components/crew-form';
import { hh, LEVEL, LevelBadge, Legend, NoSite, WeatherDown } from '@/components/heat-ui';
import { AppPage, Card, EmptyState } from '@/components/ui';
import { loadSites } from '@/lib/data';
import { crewExposure, getWeather, inShift, RISK } from '@/lib/heat';

export const metadata = { title: 'Trabajadores' };

export default async function Trabajadores() {
  const { sites, crews } = await loadSites();
  if (!sites.length)
    return (
      <AppPage title="Trabajadores">
        <NoSite />
      </AppPage>
    );
  const weather = crews.length ? await getWeather(sites) : [];
  const bySite = new Map((weather ?? []).map((w) => [w.site.id, w]));
  const siteName = new Map(sites.map((s) => [s.id, s.name]));
  const totalWorkers = crews.reduce((n, c) => n + c.workers, 0);

  // hours shown: 06–22 widened to cover every shift
  let from = 6;
  let to = 22;
  for (const c of crews) {
    from = Math.min(from, Number(c.shiftStart.slice(0, 2)));
    to = Math.max(to, Math.min(23, Number(c.shiftEnd.slice(0, 2))));
  }
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const exposedAt = (h: number) =>
    crews.reduce((n, c) => {
      const w = bySite.get(c.alertConfigurationId);
      const cell = w?.today.find((x) => x.hour === h);
      return cell && inShift(h, c.shiftStart, c.shiftEnd) && cell.level !== 'bajo' ? n + c.workers : n;
    }, 0);

  return (
    <AppPage description={`${crews.length} cuadrillas · ${totalWorkers} trabajadores registrados`} title="Trabajadores">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1" title="Nueva cuadrilla">
          <CrewForm sites={sites.map((s) => ({ id: s.id, name: s.name }))} />
        </Card>
        <Card className="lg:col-span-2" title={`Cuadrillas (${crews.length})`}>
          {crews.length === 0 ? (
            <EmptyState text="Registra tus equipos con su horario y centro para ver quién está expuesto al calor en cada franja." title="Aún no hay cuadrillas" />
          ) : (
            <div className="-mx-4 -my-4 sm:-mx-6 sm:-my-6">
              <table className="w-full text-left text-sm">
                <thead className="bg-orange-50/60 text-xs font-medium uppercase tracking-wide text-zinc-600">
                  <tr>
                    <th className="px-3 py-2.5 sm:px-4">Cuadrilla</th>
                    <th className="hidden px-3 py-2.5 sm:table-cell sm:px-4">Centro</th>
                    <th className="hidden px-3 py-2.5 sm:table-cell sm:px-4">Turno</th>
                    <th className="hidden px-3 py-2.5 text-right sm:table-cell sm:px-4">Trab.</th>
                    <th className="hidden px-3 py-2.5 md:table-cell md:px-4">Hoy</th>
                    <th className="px-3 py-2.5 text-right sm:px-4"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-orange-50">
                  {crews.map((c) => {
                    const w = bySite.get(c.alertConfigurationId);
                    const e = w ? crewExposure(c, w) : null;
                    return (
                      <tr className="hover:bg-orange-50/40" key={c.id}>
                        <td className="px-3 py-3 sm:px-4">
                          <p className="font-medium">{c.name}</p>
                          <p className="break-words text-xs text-zinc-600">
                            {[c.leader && `Encargado: ${c.leader}`, c.activity].filter(Boolean).join(' · ')}
                          </p>
                          <p className="break-words text-xs text-zinc-600 sm:hidden">
                            {siteName.get(c.alertConfigurationId)} · {c.shiftStart}–{c.shiftEnd} · {c.workers} trab.
                          </p>
                          {e && <span className="mt-1 inline-block md:hidden"><LevelBadge level={e.worst} /></span>}
                        </td>
                        <td className="hidden px-3 py-3 sm:table-cell sm:px-4">{siteName.get(c.alertConfigurationId)}</td>
                        <td className="hidden whitespace-nowrap px-3 py-3 tabular-nums sm:table-cell sm:px-4">{c.shiftStart}–{c.shiftEnd}</td>
                        <td className="hidden px-3 py-3 text-right tabular-nums sm:table-cell sm:px-4">{c.workers}</td>
                        <td className="hidden px-3 py-3 md:table-cell md:px-4">{e ? <LevelBadge level={e.worst} /> : '—'}</td>
                        <td className="px-3 py-3 text-right sm:px-4">
                          <form action={deleteCrew}>
                            <input name="id" type="hidden" value={c.id} />
                            <ConfirmButton className="rounded-lg px-2 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50" message={`¿Eliminar la cuadrilla «${c.name}»?`}>
                              Eliminar
                            </ConfirmButton>
                          </form>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {crews.length > 0 && (
        <Card action={<Legend />} title="Exposición por franja horaria (hoy)">
          {!weather ? (
            <WeatherDown />
          ) : (
            <>
              <div className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
                <table className="border-separate border-spacing-1 text-xs">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 min-w-32 bg-white pr-2 text-left font-medium text-zinc-600">Cuadrilla</th>
                      {hours.map((h) => (
                        <th className="w-9 min-w-9 font-medium tabular-nums text-zinc-600" key={h}>{String(h).padStart(2, '0')}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {crews.map((c) => {
                      const w = bySite.get(c.alertConfigurationId);
                      return (
                        <tr key={c.id}>
                          <th className="sticky left-0 z-10 max-w-40 truncate bg-white pr-2 text-left font-medium" scope="row">
                            {c.name}
                            <span className="block font-normal text-zinc-600">{c.workers} trab.</span>
                          </th>
                          {hours.map((h) => {
                            const cell = w?.today.find((x) => x.hour === h);
                            const on = inShift(h, c.shiftStart, c.shiftEnd);
                            return (
                              <td
                                className={`h-9 rounded-md text-center tabular-nums ${on && cell ? LEVEL[cell.level].cell : 'bg-zinc-50'}`}
                                key={h}
                                title={on && cell ? `${hh(h)} · sensación ${Math.round(cell.apparent)} °C · ${RISK[cell.level].label}` : 'Fuera de turno'}
                              >
                                {on && cell ? `${Math.round(cell.apparent)}°` : ''}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                    <tr>
                      <th className="sticky left-0 z-10 bg-white pr-2 pt-2 text-left font-semibold" scope="row">Expuestos</th>
                      {hours.map((h) => {
                        const n = exposedAt(h);
                        return (
                          <td className={`pt-2 text-center font-semibold tabular-nums ${n ? 'text-orange-700' : 'text-zinc-500'}`} key={h} title={`${n} trabajadores expuestos a las ${hh(h)}`}>
                            {n}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-sm text-zinc-700">
                La fila «Expuestos» suma los trabajadores en turno en horas de riesgo moderado o superior. Celdas en gris: fuera de turno.
              </p>
            </>
          )}
        </Card>
      )}
    </AppPage>
  );
}
