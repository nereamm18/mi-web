import Link from 'next/link';

import { deleteSite, makePrimary } from '@/app/actions';
import { ConfirmButton } from '@/components/confirm-button';
import { fmtT, LEVEL, LevelBadge, worstOf } from '@/components/heat-ui';
import { SiteForm } from '@/components/site-form';
import { AppPage, Card, EmptyState } from '@/components/ui';
import { loadSites } from '@/lib/data';
import { getWeather, RISK } from '@/lib/heat';

export const metadata = { title: 'Ubicaciones' };

const small = 'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-brand/40';

export default async function Ubicaciones() {
  const { sites, crews } = await loadSites();
  const weather = sites.length ? await getWeather(sites) : [];
  const bySite = new Map((weather ?? []).map((w) => [w.site.id, w]));
  const rows = sites
    .map((s) => {
      const w = bySite.get(s.id);
      const sc = crews.filter((c) => c.alertConfigurationId === s.id);
      return {
        s,
        w,
        crews: sc.length,
        workers: sc.reduce((n, c) => n + c.workers, 0),
        workWorst: w ? worstOf(w.today.filter((h) => h.work).map((h) => h.level)) : null,
        weekMax: w ? Math.max(...w.days.map((d) => d.max)) : null,
      };
    })
    .sort((a, b) => {
      const r = (x: typeof a) => (x.workWorst ? RISK[x.workWorst].rank * 100 : 0) + (x.w ? RISK[x.w.now.level].rank * 10 + x.w.now.apparent / 100 : 0);
      return r(b) - r(a);
    });

  return (
    <AppPage description="Gestiona varias obras o centros de trabajo y compara su riesgo de calor." title="Ubicaciones">
      <Card title={`Comparativa de riesgo (${sites.length})`}>
        {sites.length === 0 ? (
          <EmptyState text="Añade tu primer centro de trabajo con el formulario de abajo." title="Aún no hay centros" />
        ) : (
          <>
            {!weather && <p className="mb-4 text-sm text-zinc-700">No se pudo cargar la previsión. Inténtalo de nuevo en unos minutos.</p>}
            <ul className="grid gap-4 md:grid-cols-2">
              {rows.map(({ s, w, crews: nc, workers, workWorst, weekMax }) => (
                <li className="relative overflow-hidden rounded-2xl border border-orange-100 bg-white p-5" key={s.id}>
                  <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${LEVEL[workWorst ?? 'bajo'].dot}`} />
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-display font-semibold">
                        {s.name}
                        {s.isPrimary && <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-white">Principal</span>}
                      </p>
                      <p className="break-words text-sm text-zinc-600">{s.place}</p>
                    </div>
                    {w && <LevelBadge level={w.now.level} long />}
                  </div>
                  {w && (
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                      <div><dt className="text-xs text-zinc-600">Ahora</dt><dd className="font-semibold tabular-nums">{fmtT(w.now.temp)}</dd></div>
                      <div><dt className="text-xs text-zinc-600">Sensación</dt><dd className="font-semibold tabular-nums">{fmtT(w.now.apparent)}</dd></div>
                      <div><dt className="text-xs text-zinc-600">Peor hoy (jornada)</dt><dd className={`font-semibold ${LEVEL[workWorst ?? 'bajo'].text}`}>{LEVEL[workWorst ?? 'bajo'].short}</dd></div>
                      <div><dt className="text-xs text-zinc-600">Máx. 7 días</dt><dd className="font-semibold tabular-nums">{weekMax !== null ? fmtT(weekMax) : '—'}</dd></div>
                    </dl>
                  )}
                  <p className="mt-3 text-xs text-zinc-600">
                    {nc} cuadrillas · {workers} trabajadores · jornada {s.workStart}–{s.workEnd}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-orange-50 pt-3">
                    <Link className={`${small} bg-orange-50 text-orange-800 hover:bg-orange-100`} href={`/configuracion?sitio=${s.id}`}>Configurar</Link>
                    <Link className={`${small} text-zinc-700 hover:bg-zinc-100`} href={`/?sitio=${s.id}`}>Ver panel</Link>
                    {!s.isPrimary && (
                      <>
                        <form action={makePrimary}>
                          <input name="id" type="hidden" value={s.id} />
                          <button className={`${small} text-zinc-700 hover:bg-zinc-100`} type="submit">Marcar como principal</button>
                        </form>
                        <form action={deleteSite}>
                          <input name="id" type="hidden" value={s.id} />
                          <ConfirmButton className={`${small} text-red-700 hover:bg-red-50`} message={`¿Eliminar «${s.name}»?`}>Eliminar</ConfirmButton>
                        </form>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      <Card title="Añadir centro de trabajo">
        <SiteForm submitLabel="Añadir centro" />
      </Card>
    </AppPage>
  );
}
