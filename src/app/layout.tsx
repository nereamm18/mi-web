import type { Metadata, Viewport } from 'next';
import { Manrope, Sora } from 'next/font/google';
import type { ReactNode } from 'react';

import { DevBanner } from '@/components/dev-banner';
import { Pwa } from '@/components/pwa';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { siteUrl } from '@/lib/seo';
import { site } from '@/lib/site';

import './globals.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(await siteUrl()),
    title: { default: site.name, template: `%s · ${site.name}` },
    description: site.description,
    icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
    appleWebApp: { capable: true, title: 'HeatWave', statusBarStyle: 'default' },
  };
}

export const viewport: Viewport = { themeColor: '#ea580c' };

const body = Manrope({ subsets: ['latin'], variable: '--font-body' });
const heading = Sora({ subsets: ['latin'], variable: '--font-heading' });

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html className={`${body.variable} ${heading.variable}`} lang="es">
      <body className="min-h-dvh bg-sand font-sans text-zinc-900 antialiased">
        <div className="lg:flex">
          <SiteHeader />
          <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </div>
        </div>
        <DevBanner />
        <Pwa />
      </body>
    </html>
  );
}
