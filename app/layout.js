import { Inter, Sora } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const sora = Sora({ subsets: ['latin'], weight: ['400', '600', '700', '800'], variable: '--font-sora', display: 'swap' })

export const metadata = {
  title: 'Brevet Booster',
  description: 'Ta formation en maths pour réussir le brevet : cours vidéo, fiches, flashcards et examens blancs.',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#E8ECF4',
}

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${inter.variable} ${sora.variable}`}>
      <body>{children}</body>
    </html>
  )
}
