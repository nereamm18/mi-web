'use server';

import { and, eq, inArray, ne } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

import { db } from '@/db';
import { alertConfigurations, crews } from '@/db/schema';
import { searchPlaces } from '@/lib/heat';

export type FormState = { ok?: string; error?: string } | null;

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const num = (f: FormData, k: string) => Number(String(f.get(k) ?? '').replace(',', '.'));

function refresh() {
  for (const p of ['/', '/alertas', '/historico', '/trabajadores', '/ubicaciones', '/configuracion']) revalidatePath(p);
}

/** Creates or updates a work site (AlertConfiguration). Fields: id?, name, place, latitude, longitude,
 *  thresholdCaution, thresholdDanger, thresholdExtreme, workStart, workEnd. */
export async function saveSite(_prev: FormState, f: FormData): Promise<FormState> {
  const id = text(f, 'id');
  const v = {
    name: text(f, 'name').slice(0, 120),
    place: text(f, 'place').slice(0, 200),
    latitude: num(f, 'latitude'),
    longitude: num(f, 'longitude'),
    thresholdCaution: num(f, 'thresholdCaution'),
    thresholdDanger: num(f, 'thresholdDanger'),
    thresholdExtreme: num(f, 'thresholdExtreme'),
    workStart: text(f, 'workStart'),
    workEnd: text(f, 'workEnd'),
  };
  if (!v.name) return { error: 'Escribe un nombre para el centro de trabajo.' };
  if (!v.place || !Number.isFinite(v.latitude) || !Number.isFinite(v.longitude) || Math.abs(v.latitude) > 90 || Math.abs(v.longitude) > 180)
    return { error: 'Elige una ubicación de la lista de resultados.' };
  if (![v.thresholdCaution, v.thresholdDanger, v.thresholdExtreme].every((t) => Number.isFinite(t) && t > 0 && t < 60))
    return { error: 'Los umbrales deben ser temperaturas entre 0 y 60 °C.' };
  if (!(v.thresholdCaution < v.thresholdDanger && v.thresholdDanger < v.thresholdExtreme))
    return { error: 'Los umbrales deben ir de menor a mayor: precaución < peligro < peligro extremo.' };
  if (!HHMM.test(v.workStart) || !HHMM.test(v.workEnd) || v.workStart >= v.workEnd)
    return { error: 'Revisa el horario: la hora de inicio debe ser anterior a la de fin.' };
  if (id) {
    const r = await db.update(alertConfigurations).set({ ...v, updatedAt: new Date() }).where(eq(alertConfigurations.id, id)).returning({ id: alertConfigurations.id });
    if (!r.length) return { error: 'Ese centro de trabajo ya no existe.' };
    console.log('site updated', id);
  } else {
    const newId = crypto.randomUUID();
    await db.insert(alertConfigurations).values({ id: newId, ...v });
    console.log('site created', newId);
  }
  refresh();
  return { ok: id ? 'Configuración guardada.' : 'Centro de trabajo añadido.' };
}

/** Deletes a site and its crews (never the main one). Field: id. */
export async function deleteSite(f: FormData) {
  const id = text(f, 'id');
  const notMain = and(eq(alertConfigurations.id, id), eq(alertConfigurations.isPrimary, false));
  await db.batch([
    db.delete(crews).where(inArray(crews.alertConfigurationId, db.select({ id: alertConfigurations.id }).from(alertConfigurations).where(notMain))),
    db.delete(alertConfigurations).where(notMain),
  ]);
  console.log('site deleted', id);
  refresh();
}

/** Makes a site the main one (the one the dashboard opens with). Field: id. */
export async function makePrimary(f: FormData) {
  const id = text(f, 'id');
  await db.batch([
    db.update(alertConfigurations).set({ isPrimary: true }).where(eq(alertConfigurations.id, id)),
    db.update(alertConfigurations).set({ isPrimary: false }).where(ne(alertConfigurations.id, id)),
  ]);
  console.log('site made primary', id);
  refresh();
}

/** Creates or updates a crew. Fields: id?, name, leader, workers, activity, alertConfigurationId, shiftStart, shiftEnd. */
export async function saveCrew(_prev: FormState, f: FormData): Promise<FormState> {
  const id = text(f, 'id');
  const v = {
    name: text(f, 'name').slice(0, 120),
    leader: text(f, 'leader').slice(0, 120),
    workers: Math.round(num(f, 'workers')),
    activity: text(f, 'activity').slice(0, 200),
    alertConfigurationId: text(f, 'alertConfigurationId'),
    shiftStart: text(f, 'shiftStart'),
    shiftEnd: text(f, 'shiftEnd'),
  };
  if (!v.name) return { error: 'Escribe el nombre del equipo.' };
  if (!Number.isFinite(v.workers) || v.workers < 1 || v.workers > 1000) return { error: 'Indica cuántos trabajadores tiene (1 o más).' };
  if (!HHMM.test(v.shiftStart) || !HHMM.test(v.shiftEnd) || v.shiftStart >= v.shiftEnd)
    return { error: 'Revisa el horario: la hora de inicio debe ser anterior a la de fin.' };
  if (!v.alertConfigurationId) return { error: 'Elige el centro de trabajo.' };
  try {
    if (id) {
      await db.update(crews).set(v).where(eq(crews.id, id));
      console.log('crew updated', id);
    } else {
      const newId = crypto.randomUUID();
      await db.insert(crews).values({ id: newId, ...v });
      console.log('crew created', newId);
    }
  } catch (err) {
    // the foreign key refuses a site that no longer exists
    console.error('crew save failed', err);
    return { error: 'Elige un centro de trabajo de la lista.' };
  }
  refresh();
  return { ok: id ? 'Equipo actualizado.' : 'Equipo registrado.' };
}

/** Deletes a crew. Field: id. */
export async function deleteCrew(f: FormData) {
  const id = text(f, 'id');
  await db.delete(crews).where(eq(crews.id, id));
  console.log('crew deleted', id);
  refresh();
}

/** Place search for the location picker: [{ place, latitude, longitude }]. */
export async function findPlaces(query: string) {
  const q = String(query ?? '').trim().slice(0, 80);
  if (q.length < 2) return [];
  try {
    return await searchPlaces(q);
  } catch (err) {
    console.error('geocoding failed', err);
    return [];
  }
}
