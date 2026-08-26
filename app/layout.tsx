import type { Metadata } from 'next'
import './globals.css'
import './site.css'
import './graphics.css'
import './doc.css'
import './loud.css'
import './loud-pages.css'
import './hanko.css'
import { Texture } from './components/graphics.tsx'

const TITLE = 'Genzai · scored calls on stocks and crypto'
const DESC =
  'Analysts publish price targets nobody grades. Lock a call on stocks or crypto. Nobody can read it, not even this site. At 00:00 UTC every call opens at once and gets scored against the print.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  metadataBase: new URL('https://genzai.markets'),
  openGraph: {
    title: 'Genzai 現在',
    description: DESC,
    url: 'https://genzai.markets',
    siteName: 'Genzai',
    type: 'website',
    // The most recently opened epoch. Every shared link unfurls as that day's index.
    images: [{ url: '/api/card/index', width: 1200, height: 630, alt: 'The Genzai Index' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Genzai 現在',
    description: 'You can’t fake a sealed call. Everyone reveals at midnight.',
    images: ['/api/card/index'],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;600;700;800&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700;9..40,800;9..40,1000&family=JetBrains+Mono:wght@300;400;500;700&display=swap"
        />
      </head>
      <body>
        <Texture />
        {children}
      </body>
    </html>
  )
}
