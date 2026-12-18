import { cookies } from 'next/headers';

import { fmtDay, fmtN, Icon, LEVEL, LevelBadge, periodRange, SiteSwitcher, WeatherDown } from '@/components/heat-ui';
import { HourlyAlerts } from '@/components/hourly-alerts';
import { LocationButton } from '@/components/location-button';
import { AppPage, Card } from '@/components/ui';
import { loadSites } from '@/lib/data';
import { getWeather, RISK, weatherLabel, type Hour } from '@/lib/heat';

export const metadata = { title: 'Alertas' };

const CITIES: Record<string, { lat: number; lon: number }> = {
  Madrid: { lat: 40.4168, lon: -3.7038 },
  Granada: { lat: 37.1773, lon: -3.5986 },
  Sevilla: { lat: 37.3891, lon: -5.9845 },
  Barcelona: { lat: 41.3874, lon: 2.1686 },
  Valencia: { lat: 39.4699, lon: -0.3763 },
  Málaga: { lat: 36.7213, lon: -4.4214 },
  Bilbao: { lat: 43.263, lon: -2.935 },
};

const SENSITIVITY_THRESHOLDS = {
  estandar: { thresholdCaution: 27, thresholdDanger: 32, thresholdExtreme: 40 },
  vulnerable: { thresholdCaution: 25, thresholdDanger: 30, thresholdExtreme: 37 },
  intenso: { thresholdCaution: 24, thresholdDanger: 29, thresholdExtreme: 35 },
} as const;

type UserPrefs = {
  city?: string;
  sensitivity?: keyof typeof SENSITIVITY_THRESHOLDS;
  unit?: 'C' | 'F';
  limitSchedule?: boolean;
  scheduleStart?: string;
  scheduleEnd?: string;
};

function convertTemp(c: number, unit: 'C' | 'F') {
  return unit === 'F' ? (c * 9) / 5 + 32 : c;
}

function fmtTemp(c: number, unit: 'C' | 'F') {
  const val = Math.round(convertTemp(c, unit) * 10) / 10;
  return `${fmtN(val)} °${unit}`;
}

export default async function Alertas({
  searchParams,
}: {
  searchParams: Promise<{ sitio?: string; lat?: string; lon?: string; nombre?: string }>;
}) {
  const { sitio, lat, lon, nombre } = await searchParams;
  const cookieStore = await cookies();

  let prefs: UserPrefs = {};
  try {
    const raw = cookieStore.get('heatwave_prefs_v1')?.value;
    if (raw) prefs = JSON.parse(decodeURIComponent(raw));
  } catch {
    prefs = {};
  }

  const unit: 'C' | 'F' = prefs.unit === 'F' ? 'F' : 'C';
  const cityName = prefs.city && CITIES[prefs.city] ? prefs.city : 'Madrid';
  const cityCoords = CITIES[cityName];
  const sensThresholds = SENSITIVITY_THRESHOLDS[prefs.sensitivity ?? 'estandar'] ?? SENSITIVITY_THRESHOLDS.estandar;

  const defaultSite = {
    id: 'default-city',
    name: cityName,
    place: 'España',
    latitude: cityCoords.lat,
    longitude: cityCoords.lon,
    ...sensThresholds,
    workStart: prefs.limitSchedule && prefs.scheduleStart ? prefs.scheduleStart : '00:00',
    workEnd: prefs.limitSchedule && prefs.scheduleEnd ? prefs.scheduleEnd : '23:59',
    isPrimary: true,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  };

  const { sites, selected } = await loadSites(sitio);

  const parsedLat = lat ? Number(lat) : NaN;
  const parsedLon = lon ? Number(lon) : NaN;
  const hasCoords = Number.isFinite(parsedLat) && Number.isFinite(parsedLon);

  const site = hasCoords
    ? {
        ...defaultSite,
        id: 'geo-current',
        name: nombre?.trim() || 'Tu ubicación',
        place: `${parsedLat.toFixed(2)}, ${parsedLon.toFixed(2)}`,
        latitude: parsedLat,
        longitude: parsedLon,
      }
    : (selected ?? defaultSite);

  const isFullDay = site.workStart === '00:00' && site.workEnd === '23:59';
  const w = (await getWeather([site]))?.[0];

  const byDay = new Map<string, Hour[]>();
  for (const h of w?.hours ?? []) byDay.set(h.date, [...(byDay.get(h.date) ?? []), h]);

  const todayDate = w?.today?.[0]?.date;
  const todayPeriods = (w?.periods ?? []).filter((p) => p.date === todayDate);
  const worstToday = todayPeriods.length
    ? todayPeriods.reduce((best, curr) => (curr.peak > best.peak ? curr : best))
    : null;

  return (
    <AppPage
      action={
        <div className="flex flex-wrap items-center gap-2">
          <LocationButton />
          {sites.length > 0 && selected && <SiteSwitcher path="/alertas" selected={selected} sites={sites} />}
        </div>
      }
      description={`Previsión hora a hora para ${site.name} (${site.place}) · ${isFullDay ? 'Todo el día (24 h)' : `franja ${site.workStart}–${site.workEnd}`}`}
      title="Alertas de calor"
    >
      {!w ? (
        <WeatherDown />
      ) : (
        <>
          <Card title="Peor franja de hoy">
            {!worstToday ? (
              <p className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                <Icon className="size-5 shrink-0" d="M5 12l4 4 10-10" />
                Hoy no hay franjas de riesgo por calor en {site.name}. Sensación térmica por debajo de {fmtTemp(site.thresholdCaution, unit)}.
              </p>
            ) : (
              <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 ring-1 ring-inset ${LEVEL[worstToday.level].soft}`}>
                <div>
                  <p className="text-sm font-semibold">
                    {periodRange(worstToday.start, worstToday.end)} · {worstToday.hours}{' '}
                    {worstToday.hours === 1 ? 'hora' : 'horas'} de riesgo
                  </p>
                  <p className="mt-0.5 text-sm">
                    Pico de sensación térmica: <strong>{fmtTemp(worstToday.peak, unit)}</strong>
                  </p>
                </div>
                <LevelBadge level={worstToday.level} long />
              </div>
            )}
          </Card>

          <Card title="Previsión de 7 días">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {w.days.map((d) => (
                <div className="relative overflow-hidden rounded-2xl border border-orange-100 bg-white p-4" key={d.date}>
                  <span aria-hidden className={`absolute inset-x-0 top-0 h-1.5 ${LEVEL[d.level].dot}`} />
                  <p className="text-sm font-semibold capitalize">{fmtDay(d.date, { weekday: 'long' })}</p>
                  <p className="text-xs text-zinc-600">{fmtDay(d.date, { day: 'numeric', month: 'short' })}</p>
                  <p className="mt-3 font-display text-2xl font-semibold tabular-nums">
                    {Math.round(convertTemp(d.max, unit))}°{' '}
                    <span className="text-base font-medium text-zinc-500">/ {Math.round(convertTemp(d.min, unit))}°</span>
                  </p>
                  <p className="mt-1 text-xs text-zinc-600">{weatherLabel(d.code)}</p>
                  <dl className="mt-3 grid gap-0.5 text-xs text-zinc-700">
                    <div className="flex justify-between gap-2">
                      <dt>Sensación máx.</dt>
                      <dd className="font-semibold tabular-nums">{Math.round(convertTemp(d.apparentMax, unit))}°{unit}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>UV máx.</dt>
                      <dd className="font-semibold tabular-nums">{fmtN(d.uvMax)}</dd>
                    </div>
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
                No se prevén periodos de calor de riesgo en los próximos 7 días. Sensación térmica por debajo de {fmtTemp(site.thresholdCaution, unit)}.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {w.periods.map((p) => (
                  <li className={`flex items-start gap-4 rounded-2xl p-4 ring-1 ring-inset ${LEVEL[p.level].soft}`} key={p.start}>
                    <span className={`grid size-12 shrink-0 place-items-center rounded-xl font-display text-lg font-semibold ${LEVEL[p.level].cell}`}>
                      {Math.round(convertTemp(p.peak, unit))}°
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold capitalize">{fmtDay(p.date)}</p>
                      <p className="text-sm">
                        {periodRange(p.start, p.end)} · {p.hours} h · pico de sensación {fmtTemp(p.peak, unit)}
                      </p>
                      <p className="mt-1 text-sm font-semibold">{RISK[p.level].label}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <HourlyAlerts days={[...byDay.entries()]} isFullDay={isFullDay} unit={unit} />
        </>
      )}
    </AppPage>
  );
}
