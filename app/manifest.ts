import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'GoRideBox',
    short_name: 'GoRideBox',
    description: 'Tu envío y tu viaje, en el mismo lugar.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#030712',
    theme_color: '#030712',
    lang: 'es-CO',
    icons: [
      { src: '/images/logo.jpeg', sizes: '1024x1024', type: 'image/jpeg', purpose: 'any' },
    ],
  }
}
