'use client';

import { useState } from 'react';

export function SosButton({
  lat,
  lon,
  placeName,
}: {
  lat: number;
  lon: number;
  placeName: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const coordsText = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;

  async function copyCoords() {
    try {
      await navigator.clipboard.writeText(`${placeName} (${coordsText})`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <button
        className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-red-700"
        onClick={() => setOpen(true)}
        type="button"
      >
        <span>SOS 112</span>
      </button>

      {open && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-red-600">Emergencia por calor</p>
                <h2 className="mt-1 font-display text-xl font-bold text-zinc-900">Asistencia inmediata 112</h2>
              </div>
              <button
                aria-label="Cerrar"
                className="rounded-lg px-2 py-1 text-sm font-semibold text-zinc-500 hover:bg-zinc-100"
                onClick={() => setOpen(false)}
                type="button"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-red-100 bg-red-50/70 p-4 text-sm">
              <p className="text-xs font-semibold text-red-800">Tu ubicación actual (para el operador)</p>
              <p className="mt-1 font-semibold text-zinc-900">{placeName}</p>
              <p className="font-mono text-xs text-zinc-700">{coordsText}</p>
              <button
                className="mt-2.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50"
                onClick={copyCoords}
                type="button"
              >
                {copied ? '¡Ubicación copiada!' : 'Copiar coordenadas'}
              </button>
            </div>

            <div className="mt-4 grid gap-2 text-sm text-zinc-800">
              <p className="font-semibold text-zinc-900">Primeros 3 pasos mientras llega ayuda:</p>
              <ol className="grid gap-2 text-xs leading-5 text-zinc-700">
                <li className="rounded-xl bg-zinc-50 p-2.5">
                  <strong>1. Sombra y reposo:</strong> Lleva a la persona a un lugar fresco y afloja o retira ropa sobrante.
                </li>
                <li className="rounded-xl bg-zinc-50 p-2.5">
                  <strong>2. Enfría rápido:</strong> Aplica agua fresca o paños húmedos en cuello, axilas e ingles y abanica.
                </li>
                <li className="rounded-xl bg-zinc-50 p-2.5">
                  <strong>3. Precaución:</strong> <strong>No des de beber</strong> si está confusa, mareada o inconsciente.
                </li>
              </ol>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-red-700"
                href="tel:112"
              >
                Llamar al 112
              </a>
              <button
                className="rounded-xl border border-zinc-300 px-4 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                onClick={() => setOpen(false)}
                type="button"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
