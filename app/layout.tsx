import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Sora } from 'next/font/google'
import { Toaster } from 'sonner'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const sora = Sora({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-sora' })

export const metadata: Metadata = {
  title: 'GoRideBox · Tu envío y tu viaje, en el mismo lugar',
  description:
    'Mensajería local, paquetería pequeña y transporte de pasajeros en moto. Tarifas claras en efectivo y seguimiento en vivo.',
  applicationName: 'GoRideBox',
  appleWebApp: { capable: true, title: 'GoRideBox', statusBarStyle: 'black-translucent' },
  icons: { icon: '/images/logo.jpeg', apple: '/images/logo.jpeg' },
}

export const viewport: Viewport = {
  themeColor: '#030712',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${inter.variable} ${sora.variable} bg-background`}>
      <body className="antialiased">
        {children}
        <Toaster theme="dark" position="top-center" richColors closeButton />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
