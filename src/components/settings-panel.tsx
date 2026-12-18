'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Card } from '@/components/ui';

type Sensitivity = 'estandar' | 'vulnerable' | 'intenso';
type MinLevel = 'moderado' | 'alto' | 'extremo';
type Unit = 'C' | 'F';

export type Prefs = {
  city: string;
  autoLocate: boolean;
  sensitivity: Sensitivity;
  unit: Unit;
  bigApparent: boolean;
  browserAlerts: boolean;
  minLevel: MinLevel;
  limitSchedule: boolean;
  scheduleStart: string;
  scheduleEnd: string;
  hydrationMinutes: string;
  template: string;
};

const STORAGE_KEY = 'heatwave_prefs_v1';

const DEFAULT_PREFS: Prefs = {
  city: 'Madrid',
  autoLocate: false,
  sensitivity: 'estandar',
  unit: 'C',
  bigApparent: false,
  browserAlerts: false,
  minLevel: 'moderado',
  limitSchedule: false,
  scheduleStart: '00:00',
  scheduleEnd: '23:59',
  hydrationMinutes: '0',
  template: '24h',
};

const SENSITIVITY_INFO: Record<Sensitivity, { label: string; desc: string; thresholds: string }> = {
  estandar: {
    label: 'Estándar',
    desc: 'Población general adulta.',
    thresholds: '27 / 32 / 40 °C',
  },
  vulnerable: {
    label: 'Vulnerable / mayores',
    desc: 'Personas mayores, niños o con patologías previas.',
    thresholds: '25 / 30 / 37 °C',
  },
  intenso: {
    label: 'Trabajo físico / deporte',
    desc: 'Esfuerzo intenso o exposición prolongada al sol.',
    thresholds: '24 / 29 / 35 °C',
  },
};

const SHIFT_TEMPLATES = [
  { id: '24h', label: 'Todo el día (24 h)', start: '00:00', end: '23:59' },
  { id: 'continua', label: 'Continua (07:00–15:00)', start: '07:00', end: '15:00' },
  { id: 'partida', label: 'Partida (08:00–18:00)', start: '08:00', end: '18:00' },
  { id: 'tarde', label: 'Turno tarde (14:00–22:00)', start: '14:00', end: '22:00' },
  { id: 'verano', label: 'Verano reducido (07:00–13:30)', start: '07:00', end: '13:30' },
];

function writeCookie(prefs: Prefs) {
  const encoded = encodeURIComponent(JSON.stringify(prefs));
  document.cookie = `${STORAGE_KEY}=${encoded}; path=/; max-age=31536000; SameSite=Lax`;
}

function readCookie(): Partial<Prefs> | null {
  try {
    const match = document.cookie.match(new RegExp(`(?:^|; )${STORAGE_KEY}=([^;]*)`));
    return match ? JSON.parse(decodeURIComponent(match[1])) : null;
  } catch {
    return null;
  }
}

export function SettingsPanel() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const fromCookie = readCookie();
      if (fromCookie) {
        setPrefs({ ...DEFAULT_PREFS, ...fromCookie });
        return;
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = { ...DEFAULT_PREFS, ...JSON.parse(raw) };
        setPrefs(parsed);
        writeCookie(parsed);
      }
    } catch {
      // Ignorar si no está disponible
    }
  }, []);

  function update<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    setPrefs((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      writeCookie(prefs);
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setSaved(false);
    }
  }

  function applyTemplate(t: (typeof SHIFT_TEMPLATES)[number]) {
    setPrefs((prev) => ({
      ...prev,
      template: t.id,
      limitSchedule: t.id !== '24h',
      scheduleStart: t.start,
      scheduleEnd: t.end,
    }));
    setSaved(false);
  }

  async function toggleBrowserAlerts(checked: boolean) {
    if (checked && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    update('browserAlerts', checked);
  }

  function handlePrintReport() {
    window.print();
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-6 print:hidden">
        <Card title="1. Preferencias personales">
          <div className="grid gap-5 text-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5">
                <span className="font-medium text-zinc-800">Ciudad por defecto</span>
                <select
                  className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm text-zinc-800 focus:border-brand focus:outline-none"
                  onChange={(e) => update('city', e.target.value)}
                  value={prefs.city}
                >
                  <option value="Madrid">Madrid</option>
                  <option value="Granada">Granada</option>
                  <option value="Sevilla">Sevilla</option>
                  <option value="Barcelona">Barcelona</option>
                  <option value="Valencia">Valencia</option>
                  <option value="Málaga">Málaga</option>
                  <option value="Bilbao">Bilbao</option>
                </select>
              </label>

              <label className="flex items-center gap-3 self-end rounded-xl border border-orange-100 bg-orange-50/40 px-3.5 py-2.5">
                <input
                  checked={prefs.autoLocate}
                  className="size-4 accent-brand"
                  onChange={(e) => update('autoLocate', e.target.checked)}
                  type="checkbox"
                />
                <span className="text-zinc-700">Usar mi ubicación automáticamente al entrar</span>
              </label>
            </div>

            <div>
              <p className="font-medium text-zinc-800">Perfil de sensibilidad al calor</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {(Object.keys(SENSITIVITY_INFO) as Sensitivity[]).map((key) => {
                  const info = SENSITIVITY_INFO[key];
                  const active = prefs.sensitivity === key;
                  return (
                    <button
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        active
                          ? 'border-brand bg-orange-50 ring-1 ring-brand'
                          : 'border-orange-100 bg-white hover:bg-orange-50/50'
                      }`}
                      key={key}
                      onClick={() => update('sensitivity', key)}
                      type="button"
                    >
                      <p className="font-semibold text-zinc-900">{info.label}</p>
                      <p className="mt-0.5 text-xs text-zinc-600">{info.desc}</p>
                      <p className="mt-1.5 text-xs font-medium text-brand">Umbrales: {info.thresholds}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-orange-100 pt-4">
              <div className="flex items-center gap-2">
                <span className="font-medium text-zinc-800">Unidad:</span>
                <div className="inline-flex rounded-lg border border-orange-200 p-0.5">
                  {(['C', 'F'] as Unit[]).map((u) => (
                    <button
                      className={`rounded-md px-3 py-1 text-xs font-semibold ${
                        prefs.unit === u ? 'bg-brand text-white' : 'text-zinc-700 hover:bg-orange-50'
                      }`}
                      key={u}
                      onClick={() => update('unit', u)}
                      type="button"
                    >
                      °{u}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2.5">
                <input
                  checked={prefs.bigApparent}
                  className="size-4 accent-brand"
                  onChange={(e) => update('bigApparent', e.target.checked)}
                  type="checkbox"
                />
                <span className="text-zinc-700">Mostrar en grande la sensación térmica</span>
              </label>
            </div>
          </div>
        </Card>

        <Card title="2. Alertas y notificaciones">
          <div className="grid gap-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="flex items-center gap-3">
                <input
                  checked={prefs.browserAlerts}
                  className="size-4 accent-brand"
                  onChange={(e) => toggleBrowserAlerts(e.target.checked)}
                  type="checkbox"
                />
                <span className="font-medium text-zinc-800">Activar avisos en el navegador</span>
              </label>

              <label className="flex items-center gap-2">
                <span className="text-zinc-600">Avisar desde riesgo:</span>
                <select
                  className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-sm text-zinc-800"
                  onChange={(e) => update('minLevel', e.target.value as MinLevel)}
                  value={prefs.minLevel}
                >
                  <option value="moderado">Moderado</option>
                  <option value="alto">Alto</option>
                  <option value="extremo">Extremo</option>
                </select>
              </label>
            </div>

            <div className="grid gap-3 border-t border-orange-100 pt-4">
              <label className="flex items-center gap-3">
                <input
                  checked={prefs.limitSchedule}
                  className="size-4 accent-brand"
                  onChange={(e) => update('limitSchedule', e.target.checked)}
                  type="checkbox"
                />
                <span className="font-medium text-zinc-800">
                  Avisarme solo en mi franja horaria (por defecto: todo el día 24 h)
                </span>
              </label>

              {prefs.limitSchedule && (
                <div className="flex flex-wrap items-center gap-3 pl-7">
                  <label className="flex items-center gap-2">
                    <span className="text-zinc-600">Desde</span>
                    <input
                      className="rounded-lg border border-orange-200 px-2.5 py-1.5 text-sm"
                      onChange={(e) => update('scheduleStart', e.target.value)}
                      type="time"
                      value={prefs.scheduleStart}
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <span className="text-zinc-600">Hasta</span>
                    <input
                      className="rounded-lg border border-orange-200 px-2.5 py-1.5 text-sm"
                      onChange={(e) => update('scheduleEnd', e.target.value)}
                      type="time"
                      value={prefs.scheduleEnd}
                    />
                  </label>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-orange-100 pt-4">
              <span className="font-medium text-zinc-800">Recordatorio de hidratación (riesgo alto/extremo)</span>
              <select
                className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-sm text-zinc-800"
                onChange={(e) => update('hydrationMinutes', e.target.value)}
                value={prefs.hydrationMinutes}
              >
                <option value="0">Desactivado</option>
                <option value="20">Cada 20 minutos</option>
                <option value="30">Cada 30 minutos</option>
                <option value="45">Cada 45 minutos</option>
              </select>
            </div>
          </div>
        </Card>

        <Card title="3. Modo empresa / PRL — Plantillas e informes">
          <div className="grid gap-4 text-sm">
            <div>
              <p className="font-medium text-zinc-800">Plantillas rápidas de jornada laboral</p>
              <p className="mt-0.5 text-xs text-zinc-600">
                Pulsa una plantilla para aplicar su franja horaria automáticamente arriba.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SHIFT_TEMPLATES.map((t) => (
                  <button
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                      prefs.template === t.id
                        ? 'border-brand bg-brand text-white'
                        : 'border-orange-200 bg-white text-zinc-800 hover:bg-orange-50'
                    }`}
                    key={t.id}
                    onClick={() => applyTemplate(t)}
                    type="button"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-orange-100 pt-4">
              <div>
                <p className="font-medium text-zinc-800">Guardar preferencias</p>
                <p className="text-xs text-zinc-600">Se guardan en este dispositivo sin necesidad de cuenta.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
                  onClick={handlePrintReport}
                  type="button"
                >
                  Descargar resumen PRL (PDF)
                </button>
                <button
                  className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                  onClick={savePrefs}
                  type="button"
                >
                  {saved ? '¡Guardado!' : 'Guardar preferencias'}
                </button>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <section className="hidden rounded-xl border border-black p-6 text-black print:block">
        <div className="border-b border-black pb-3">
          <h1 className="text-xl font-bold">HeatWave — Resumen de Configuración PRL</h1>
          <p className="mt-1 text-xs">
            Fecha de emisión: {new Date().toLocaleDateString('es-ES')}
          </p>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs font-semibold uppercase text-zinc-600">Ciudad / Ubicación</dt>
            <dd className="font-semibold">{prefs.city}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-zinc-600">Perfil de sensibilidad</dt>
            <dd className="font-semibold">
              {SENSITIVITY_INFO[prefs.sensitivity].label} ({SENSITIVITY_INFO[prefs.sensitivity].thresholds})
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-zinc-600">Franja horaria</dt>
            <dd className="font-semibold">
              {prefs.limitSchedule ? `${prefs.scheduleStart} – ${prefs.scheduleEnd}` : 'Todo el día (24 h)'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-zinc-600">Unidad</dt>
            <dd className="font-semibold">°{prefs.unit}</dd>
          </div>
        </dl>

        <div className="mt-10 grid grid-cols-2 gap-8 pt-6 text-sm">
          <div className="border-t border-black pt-2">
            <p className="font-semibold">Responsable PRL / Empresa</p>
            <p className="text-xs text-zinc-600">Nombre y firma</p>
          </div>
          <div className="border-t border-black pt-2">
            <p className="font-semibold">Fecha</p>
            <p className="text-xs text-zinc-600">_____ / _____ / 20_____</p>
          </div>
        </div>
      </section>
    </div>
  );
}
