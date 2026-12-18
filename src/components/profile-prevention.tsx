'use client';

import { useEffect, useState } from 'react';

type Sensitivity = 'estandar' | 'vulnerable' | 'intenso';

const STORAGE_KEY = 'heatwave_prefs_v1';

const GUIDES: Record<
  Sensitivity,
  { title: string; source: string; badge: string; tips: string[] }
> = {
  estandar: {
    title: 'Recomendaciones para población general',
    source: 'Ministerio de Sanidad y OMS',
    badge: 'Perfil Estándar',
    tips: [
      'Bebe agua con frecuencia aunque no sientas sed y evita alcohol, cafeína o bebidas muy azucaradas.',
      'Permanece en lugares frescos o climatizados y evita salir o hacer recados en las horas centrales (12:00–17:00).',
      'Usa ropa ligera, holgada, de colores claros y protección solar, gorra y gafas de sol.',
      'Ventila la vivienda a primera hora de la mañana y mantén persianas bajadas cuando dé el sol directo.',
    ],
  },
  vulnerable: {
    title: 'Recomendaciones para personas vulnerables y mayores',
    source: 'Ministerio de Sanidad y OMS',
    badge: 'Perfil Vulnerable / Mayores',
    tips: [
      'Establece una pauta fija de hidratación (la sensación de sed disminuye con la edad y en la infancia).',
      'Consulta con tu médico si tomas diuréticos, antihipertensivos o sedantes, ya que pueden alterar la respuesta al calor.',
      'Nunca dejes a niños, personas mayores ni mascotas dentro de un vehículo estacionado, ni siquiera con ventanillas bajadas.',
      'Si no dispones de aire acondicionado en casa, acude a bibliotecas, centros cívicos o refugios climáticos cercanos.',
    ],
  },
  intenso: {
    title: 'Recomendaciones para trabajo físico y deporte exterior',
    source: 'INSST y OMS',
    badge: 'Perfil Trabajo físico / Deporte',
    tips: [
      'Realiza una aclimatación progresiva al calor si es tu primera semana con temperaturas elevadas.',
      'Programa pausas frecuentes a la sombra o en zonas frescas y reduce el ritmo o la carga física en las horas pico.',
      'Repón agua fresca y sales minerales (electrolitos) de forma continua si sudas intensamente durante más de 1 hora.',
      'Vigila siempre a tus compañeros (sistema de parejas) para detectar a tiempo mareos, calambres o desorientación.',
    ],
  },
};

export function ProfilePrevention() {
  const [profile, setProfile] = useState<Sensitivity | null>(null);

  useEffect(() => {
    try {
      const match = document.cookie.match(new RegExp(`(?:^|; )${STORAGE_KEY}=([^;]*)`));
      if (match) {
        const parsed = JSON.parse(decodeURIComponent(match[1]));
        if (parsed?.sensitivity && parsed.sensitivity in GUIDES) {
          setProfile(parsed.sensitivity);
        }
      }
    } catch {
      setProfile(null);
    }
  }, []);

  if (!profile) return null;

  const guide = GUIDES[profile];

  return (
    <section className="rounded-2xl border border-orange-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-zinc-900">{guide.title}</h2>
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-brand">
          {guide.badge}
        </span>
      </div>
      <p className="mt-1 text-xs text-zinc-500">Fuente: {guide.source}</p>
      <ul className="mt-4 grid gap-2.5 text-sm leading-6 text-zinc-700">
        {guide.tips.map((tip) => (
          <li className="flex gap-2.5" key={tip}>
            <span className="mt-2 size-2 shrink-0 rounded-full bg-brand" />
            <span>{tip}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
