'use client';

import { useState } from 'react';

import { fmtDay, fmtN, hh, LEVEL, Legend } from '@/components/heat-ui';
import { Card } from '@/components/ui';
import { RISK, type Hour } from '@/lib/heat';

type Filter = 'todas' | 'riesgo' | 'alto';

function convertTemp(c: number, unit: 'C' | 'F') {
  return unit === 'F' ? (c * 9) / 5 + 32 : c;
}

export function HourlyAlerts({
  days,
  unit,
  isFullDay,
}: {
  days: [string, Hour[]][];
  unit: 'C' | 'F';
  isFullDay: boolean;
}) {
  const [filter, setFilter] = useState<Filter>('todas');

  return (
    <Card action={<Legend />} title="Hora a hora">
      <div className="mb-4 flex flex-wrap gap-2">
        {(
          [
            { id: 'todas', label: 'Todas las horas' },
            { id: 'riesgo', label: 'Solo con riesgo' },
            { id: 'alto', label: 'Alto / Extremo' },
          ] as { id: Filter; label: string }[]
        ).map((f) => (
          <button
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === f.id
                ? 'border-brand bg-brand text-white'
                : 'border-orange-200 bg-white text-zinc-800 hover:bg-orange-50'
            }`}
            key={f.id}
            onClick={() => setFilter(f.id)}
            type="button"
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3">
        {days.map(([date, hours], idx) => {
          const filtered = hours.filter((h) => {
            if (filter === 'riesgo') return h.level !== 'bajo';
            if (filter === 'alto') return h.level === 'alto' || h.level === 'extremo';
            return true;
          });

          const maxApp = Math.round(convertTemp(Math.max(...hours.map((h) => h.apparent)), unit));

          return (
            <details
              className="group rounded-2xl border border-orange-100 bg-orange-50/40"
              key={date}
              open={idx === 0}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="font-display text-sm font-semibold capitalize">{fmtDay(date)}</span>
                <span className="flex items-center gap-3 text-xs text-zinc-600">
                  <span>
                    máx. ST <span className="font-semibold text-zinc-900">{maxApp}°{unit}</span>
                  </span>
                  <span className="text-brand transition-transform group-open:rotate-180">▾</span>
                </span>
              </summary>

              {filtered.length === 0 ? (
                <p className="px-4 pb-4 text-xs text-zinc-600">
                  No hay horas que coincidan con este filtro para este día.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 px-4 pb-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                  {filtered.map((h) => (
                    <div
                      className={`rounded-xl border bg-white p-2 text-center text-xs ${
                        !isFullDay && h.work ? 'border-2 border-slate-800' : 'border-orange-100'
                      }`}
                      key={h.time}
                      title={RISK[h.level].label}
                    >
                      <p className="font-semibold">{hh(h.hour)}</p>
                      <p
                        className={`mt-1.5 rounded-md py-1 font-display text-sm font-semibold tabular-nums ${LEVEL[h.level].cell}`}
                      >
                        {Math.round(convertTemp(h.temp, unit))}°
                      </p>
                      <p className="mt-1.5 text-zinc-600">
                        ST{' '}
                        <span className="font-semibold text-zinc-900">
                          {Math.round(convertTemp(h.apparent, unit))}°
                        </span>
                      </p>
                      <p className="text-zinc-600">{Math.round(h.humidity)} %</p>
                      <p className="text-zinc-600">UV {fmtN(h.uv)}</p>
                    </div>
                  ))}
                </div>
              )}
            </details>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-zinc-600">
        ST = sensación térmica.{' '}
        {isFullDay
          ? 'Mostrando las 24 horas del día.'
          : 'Las horas con borde oscuro están dentro de tu franja horaria configurada.'}
      </p>
    </Card>
  );
}
