'use client';

import { useActionState, useState, useTransition } from 'react';

import { findPlaces, saveSite, type FormState } from '@/app/actions';
import { button, input } from '@/components/ui';

type SiteValues = {
  id: string;
  name: string;
  place: string;
  latitude: number | '';
  longitude: number | '';
  thresholdCaution: number;
  thresholdDanger: number;
  thresholdExtreme: number;
  workStart: string;
  workEnd: string;
};

const label = 'text-sm font-medium text-zinc-800';
const help = 'mt-1 text-xs leading-5 text-zinc-600';

export function SiteForm({ site, submitLabel }: { site?: SiteValues; submitLabel: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSite, null);
  const [key, setKey] = useState(0);
  const [lastOk, setLastOk] = useState<FormState>(null);
  // a new site resets its form after a successful save
  if (!site && state?.ok && state !== lastOk) {
    setLastOk(state);
    setKey((k) => k + 1);
  }
  const v: SiteValues = site ?? {
    id: '', name: '', place: '', latitude: '', longitude: '',
    thresholdCaution: 27, thresholdDanger: 32, thresholdExtreme: 40, workStart: '07:00', workEnd: '15:00',
  };
  return (
    <form action={action} className="grid gap-6" key={key}>
      <input name="id" type="hidden" value={v.id} />
      <div>
        <label className={label} htmlFor={`name-${v.id}`}>Nombre del centro</label>
        <input className={input} defaultValue={v.name} id={`name-${v.id}`} name="name" placeholder="Obra Avenida del Puerto" required />
      </div>
      <PlacePicker latitude={v.latitude} longitude={v.longitude} place={v.place} />
      <fieldset>
        <legend className="font-display font-semibold">Umbrales de sensación térmica</legend>
        <p className={help}>Cada umbral es la sensación térmica (°C) a partir de la cual una hora pasa al nivel siguiente.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-amber-50 p-3">
            <label className={label} htmlFor={`tc-${v.id}`}>Precaución</label>
            <input className={input} defaultValue={v.thresholdCaution} id={`tc-${v.id}`} name="thresholdCaution" required step={0.5} type="number" />
            <p className={help}>Desde aquí: riesgo moderado. Pausas e hidratación frecuente.</p>
          </div>
          <div className="rounded-xl bg-orange-50 p-3">
            <label className={label} htmlFor={`td-${v.id}`}>Peligro</label>
            <input className={input} defaultValue={v.thresholdDanger} id={`td-${v.id}`} name="thresholdDanger" required step={0.5} type="number" />
            <p className={help}>Riesgo alto: reducir el esfuerzo y adelantar tareas pesadas.</p>
          </div>
          <div className="rounded-xl bg-red-50 p-3">
            <label className={label} htmlFor={`te-${v.id}`}>Peligro extremo</label>
            <input className={input} defaultValue={v.thresholdExtreme} id={`te-${v.id}`} name="thresholdExtreme" required step={0.5} type="number" />
            <p className={help}>Riesgo extremo: suspender trabajos pesados al sol.</p>
          </div>
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-display font-semibold">Horario laboral</legend>
        <p className={help}>Las alertas del panel se centran en estas horas.</p>
        <div className="mt-3 grid grid-cols-2 gap-4">
          <div>
            <label className={label} htmlFor={`ws-${v.id}`}>Inicio</label>
            <input className={input} defaultValue={v.workStart} id={`ws-${v.id}`} name="workStart" required type="time" />
          </div>
          <div>
            <label className={label} htmlFor={`we-${v.id}`}>Fin</label>
            <input className={input} defaultValue={v.workEnd} id={`we-${v.id}`} name="workEnd" required type="time" />
          </div>
        </div>
      </fieldset>
      {state?.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{state.ok}</p>}
      <div>
        <button className={button.primary} disabled={pending} type="submit">
          {pending ? 'Guardando…' : submitLabel}
        </button>
      </div>
    </form>
  );
}

function PlacePicker(props: { place: string; latitude: number | ''; longitude: number | '' }) {
  const [chosen, setChosen] = useState({ place: props.place, latitude: props.latitude, longitude: props.longitude });
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ place: string; latitude: number; longitude: number }[] | null>(null);
  const [searching, start] = useTransition();
  const search = () => start(async () => setResults(await findPlaces(query)));
  return (
    <div>
      <input name="place" type="hidden" value={chosen.place} />
      <input name="latitude" type="hidden" value={chosen.latitude} />
      <input name="longitude" type="hidden" value={chosen.longitude} />
      <label className={label} htmlFor="place-q">Ubicación</label>
      <div className="mt-1.5 flex gap-2">
        <input
          className={`${input} mt-0 min-w-0 flex-1`}
          id="place-q"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              search();
            }
          }}
          placeholder="Municipio o ciudad, p. ej. Sevilla"
          value={query}
        />
        <button className={button.secondary} disabled={searching || query.trim().length < 2} onClick={search} type="button">
          {searching ? 'Buscando…' : 'Buscar'}
        </button>
      </div>
      {results && (
        <ul className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-orange-100 bg-white">
          {results.length === 0 && <li className="px-3 py-2 text-sm text-zinc-600">Sin resultados. Prueba con otro nombre.</li>}
          {results.map((r) => (
            <li key={`${r.latitude},${r.longitude}`}>
              <button
                className="w-full px-3 py-2 text-left text-sm transition-colors hover:bg-orange-50 focus-visible:bg-orange-50"
                onClick={() => {
                  setChosen(r);
                  setResults(null);
                }}
                type="button"
              >
                {r.place}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-sm text-zinc-700">
        {chosen.place ? (
          <>
            Ubicación elegida: <strong>{chosen.place}</strong>{' '}
            <span className="text-xs text-zinc-600">
              ({Number(chosen.latitude).toLocaleString('es-ES', { maximumFractionDigits: 3 })}, {Number(chosen.longitude).toLocaleString('es-ES', { maximumFractionDigits: 3 })})
            </span>
          </>
        ) : (
          <span className="text-zinc-600">Busca y elige la localidad del centro de trabajo.</span>
        )}
      </p>
    </div>
  );
}
