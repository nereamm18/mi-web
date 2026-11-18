import { asc, desc } from 'drizzle-orm';

import { db } from '@/db';
import { alertConfigurations, crews } from '@/db/schema';
import { loadPage } from '@/lib/load-page';

/** Every work site (main one first) and every crew, in one round trip. `selected` = ?sitio=<id> or the main site. */
export async function loadSites(sitio?: string) {
  const { data } = await loadPage(() => [
    db.select().from(alertConfigurations).orderBy(desc(alertConfigurations.isPrimary), asc(alertConfigurations.createdAt)).limit(50),
    db.select().from(crews).orderBy(asc(crews.createdAt)).limit(500),
  ]);
  const [sites, crewList] = data;
  const selected = sites.find((s) => s.id === sitio) ?? sites[0] ?? null;
  return { sites, crews: crewList, selected };
}
