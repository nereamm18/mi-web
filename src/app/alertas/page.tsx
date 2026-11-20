import { fmtDay, fmtN, fmtT, hh, Icon, LEVEL, LevelBadge, Legend, NoSite, periodRange, SiteSwitcher, WeatherDown } from '@/components/heat-ui';
import { AppPage, Card } from '@/components/ui';
import { loadSites } from '@/lib/data';
import { getWeather, RISK, weatherLabel, type Hour } from '@/lib/heat';

export const metadata = { title: 'Alertas' };

export default async function Alertas({ searchParams }: { searchParams: Promise<{ sitio?: string }> }) {
  const { sitio } = await searchParams;
  const { sites, selected } = await loadSites(sitio);
  if (!selected)
    return (
      <AppPage title="Alertas de calor">
        <NoSite />
      </AppPage>
    );
  const w = (await getWeather([selected]))?.[0];
  const byDay = new Map<string, Hour[]>();
  for (const h of w?.hours ?? []) byDay.set(h.date, [...(byDay.get(h.date) ?? []), h]);

  return (
    <AppPage
      action={<SiteSwitcher path="/alertas" selected={selected} sites={sites} />}
      description={`Previsión hora a hora para ${selected.name} (${selected.place}) · horario laboral ${selected.workStart}–${selected.workEnd}`}
      title="Alertas de calor"
    >
      {!w ? (
        <WeatherDown />
      ) : (
        <>
          <Card title="Previsión de 7 días">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {w.days.map((d) => (
                <div className={`relative overflow-hidden rounded-2xl border border-orange-100 bg-white p-4`} key={d.date}>
                  <span aria-hidden className={`absolute inset-x-0 top-0 h-1.5 ${LEVEL[d.level].dot}`} />
                  <p className="text-sm font-semibold capitalize">{fmtDay(d.date, { weekday: 'long' })}</p>
                  <p className="text-xs text-zinc-600">{fmtDay(d.date, { day: 'numeric', month: 'short' })}</p>
                  <p className="mt-3 font-display text-2xl font-semibold tabular-nums">
                    {Math.round(d.max)}° <span className="text-base font-medium text-zinc-500">/ {Math.round(d.min)}°</span>
                  </p>
                  <p className="mt-1 text-xs text-zinc-600">{weatherLabel(d.code)}</p>
                  <dl className="mt-3 grid gap-0.5 text-xs text-zinc-700">
                    <div className="flex justify-between gap-2"><dt>Sensación máx.</dt><dd className="font-semibold tabular-nums">{Math.round(d.apparentMax)}°</dd></div>
                    <div className="flex justify-between gap-2"><dt>UV máx.</dt><dd className="font-semibold tabular-nums">{fmtN(d.uvMax)}</dd></div>
                  </dl>
                  <div className="mt-3"><LevelBadge level={d.level} /></div>
                </div>
              ))}
            </div>
          </Card>

          <Card title={`Próximos periodos de calor (${w.periods.length})`}>
            {w.periods.length === 0 ? (
              <p className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                <Icon className="size-5 shrink-0" d="M5 12l4 4 10-10" />
                No se prevén periodos de calor de riesgo en los próximos 7 días. Sensación térmica por debajo de {fmtT(selected.thresholdCaution)}.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {w.periods.map((p) => (
                  <li className={`flex items-start gap-4 rounded-2xl p-4 ring-1 ring-inset ${LEVEL[p.level].soft}`} key={p.start}>
                    <span className={`grid size-12 shrink-0 place-items-center rounded-xl font-display text-lg font-semibold ${LEVEL[p.level].cell}`}>
                      {Math.round(p.peak)}°
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold capitalize">{fmtDay(p.date)}</p>
                      <p className="text-sm">
                        {periodRange(p.start, p.end)} · {p.hours} h · pico de sensación {fmtT(p.peak)}
                      </p>
                      <p className="mt-1 text-sm font-semibold">{RISK[p.level].label}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card action={<Legend />} title="Hora a hora">
            <div className="grid gap-3">
              {[...byDay.entries()].map(([date, hours]) => (
                <details className="group rounded-2xl border border-orange-100 bg-orange-50/40" key={date} open={date === [...byDay.keys()][0]}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                    <span className="font-display text-sm font-semibold capitalize">{fmtDay(date)}</span>
                    <span className="flex items-center gap-3 text-xs text-zinc-600">
                      <span>máx. ST <span className="font-semibold text-zinc-900">{Math.round(Math.max(...hours.map((h) => h.apparent)))}°</span></span>
                      <span className="text-brand transition-transform group-open:rotate-180">▾</span>
                    </span>
                  </summary>
                  <div className="grid grid-cols-3 gap-1.5 px-4 pb-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                    {hours.map((h) => (
                      <div
                        className={`rounded-xl border bg-white p-2 text-center text-xs ${h.work ? 'border-slate-800 border-2' : 'border-orange-100'}`}
                        key={h.time}
                        title={RISK[h.level].label}
                      >
                        <p className="font-semibold">{hh(h.hour)}</p>
                        <p className={`mt-1.5 rounded-md py-1 font-display text-sm font-semibold tabular-nums ${LEVEL[h.level].cell}`}>
                          {Math.round(h.temp)}°
                        </p>
                        <p className="mt-1.5 text-zinc-600">ST <span className="font-semibold text-zinc-900">{Math.round(h.apparent)}°</span></p>
                        <p className="text-zinc-600">{Math.round(h.humidity)} %</p>
                        <p className="text-zinc-600">UV {fmtN(h.uv)}</p>
                      </div>
                    ))}
                  </div>
                </details>
              ))}
            </div>
            <p className="mt-4 text-xs text-zinc-600">ST = sensación térmica. Las horas con borde oscuro están dentro del horario laboral.</p>
          </Card>
        </>
      )}
    </AppPage>
  );
}
