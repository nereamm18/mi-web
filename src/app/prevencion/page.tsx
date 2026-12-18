import { Icon, LEVEL, LEVELS } from '@/components/heat-ui';
import { ProfilePrevention } from '@/components/profile-prevention';
import { AppPage, Card } from '@/components/ui';
import { RISK } from '@/lib/heat';

export const metadata = { title: 'Prevención' };

const sections: { id: string; title: string; icon: string; items: string[]; intro?: string }[] = [
  {
    id: 'sintomas',
    title: 'Síntomas: aprende a reconocerlos',
    icon: 'M12 9v4M12 17h0M10.3 3.9L2.5 17.5A2 2 0 004.2 20.5h15.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
    intro: 'Agotamiento por calor (avisa antes):',
    items: [
      'Sudoración abundante, piel fría y pálida, sed intensa',
      'Cansancio, debilidad, calambres musculares',
      'Dolor de cabeza, mareo, náuseas o vómitos',
      'Golpe de calor (urgencia): temperatura corporal superior a 40 °C, piel caliente y seca o enrojecida',
      'Confusión, habla incoherente, conducta extraña, convulsiones o pérdida de conciencia',
    ],
  },
  {
    id: 'factores',
    title: 'Factores de riesgo',
    icon: 'M12 3v18M3 12h18',
    items: [
      'Trabajo físico intenso y exposición directa al sol en las horas centrales',
      'Humedad alta y poco viento, que impiden enfriarse sudando',
      'Falta de aclimatación: primeros días de trabajo o tras vacaciones o una baja',
      'Edad avanzada, sobrepeso, enfermedades cardiovasculares, respiratorias o diabetes',
      'Medicamentos (diuréticos, antihistamínicos, algunos antidepresivos), alcohol y bebidas energéticas',
      'Ropa o EPIs que impiden la transpiración',
    ],
  },
  {
    id: 'organizativas',
    title: 'Medidas organizativas',
    icon: 'M8 7V3M16 7V3M4 11h16M5 5h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z',
    items: [
      'Adelanta la jornada y concentra las tareas pesadas en las primeras horas de la mañana',
      'Evita el trabajo al sol en las horas de más calor (aprox. 12:00–17:00) en días de riesgo alto o extremo',
      'Pausas regulares en zonas de sombra o climatizadas, más largas y frecuentes cuanto mayor sea el riesgo',
      'Rotación de tareas para alternar trabajos al sol con trabajos a la sombra',
      'Aclimatación progresiva de 7 a 14 días: empezar con un 20 % de la carga habitual e ir aumentando cada día',
      'Mecaniza las tareas más pesadas y evita el trabajo en solitario',
      'Informa y forma a la plantilla sobre el riesgo y el plan de actuación',
    ],
  },
  {
    id: 'hidratacion',
    title: 'Hidratación',
    icon: 'M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z',
    items: [
      'Agua fresca (no helada) siempre disponible y cerca del puesto de trabajo',
      'Un vaso de agua cada 15–20 minutos, aunque no tengas sed',
      'En jornadas largas con mucho sudor, bebidas con sales minerales',
      'Evita alcohol, bebidas muy azucaradas y exceso de cafeína',
      'Comidas ligeras: fruta, verdura, ensaladas; evita comidas copiosas',
    ],
  },
  {
    id: 'ropa',
    title: 'Ropa y EPIs',
    icon: 'M8 4l4 2 4-2 4 3-2 4h-2v9H8v-9H6L4 7l4-3z',
    items: [
      'Ropa ligera, holgada, de colores claros y tejidos transpirables',
      'Protección de cabeza: gorra o casco con cubrenucas o visera',
      'Gafas de sol con filtro UV y crema de protección solar alta',
      'Elige EPIs con la mejor transpiración compatible con el riesgo; existen chalecos refrigerantes',
      'Moja la ropa o la cabeza con agua para refrescarte en las pausas',
    ],
  },
  {
    id: 'vigilancia',
    title: 'Vigilancia entre compañeros',
    icon: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
    items: [
      'Trabaja por parejas y fíjate en los síntomas del compañero',
      'Quien se encuentre mal debe parar sin miedo a represalias y avisar al encargado',
      'Atención especial a los recién incorporados y a los trabajadores sensibles',
      'El encargado debe conocer el plan de emergencia y la ubicación del punto de sombra',
    ],
  },
];

const firstAid = [
  { t: 'Llama al 112', d: 'Ante confusión, desmayo o piel caliente y seca, es una emergencia: llama al 112 y sigue sus indicaciones.' },
  { t: 'Lleva a la persona a la sombra', d: 'A un lugar fresco y ventilado o climatizado. Túmbala con las piernas algo elevadas.' },
  { t: 'Quita ropa y EPIs', d: 'Afloja o retira la ropa y los equipos que retengan calor.' },
  { t: 'Enfría el cuerpo cuanto antes', d: 'Agua fresca por todo el cuerpo, paños húmedos en cuello, axilas e ingles, y abanica.' },
  { t: 'Agua solo si está consciente', d: 'Si está consciente y no vomita, dale agua a pequeños sorbos. Nunca des de beber a una persona inconsciente.' },
  { t: 'Si está inconsciente', d: 'Colócala de lado (posición lateral de seguridad) y vigila la respiración. Si no respira, inicia la RCP.' },
  { t: 'No la dejes sola', d: 'Acompáñala hasta que llegue la asistencia sanitaria.' },
];

export default function Prevencion() {
  return (
    <AppPage description="Guía para prevenir y actuar ante el golpe de calor en trabajos al aire libre." title="Prevención del golpe de calor">
      <ProfilePrevention />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid min-w-0 gap-6 lg:col-span-2">
          <section className="rounded-3xl bg-gradient-to-br from-orange-600 to-red-700 p-6 text-white sm:p-8">
            <h2 className="font-display text-2xl font-semibold tracking-tight">¿Qué es el golpe de calor?</h2>
            <p className="mt-3 max-w-prose leading-7 text-orange-50">
              Cuando el cuerpo produce o recibe más calor del que puede eliminar, su temperatura sube. El{' '}
              <strong className="text-white">agotamiento por calor</strong> es la primera fase: sudor abundante, debilidad y
              mareo; se recupera con descanso, sombra y agua. El <strong className="text-white">golpe de calor</strong> es una
              emergencia médica: el cuerpo deja de regular su temperatura, que supera los 40 °C, y puede dañar el cerebro, el
              corazón y otros órganos. Es prevenible.
            </p>
          </section>

          {sections.map((s) => (
            <Card key={s.id} title={<span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-brand/10 text-brand"><Icon d={s.icon} /></span>{s.title}</span>}>
              {s.intro && <p className="mb-2 text-sm font-semibold text-zinc-800">{s.intro}</p>}
              <ul className="grid gap-2.5">
                {s.items.map((i) => (
                  <li className="flex gap-3 text-sm leading-6 text-zinc-700" key={i}>
                    <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
                    {i}
                  </li>
                ))}
              </ul>
            </Card>
          ))}

          <Card title="Qué hacer ante un golpe de calor">
            <ol className="grid gap-4">
              {firstAid.map((s, i) => (
                <li className="flex gap-4" key={s.t}>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full font-display text-sm font-semibold ${i === 0 ? 'bg-red-700 text-white' : 'bg-orange-100 text-orange-800'}`}>{i + 1}</span>
                  <div className="min-w-0">
                    <p className="font-semibold">{s.t}</p>
                    <p className="text-sm leading-6 text-zinc-700">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Medidas según el nivel de riesgo">
            <div className="grid gap-4 sm:grid-cols-2">
              {LEVELS.map((l) => (
                <div className={`rounded-2xl p-4 ring-1 ring-inset ${LEVEL[l].soft}`} key={l}>
                  <p className="flex items-center gap-2 font-display font-semibold">
                    <span className={`size-3 rounded ${LEVEL[l].dot}`} /> {RISK[l].label}
                  </p>
                  <p className="mt-2 text-sm font-medium">{RISK[l].advice}</p>
                  <ul className="mt-2 grid gap-1 text-sm">
                    {RISK[l].measures.map((m) => <li key={m}>· {m}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-6 lg:h-fit">
          <section className="rounded-3xl bg-slate-800 p-6 text-white">
            <h2 className="font-display text-lg font-semibold">Contactos de emergencia</h2>
            <ul className="mt-5 grid gap-3">
              <li>
                <a className="flex items-center gap-4 rounded-2xl bg-red-700 p-4 transition-colors hover:bg-red-600 focus-visible:ring-2 focus-visible:ring-white" href="tel:112">
                  <Icon className="size-6 shrink-0" d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
                  <span>
                    <span className="block font-display text-2xl font-semibold">112</span>
                    <span className="text-sm text-red-100">Emergencias</span>
                  </span>
                </a>
              </li>
              <li>
                <a className="flex items-center gap-4 rounded-2xl bg-slate-700 p-4 transition-colors hover:bg-slate-600 focus-visible:ring-2 focus-visible:ring-white" href="tel:913634100">
                  <Icon className="size-6 shrink-0 text-accent" d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
                  <span className="min-w-0">
                    <span className="block font-display text-2xl font-semibold tabular-nums">913 634 100</span>
                    <span className="text-sm text-slate-300">INSST (Instituto Nacional de Seguridad y Salud en el Trabajo)</span>
                  </span>
                </a>
              </li>
            </ul>
            <p className="mt-5 text-xs leading-5 text-slate-300">Ante síntomas graves llama siempre primero al 112.</p>
          </section>
        </aside>
      </div>
    </AppPage>
  );
}
