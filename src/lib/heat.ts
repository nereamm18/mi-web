// Weather and heat-risk data from Open-Meteo (free, no key): current conditions, 7-day hourly forecast, weekly history.
import type { alertConfigurations, crews } from '@/db/schema';

export type Site = typeof alertConfigurations.$inferSelect;
export type Crew = typeof crews.$inferSelect;
export type RiskLevel = 'bajo' | 'moderado' | 'alto' | 'extremo';

export const RISK: Record<
  RiskLevel,
  { label: string; rank: number; advice: string; measures: string[] }
> = {
  bajo: {
    label: 'Riesgo bajo',
    rank: 0,
    advice: 'Condiciones normales. Mantén la hidratación habitual.',
    measures: ['Bebe agua con regularidad', 'Usa ropa ligera y transpirable'],
  },
  moderado: {
    label: 'Riesgo moderado',
    rank: 1,
    advice: 'Precaución: el calor empieza a ser un riesgo en trabajos al aire libre.',
    measures: [
      'Bebe un vaso de agua cada 15–20 minutos, aunque no tengas sed',
      'Haz pausas cortas a la sombra cada hora',
      'Protégete del sol: gorra, crema y ropa clara',
    ],
  },
  alto: {
    label: 'Riesgo alto',
    rank: 2,
    advice: 'Peligro: reduce el esfuerzo físico y aumenta las pausas a la sombra.',
    measures: [
      'Pausas de 10–15 minutos a la sombra cada hora',
      'Pasa las tareas más pesadas a primera hora de la mañana',
      'Trabaja por parejas y vigila síntomas en los compañeros',
      'Ten agua fresca y sales minerales al alcance',
    ],
  },
  extremo: {
    label: 'Riesgo extremo',
    rank: 3,
    advice: 'Peligro extremo: suspende o aplaza los trabajos pesados al aire libre.',
    measures: [
      'Suspende las tareas físicas intensas al sol',
      'Reorganiza el turno a las horas de menos calor',
      'Vigilancia continua de los trabajadores y plan de emergencia activo',
      'Ante mareo, confusión o piel caliente y seca, llama al 112',
    ],
  },
};

export function riskLevel(apparent: number, site: Site): RiskLevel {
  if (apparent >= site.thresholdExtreme) return 'extremo';
  if (apparent >= site.thresholdDanger) return 'alto';
  if (apparent >= site.thresholdCaution) return 'moderado';
  return 'bajo';
}

const CODES: Record<number, string> = {
  0: 'Despejado', 1: 'Mayormente despejado', 2: 'Parcialmente nuboso', 3: 'Cubierto', 45: 'Niebla', 48: 'Niebla helada',
  51: 'Llovizna débil', 53: 'Llovizna', 55: 'Llovizna intensa', 61: 'Lluvia débil', 63: 'Lluvia', 65: 'Lluvia intensa',
  71: 'Nieve débil', 73: 'Nieve', 75: 'Nieve intensa', 80: 'Chubascos', 81: 'Chubascos fuertes', 82: 'Chubascos muy fuertes',
  95: 'Tormenta', 96: 'Tormenta con granizo', 99: 'Tormenta fuerte con granizo',
};
export const weatherLabel = (code: number) => CODES[code] ?? 'Variable';

/** 'HH:MM' → minutes since midnight. */
const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};
/** Whether the hour starting at `hour` (0–23) overlaps the shift 'HH:MM'–'HH:MM'. */
export function inShift(hour: number, start: string, end: string) {
  const s = minutes(start);
  const e = minutes(end);
  const a = hour * 60;
  return a < e && a + 60 > s;
}

export type Hour = {
  time: string; // local 'YYYY-MM-DDTHH:00'
  date: string;
  hour: number;
  temp: number;
  apparent: number;
  humidity: number;
  uv: number;
  code: number;
  level: RiskLevel;
  work: boolean; // inside the site's work hours
};
export type Day = {
  date: string;
  max: number;
  min: number;
  apparentMax: number;
  uvMax: number;
  code: number;
  level: RiskLevel;
};
export type Period = { date: string; start: string; end: string; peak: number; level: RiskLevel; hours: number };
export type Weather = {
  site: Site;
  now: { time: string; temp: number; apparent: number; humidity: number; wind: number; uv: number; code: number; level: RiskLevel };
  hours: Hour[]; // from the current hour to the end of the 7th day
  today: Hour[]; // every hour of today
  days: Day[];
  periods: Period[]; // consecutive hours at moderate risk or worse, next 7 days
};

type Raw = {
  current: Record<string, number | string>;
  hourly: Record<string, (number | string)[]>;
  daily: Record<string, (number | string)[]>;
};

/** One request for every site (Open-Meteo takes comma-separated coordinates). `null` when the service fails. */
export async function getWeather(sites: Site[]): Promise<Weather[] | null> {
  if (!sites.length) return [];
  const url =
    'https://api.open-meteo.com/v1/forecast?' +
    new URLSearchParams({
      latitude: sites.map((s) => s.latitude).join(','),
      longitude: sites.map((s) => s.longitude).join(','),
      current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,uv_index,weather_code',
      hourly: 'temperature_2m,apparent_temperature,relative_humidity_2m,uv_index,weather_code',
      daily: 'temperature_2m_max,temperature_2m_min,apparent_temperature_max,uv_index_max,weather_code',
      timezone: 'auto',
      forecast_days: '7',
    });
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`open-meteo ${res.status}`);
    const json = (await res.json()) as Raw | Raw[];
    const list = Array.isArray(json) ? json : [json];
    return list.map((raw, i) => shape(raw, sites[i]));
  } catch (err) {
    console.error('weather: forecast failed', err);
    return null;
  }
}

const n = (v: unknown) => Math.round(Number(v ?? 0) * 10) / 10;

function shape(raw: Raw, site: Site): Weather {
  const c = raw.current;
  const nowTime = String(c.time);
  const nowHour = nowTime.slice(0, 13); // 'YYYY-MM-DDTHH'
  const todayDate = nowTime.slice(0, 10);
  const all: Hour[] = raw.hourly.time.map((t, i) => {
    const time = String(t);
    const hour = Number(time.slice(11, 13));
    const apparent = n(raw.hourly.apparent_temperature[i]);
    return {
      time,
      date: time.slice(0, 10),
      hour,
      temp: n(raw.hourly.temperature_2m[i]),
      apparent,
      humidity: n(raw.hourly.relative_humidity_2m[i]),
      uv: n(raw.hourly.uv_index[i]),
      code: Number(raw.hourly.weather_code[i]),
      level: riskLevel(apparent, site),
      work: inShift(hour, site.workStart, site.workEnd),
    };
  });
  const hours = all.filter((h) => h.time.slice(0, 13) >= nowHour);
  const days: Day[] = raw.daily.time.map((d, i) => {
    const apparentMax = n(raw.daily.apparent_temperature_max[i]);
    return {
      date: String(d),
      max: n(raw.daily.temperature_2m_max[i]),
      min: n(raw.daily.temperature_2m_min[i]),
      apparentMax,
      uvMax: n(raw.daily.uv_index_max[i]),
      code: Number(raw.daily.weather_code[i]),
      level: riskLevel(apparentMax, site),
    };
  });
  const apparent = n(c.apparent_temperature);
  return {
    site,
    now: {
      time: nowTime,
      temp: n(c.temperature_2m),
      apparent,
      humidity: n(c.relative_humidity_2m),
      wind: n(c.wind_speed_10m),
      uv: n(c.uv_index),
      code: Number(c.weather_code),
      level: riskLevel(apparent, site),
    },
    hours,
    today: all.filter((h) => h.date === todayDate),
    days,
    periods: periods(hours),
  };
}

/** Runs of consecutive hours at moderate risk or worse (split at day change). */
function periods(hours: Hour[]): Period[] {
  const out: Period[] = [];
  let cur: Period | null = null;
  for (const h of hours) {
    if (h.level !== 'bajo' && cur && cur.date === h.date) {
      cur.end = h.time;
      cur.hours++;
      if (h.apparent > cur.peak) cur.peak = h.apparent;
      if (RISK[h.level].rank > RISK[cur.level].rank) cur.level = h.level;
    } else if (h.level !== 'bajo') {
      cur = { date: h.date, start: h.time, end: h.time, peak: h.apparent, level: h.level, hours: 1 };
      out.push(cur);
    } else cur = null;
  }
  return out;
}

/** Today's exposure of a crew: the hours of its shift at moderate risk or worse, and the worst level among them. */
export function crewExposure(crew: Crew, weather: Weather) {
  const shift = weather.today.filter((h) => inShift(h.hour, crew.shiftStart, crew.shiftEnd));
  const risky = shift.filter((h) => h.level !== 'bajo');
  const worst = shift.reduce<RiskLevel>((w, h) => (RISK[h.level].rank > RISK[w].rank ? h.level : w), 'bajo');
  return { shift, risky, worst };
}

export type Week = { week: string; avgMax: number; max: number; avgMin: number };

/** Weekly temperatures of the last 52 weeks (Open-Meteo archive; it lags a few days). `null` when it fails. */
export async function getWeeklyHistory(site: Site): Promise<Week[] | null> {
  const day = 86_400_000;
  const end = new Date(Date.now() - 6 * day);
  const start = new Date(end.getTime() - 52 * 7 * day + day);
  const url =
    'https://archive-api.open-meteo.com/v1/archive?' +
    new URLSearchParams({
      latitude: String(site.latitude),
      longitude: String(site.longitude),
      start_date: start.toISOString().slice(0, 10),
      end_date: end.toISOString().slice(0, 10),
      daily: 'temperature_2m_max,temperature_2m_min',
      timezone: 'auto',
    });
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`open-meteo archive ${res.status}`);
    const json = (await res.json()) as { daily: { time: string[]; temperature_2m_max: (number | null)[]; temperature_2m_min: (number | null)[] } };
    const d = json.daily;
    const weeks: Week[] = [];
    for (let i = 0; i < d.time.length; i += 7) {
      const max = d.temperature_2m_max.slice(i, i + 7).filter((v): v is number => v != null);
      const min = d.temperature_2m_min.slice(i, i + 7).filter((v): v is number => v != null);
      if (!max.length) continue;
      weeks.push({
        week: d.time[i],
        avgMax: n(max.reduce((a, b) => a + b, 0) / max.length),
        max: n(Math.max(...max)),
        avgMin: n(min.reduce((a, b) => a + b, 0) / Math.max(min.length, 1)),
      });
    }
    return weeks;
  } catch (err) {
    console.error('weather: history failed', err);
    return null;
  }
}

/** Place search for the settings form (Open-Meteo geocoding). */
export async function searchPlaces(query: string) {
  const url =
    'https://geocoding-api.open-meteo.com/v1/search?' +
    new URLSearchParams({ name: query, count: '10', language: 'es', format: 'json' });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`geocoding ${res.status}`);
  const json = (await res.json()) as {
    results?: { name: string; admin1?: string; country?: string; country_code?: string; latitude: number; longitude: number }[];
  };
  // places in Spain first
  const results = (json.results ?? []).sort((a, b) => Number(b.country_code === 'ES') - Number(a.country_code === 'ES'));
  return results.map((r) => ({
    place: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    latitude: Math.round(r.latitude * 10_000) / 10_000,
    longitude: Math.round(r.longitude * 10_000) / 10_000,
  }));
}
