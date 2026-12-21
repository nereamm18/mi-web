import { cookies } from 'next/headers';

import { fmtDay, fmtN, Icon, LEVEL, LevelBadge, SiteSwitcher, WeatherDown } from '@/components/heat-ui';
import { LocationButton } from '@/components/location-button';
import { AppPage, Card } from '@/components/ui';
import { loadSites } from '@/lib/data';
import { RISK, weatherLabel, type RiskLevel as Level } from '@/lib/heat';

export const metadata = { title: 'Histórico' };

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
};

type PastDay = {
  date: string;
  max: number;
  min: number;
  apparentMax: number;
  code: number;
  uvMax: number;
  level: Level;
};

function convertTemp(c: number, unit: 'C' | 'F') {
  return unit === 'F' ? (c * 9) / 5 + 32 : c;
}

function fmtTemp(c: number, unit: 'C' | 'F') {
  const val = Math.round(convertTemp(c, unit) * 10) / 10;
  return `${fmtN(val)} °${unit}`;
}

function levelOf(apparent: number, caution: number, danger: number, extreme: number): Level {
  if (apparent >= extreme) return 'extremo';
  if (apparent >= danger) return 'alto';
  if (apparent >= caution) return 'moderado';
  return 'bajo';
}

async function fetchPastDays(
  lat: number,
  lon: number,
  caution: number,
  danger: number,
  extreme: number,
): Promise<{ past: PastDay[]; todayMax: number | null } | null> {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,uv_index_max` +
      `&past_days=7&forecast_days=1&timezone=auto`;
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const d = data?.daily;
    if (!d?.time?.length) return null;

    const all: PastDay[] = d.time.map((date: string, i: number) => {
      const apparentMax = Number(d.apparent_temperature_max?.[i] ?? 0);
      return {
        date,
        max: Number(d.temperature_2m_max?.[i] ?? 0),
        min: Number(d.temperature_2m_min?.[i] ?? 0),
        apparentMax,
        code: Number(d.weather_code?.[i] ?? 0),
        uvMax: Number(d.uv_index_max?.[i] ?? 0),
        level: levelOf(apparentMax, caution, danger, extreme),
      };
    });

    // Los primeros 7 son los días anteriores; el último es hoy
    const past = all.slice(0, 7).reverse();
    const todayMax = all.length > 7 ? all[7].max : null;
    return { past, todayMax };
  } catch {
    return null;
  }
}

export default async function Historico({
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

  const result = await fetchPastDays(
    site.latitude,
    site.longitude,
    site.thresholdCaution,
    site.thresholdDanger,
    site.thresholdExtreme,
  );

  const past = result?.past ?? [];
  const todayMax = result?.todayMax ?? null;

  const weekMax = past.length ? Math.max(...past.map((d) => d.max)) : 0;
  const weekMin = past.length ? Math.min(...past.map((d) => d.min)) : 0;
  const avgMax = past.length ? past.reduce((n, d) => n + d.max, 0) / past.length : 0;
  const alertDays = past.filter((d) => d.level !== 'bajo').length;
  const hottest = past.length
    ? past.reduce((best, curr) => (curr.apparentMax > best.apparentMax ? curr : best))
    : null;

  const diffToday = todayMax !== null && past.length ? todayMax - avgMax : null;
  const diffConverted =
    diffToday !== null ? Math.round((unit === 'F' ? (diffToday * 9) / 5 : diffToday) * 10) / 10 : null;

  return (
    <AppPage
      action={
        <div className="flex flex-wrap items-center gap-2">
          <LocationButton />
          {sites.length > 0 && selected && <SiteSwitcher path="/historico" selected={selected} sites={sites} />}
        </div>
      }
      description={`Últimos 7 días en ${site.name} (${site.place})`}
      title="Histórico de calor"
    >
      {!result || past.length === 0 ? (
        <WeatherDown />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card title="Máxima semanal">
              <p className="font-display text-3xl font-semibold tabular-nums">{fmtTemp(weekMax, unit)}</p>
              {hottest && (
                <p className="mt-1 text-xs capitalize text-zinc-600">
                  {fmtDay(hottest.date, { weekday: 'long', day: 'numeric', month: 'short' })}
                </p>
              )}
            </Card>
            <Card title="Mínima semanal">
              <p className="font-display text-3xl font-semibold tabular-nums">{fmtTemp(weekMin, unit)}</p>
              <p className="mt-1 text-xs text-zinc-600">En los últimos 7 días</p>
            </Card>
            <Card title="Días con alerta">
              <p className="font-display text-3xl font-semibold tabular-nums">
                {alertDays} <span className="text-base font-medium text-zinc-500">/ 7</span>
              </p>
              <p className="mt-1 text-xs text-zinc-600">Según tus umbrales actuales</p>
            </Card>
            <Card title="Comparativa con hoy">
              {diffConverted === null ? (
                <p className="text-sm text-zinc-600">Sin datos de hoy</p>
              ) : Math.abs(diffConverted) < 0.3 ? (
                <p className="text-sm font-medium text-zinc-800">Hoy similar a la media de la semana</p>
              ) : (
                <p className="text-sm font-medium text-zinc-800">
                  Hoy{' '}
                  <strong className={diffConverted > 0 ? 'text-orange-600' : 'text-emerald-700'}>
                    {diffConverted > 0 ? `+${fmtN(diffConverted)}` : fmtN(diffConverted)} °{unit}
                  </strong>{' '}
                  respecto a la media
                </p>
              )}
              <p className="mt-1 text-xs text-zinc-600">Media máx.: {fmtTemp(avgMax, unit)}</p>
            </Card>
          </div>

          <Card title="Últimos 7 días">
            {alertDays === 0 ? (
              <p className="mb-4 flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                <Icon className="size-5 shrink-0" d="M5 12l4 4 10-10" />
                En los últimos 7 días no se registraron alertas de calor en {site.name}.
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {past.map((d) => (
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

          <Card title="Detalle diario">
            <ul className="divide-y divide-orange-50 text-sm">
              {past.map((d) => (
                <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={d.date}>
                  <div>
                    <p className="font-medium capitalize">{fmtDay(d.date)}</p>
                    <p className="text-xs text-zinc-600">
                      {weatherLabel(d.code)} · máx. {fmtTemp(d.max, unit)} · mín. {fmtTemp(d.min, unit)} · ST máx. {fmtTemp(d.apparentMax, unit)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-zinc-600">{RISK[d.level].label}</span>
                    <LevelBadge level={d.level} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </AppPage>
  );
}
