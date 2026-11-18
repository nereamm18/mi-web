import { NoSite, SiteSwitcher } from '@/components/heat-ui';
import { SiteForm } from '@/components/site-form';
import { AppPage, Card } from '@/components/ui';
import { loadSites } from '@/lib/data';

export const metadata = { title: 'Configuración' };

export default async function Configuracion({ searchParams }: { searchParams: Promise<{ sitio?: string }> }) {
  const { sitio } = await searchParams;
  const { sites, selected: s } = await loadSites(sitio);
  if (!s)
    return (
      <AppPage title="Configuración">
        <NoSite />
      </AppPage>
    );
  return (
    <AppPage
      action={<SiteSwitcher path="/configuracion" selected={s} sites={sites} />}
      description="Ubicación, umbrales de temperatura y horario laboral de tu centro de trabajo."
      title="Configuración"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" title={s.name}>
          <SiteForm
            key={s.id}
            site={{
              id: s.id, name: s.name, place: s.place, latitude: s.latitude, longitude: s.longitude,
              thresholdCaution: s.thresholdCaution, thresholdDanger: s.thresholdDanger, thresholdExtreme: s.thresholdExtreme,
              workStart: s.workStart, workEnd: s.workEnd,
            }}
            submitLabel="Guardar cambios"
          />
        </Card>
        <aside className="h-fit rounded-2xl bg-slate-800 p-6 text-sm leading-6 text-slate-200">
          <h2 className="font-display text-base font-semibold text-white">Cómo funcionan los umbrales</h2>
          <p className="mt-3">
            HeatWave usa la <strong className="text-white">sensación térmica</strong> (temperatura combinada con humedad y viento) de cada hora, no solo la temperatura del aire.
          </p>
          <ul className="mt-4 grid gap-2">
            <li><span className="font-semibold text-amber-300">Precaución:</span> la hora pasa a riesgo moderado.</li>
            <li><span className="font-semibold text-orange-400">Peligro:</span> riesgo alto, hay que reducir el esfuerzo.</li>
            <li><span className="font-semibold text-red-400">Peligro extremo:</span> trabajos pesados al sol suspendidos.</li>
          </ul>
          <p className="mt-4">Cada umbral debe ser mayor que el anterior. Los valores por defecto (27, 32 y 40 °C) son un punto de partida habitual; ajústalos al tipo de trabajo y a la aclimatación de tu plantilla.</p>
        </aside>
      </div>
    </AppPage>
  );
}
