import './provocari.css'

export const metadata = {
  title: 'Provocări — Moms4Moms',
  description: 'Pornește o provocare sau intră în una cu fetele. Bifezi în fiecare zi și vă încurajați una pe alta.',
  manifest: '/provocari/app.webmanifest',
  appleWebApp: { capable: true, title: 'Provocări', statusBarStyle: 'default' },
  icons: { icon: '/provocari/icon-192.png', apple: '/provocari/apple-touch-icon.png' },
  openGraph: {
    title: 'Provocări — Moms4Moms',
    description: 'Pornește o provocare sau intră în una cu fetele. Bifezi în fiecare zi și vă încurajați una pe alta.',
    url: 'https://moms4moms.ro/provocari', siteName: 'Moms4Moms', locale: 'ro_RO', type: 'website',
    images: [{ url: '/provocari/icon-512.png', width: 512, height: 512 }],
  },
}
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#F1F4F5' }

export default function ProvocariLayout({ children }) {
  return (
    <>
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400..800&display=swap" />
      {children}
    </>
  )
}
