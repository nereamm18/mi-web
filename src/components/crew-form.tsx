'use client';

import { useActionState, useState } from 'react';

import { saveCrew, type FormState } from '@/app/actions';
import { button, input } from '@/components/ui';

const label = 'text-sm font-medium text-zinc-800';

export function CrewForm({ sites }: { sites: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCrew, null);
  const [key, setKey] = useState(0);
  const [lastOk, setLastOk] = useState<FormState>(null);
  if (state?.ok && state !== lastOk) {
    setLastOk(state);
    setKey((k) => k + 1);
  }
  return (
    <form action={action} className="grid gap-4" key={key}>
      <input name="id" type="hidden" value="" />
      <div>
        <label className={label} htmlFor="c-name">Nombre de la cuadrilla</label>
        <input className={input} id="c-name" name="name" placeholder="Cuadrilla de encofrado" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="c-leader">Encargado</label>
          <input className={input} id="c-leader" name="leader" />
        </div>
        <div>
          <label className={label} htmlFor="c-workers">Trabajadores</label>
          <input className={input} defaultValue={4} id="c-workers" min={1} name="workers" required type="number" />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="c-activity">Actividad</label>
        <input className={input} id="c-activity" name="activity" placeholder="Hormigonado, asfaltado, recolección…" />
      </div>
      <div>
        <label className={label} htmlFor="c-site">Centro de trabajo</label>
        <select className={input} id="c-site" name="alertConfigurationId" required>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label} htmlFor="c-start">Entrada</label>
          <input className={input} defaultValue="07:00" id="c-start" name="shiftStart" required type="time" />
        </div>
        <div>
          <label className={label} htmlFor="c-end">Salida</label>
          <input className={input} defaultValue="15:00" id="c-end" name="shiftEnd" required type="time" />
        </div>
      </div>
      {state?.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{state.ok}</p>}
      <button className={button.primary} disabled={pending} type="submit">
        {pending ? 'Guardando…' : 'Registrar cuadrilla'}
      </button>
    </form>
  );
}
