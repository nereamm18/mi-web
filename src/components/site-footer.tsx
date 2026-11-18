export function SiteFooter() {
  return (
    <footer className="border-t border-orange-100 px-4 py-4 text-xs text-zinc-600 sm:px-6">
      Datos meteorológicos:{' '}
      <a className="underline decoration-brand/40 hover:text-brand" href="https://open-meteo.com/">
        Open-Meteo
      </a>{' '}
      · HeatWave
    </footer>
  );
}
