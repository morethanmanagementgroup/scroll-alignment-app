import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, Inter, Instrument_Serif, IBM_Plex_Mono } from 'next/font/google'
import './globals.css'
import AttributionCapture from '@/components/site/AttributionCapture'
import { Analytics } from '@vercel/analytics/react'
import { APP_URL } from '@/lib/siteConfig'

const display = Cormorant_Garamond({ subsets: ['latin'], weight: ['300', '400', '500', '600'], style: ['normal', 'italic'], variable: '--font-display', display: 'swap' })
const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
const brainz = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-brainz', display: 'swap' })
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: 'Scroll Alignment — Remember who you are.', template: '%s · Scroll Alignment' },
  description: 'Discover your personal blueprint, align your mind, body and spirit, and reconnect with the person you were always meant to become.',
  keywords: 'numerology, scroll alignment, daily alignment, life path, Chinese zodiac, spiritual development, self-awareness',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Scroll',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#080810',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${brainz.variable} ${mono.variable}`}>
      <head>
        <link rel="apple-touch-icon" href="/scroll-mark.svg" />
      </head>
      <body className="bg-scroll-black min-h-screen antialiased">
        <AttributionCapture />
        <Analytics />
        {children}
      </body>
    </html>
  )
}
