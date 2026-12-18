import Link from 'next/link';

import { fmtDay, fmtN, fmtT, hh, Icon, LEVEL, LEVELS, LevelBadge, Legend, periodRange, SiteSwitcher, WeatherDown, worstOf } from '@/components/heat-ui';
import { LocationButton } from '@/components/location-button';
import { AppPage, Card } from '@/components/ui';
import { loadSites } from '@/lib/data';
import { crewExposure, getWeather, RISK, weatherLabel } from '@/lib/heat';

export const metadata = { title: 'Panel' };

const DEFAULT_MADRID = {
  id: 'default-madrid',
  name: 'Madrid',
  place: 'España',
  latitude: 40.4168,
  longitude: -3.7038,
  thresholdCaution: 27,
  thresholdDanger: 32,
  thresholdExtreme: 40,
  workStart: '00:00',
  workEnd: '23:59',
  isPrimary: true,
  createdAt: new Date(0),
  updatedAt: new Date(0),
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ sitio?: string; lat?: string; lon?: string; nombre?: string }>;
}) {
  const { sitio, lat, lon, nombre } = await searchParams;
  const { sites, crews, selected } = await loadSites(sitio);

  const parsedLat = lat ? Number(lat) : NaN;
  const parsedLon = lon ? Number(lon) : NaN;
  const hasCoords = Number.isFinite(parsedLat) && Number.isFinite(parsedLon);

  const isCustomOrDefault = hasCoords || !selected;

  const site = hasCoords
    ? {
        ...DEFAULT_MADRID,
        id: 'geo-current',
        name: nombre?.trim() || 'Tu ubicación',
        place: `${parsedLat.toFixed(2)}, ${parsedLon.toFixed(2)}`,
        latitude: parsedLat,
        longitude: parsedLon,
      }
    : (selected ?? DEFAULT_MADRID);

  const weather = await getWeather([site]);
  const w = weather?.[0];
  const today = w?.today ?? [];
  const todayDate = today[0]?.date;
  const isFullDay = site.workStart === '00:00' && site.workEnd === '23:59';
  const activeHours = isFullDay ? today : today.filter((h) => h.work);
  const riskyHours = activeHours.filter((h) => h.level !== 'bajo');
  const todayPeriods = (w?.periods ?? []).filter((p) => p.date === todayDate);

  const siteCrews = isCustomOrDefault ? [] : crews.filter((c) => c.alertConfigurationId === site.id);
  const exposed = w ? siteCrews.map((c) => ({ c, e: crewExposure(c, w) })).filter((x) => x.e.risky.length) : [];
  const exposedWorkers = exposed.reduce((n, x) => n + x.c.workers, 0);
  const lvl = w?.now.level ?? 'bajo';
  const workWorst = worstOf(activeHours.map((h) => h.level));
  const thresholds = { bajo: null, moderado: site.thresholdCaution, alto: site.thresholdDanger, extremo: site.thresholdExtreme } as const;

  return (
    <AppPage
      action={
        <div className="flex flex-wrap items-center gap-2">
          <LocationButton />
          {sites.length > 0 && selected && <SiteSwitcher path="/" selected={selected} sites={sites} />}
        </div>
      }
      description={`${site.name} · ${site.place}`}
      title="Panel de calor"
    >
      {!w ? (
        <WeatherDown />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Current conditions: the big card, coloured by the current level */}
            <section className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${LEVEL[lvl].hero} p-6 text-white shadow-xl shadow-orange-900/10 sm:p-8 lg:col-span-3`}>
              <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10" />
              <div aria-hidden className="absolute -right-4 -top-4 size-32 rounded-full bg-white/10" />
              <div className="relative">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-white/85">Ahora en {site.name}</p>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">{RISK[lvl].label}</span>
                </div>
                <p className="mt-4 font-display text-7xl font-semibold tracking-tight tabular-nums sm:text-8xl">
                  {fmtN(Math.round(w.now.temp * 10) / 10)}
                  <span className="align-top text-3xl sm:text-4xl"> °C</span>
                </p>
                <p className="mt-1 text-lg text-white/90">
                  {weatherLabel(w.now.code)} · sensación térmica <strong>{fmtT(w.now.apparent)}</strong>
                </p>
                <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-white/20 pt-5 text-sm">
                  <div>
                    <dt className="text-white/75">Humedad</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums">{Math.round(w.now.humidity)} %</dd>
                  </div>
                  <div>
                    <dt className="text-white/75">Viento</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums">{Math.round(w.now.wind)} km/h</dd>
                  </div>
                  <div>
                    <dt className="text-white/75">Índice UV</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums">{fmtN(w.now.uv)}</dd>
                  </div>
                </dl>
                <p className="mt-5 text-xs text-white/75">
                  {site.place} · actualizado a las {w.now.time.slice(11, 16)}
                </p>
              </div>
            </section>

            <Card className="lg:col-span-2" title="Qué hacer ahora">
              <p className={`font-semibold ${LEVEL[lvl].text}`}>{RISK[lvl].advice}</p>
              <ul className="mt-4 grid gap-3">
                {RISK[lvl].measures.map((m) => (
                  <li className="flex gap-3 text-sm leading-6 text-zinc-700" key={m}>
                    <span className={`mt-2 size-2 shrink-0 rounded-full ${LEVEL[lvl].dot}`} />
                    {m}
                  </li>
                ))}
              </ul>
              <Link className="mt-5 inline-flex text-sm font-semibold text-brand hover:underline" href="/prevencion">
                Guía completa de prevención →
              </Link>
            </Card>
          </div>

          <Card
            action={
              <span className="text-sm text-zinc-600">
                {isFullDay ? 'Todo el día (24 h)' : `Horario ${site.workStart}–${site.workEnd}`}
              </span>
            }
            title="Alertas de hoy"
          >
            {riskyHours.length === 0 ? (
              <p className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                <Icon className="size-5 shrink-0" d="M5 12l4 4 10-10" />
                {isFullDay
                  ? 'Hoy no hay franjas de riesgo por calor.'
                  : 'Hoy no hay franjas de riesgo en tu horario laboral.'}
              </p>
            ) : (
              <p className={`rounded-xl px-4 py-3 text-sm font-semibold ring-1 ring-inset ${LEVEL[workWorst].soft}`}>
                {riskyHours.length} {riskyHours.length === 1 ? 'hora' : 'horas'} de riesgo{' '}
                {isFullDay ? 'hoy' : 'en tu horario laboral'} · máximo: {RISK[workWorst].label.toLowerCase()}
              </p>
            )}
            <div className="mt-5 grid grid-cols-8 gap-1 sm:grid-cols-12 lg:grid-cols-24">
              {today.map((h) => (
                <div
                  className={`flex flex-col items-center rounded-lg py-1.5 text-[11px] leading-4 ${LEVEL[h.level].cell} ${isFullDay || h.work ? 'ring-1 ring-slate-800/30' : 'opacity-60'}`}
                  key={h.time}
                  title={`${hh(h.hour)} · ${fmtT(h.temp)} · sensación ${fmtT(h.apparent)} · ${RISK[h.level].label}`}
                >
                  <span className="font-semibold">{String(h.hour).padStart(2, '0')}</span>
                  <span className="tabular-nums">{Math.round(h.apparent)}°</span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Legend />
            </div>
            {todayPeriods.length > 0 && (
              <ul className="mt-5 divide-y divide-orange-50 border-t border-orange-50">
                {todayPeriods.map((p) => (
                  <li className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm" key={p.start}>
                    <span className="font-medium">
                      {periodRange(p.start, p.end)} · pico {fmtT(p.peak)}
                    </span>
                    <LevelBadge level={p.level} long />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className={`grid gap-6 ${siteCrews.length > 0 ? 'lg:grid-cols-2' : ''}`}>
            <Card title="Niveles de riesgo">
              <ul className="grid gap-2">
                {LEVELS.map((l) => (
                  <li className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-inset ${LEVEL[l].soft}`} key={l}>
                    <span className={`size-8 shrink-0 rounded-lg ${LEVEL[l].cell}`} />
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold">{LEVEL[l].short}</p>
                      <p className="opacity-90">
                        {l === 'bajo'
                          ? `Por debajo de ${fmtT(site.thresholdCaution)} de sensación térmica`
                          : `Desde ${fmtT(thresholds[l]!)} de sensación térmica`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>

            {siteCrews.length > 0 && (
              <Card
                action={
                  <Link className="text-sm font-semibold text-brand hover:underline" href="/trabajadores">
                    Ver equipos
                  </Link>
                }
                title="Equipos expuestos hoy"
              >
                {exposed.length === 0 ? (
                  <p className="text-sm text-zinc-700">
                    Ninguna de las {siteCrews.length} cuadrillas de este centro tiene horas de riesgo en su turno de hoy.
                  </p>
                ) : (
                  <>
                    <p className="font-display text-3xl font-semibold tabular-nums">
                      {exposedWorkers} <span className="text-base font-medium text-zinc-600">trabajadores expuestos</span>
                    </p>
                    <ul className="mt-4 divide-y divide-orange-50">
                      {exposed.map(({ c, e }) => (
                        <li className="flex items-center justify-between gap-3 py-2.5 text-sm" key={c.id}>
                          <span className="min-w-0 break-words">
                            <span className="font-medium">{c.name}</span>
                            <span className="block text-xs text-zinc-600">
                              {c.workers} trab. · {e.risky.length} h de riesgo
                            </span>
                          </span>
                          <LevelBadge level={e.worst} />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </Card>
            )}
          </div>

          <Card
            action={
              !isCustomOrDefault ? (
                <Link className="text-sm font-semibold text-brand hover:underline" href={`/alertas?sitio=${site.id}`}>
                  Hora a hora
                </Link>
              ) : undefined
            }
            title="Próximos 7 días"
          >
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {w.days.map((d) => (
                <div className="rounded-xl bg-orange-50/60 p-2 text-center" key={d.date}>
                  <p className="text-xs font-semibold capitalize text-zinc-700">{fmtDay(d.date, { weekday: 'short', day: 'numeric' })}</p>
                  <p className="mt-1 font-display text-lg font-semibold tabular-nums">{Math.round(d.max)}°</p>
                  <p className="text-xs tabular-nums text-zinc-600">{Math.round(d.min)}°</p>
                  <span className={`mx-auto mt-2 block h-1.5 w-8 rounded-full ${LEVEL[d.level].dot}`} title={RISK[d.level].label} />
                </div>
              ))}
            </div>
          </Card>

          <Link
            className="flex items-center justify-between gap-4 rounded-2xl bg-slate-800 px-5 py-4 text-sm font-medium text-white transition-colors hover:bg-slate-700"
            href={isCustomOrDefault ? '/ubicaciones' : `/configuracion?sitio=${site.id}`}
          >
            <span>
              {isCustomOrDefault
                ? '¿Gestionas una empresa o centro de trabajo? Añade tu ubicación para personalizar horarios y alertas'
                : 'Ve a Configuración para personalizar los datos de tu centro de trabajo'}
            </span>
            <span className="text-accent">→</span>
          </Link>
        </>
      )}
    </AppPage>
  );
}
