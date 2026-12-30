import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Header } from '@/components/site/Header'
import { Footer } from '@/components/site/Footer'
import { SeoLinks } from '@/components/site/SeoLinks'
import { CookieConsent } from '@/components/site/CookieConsent'
import { TroGiup } from '@/components/site/TroGiup'
import { GOC_SITE } from '@/lib/domain/goc-site'

const GOC = GOC_SITE

const inter = Inter({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-sans',
})

export const metadata: Metadata = {
  metadataBase: new URL(GOC),
  title: {
    default: 'An Cư — Sàn giao dịch bất động sản đã kiểm tra pháp lý',
    template: '%s | An Cư',
  },
  description:
    'Mua bán, cho thuê nhà đất tại Hà Nội. Tài sản gắn nhãn “Đã xác thực” đã được sàn kiểm tra hồ sơ pháp lý và đối chiếu chủ sở hữu; tin chưa thẩm định được ghi rõ.',
  keywords: ['mua bán nhà đất', 'bất động sản Hà Nội', 'căn hộ chung cư', 'nhà riêng', 'sàn giao dịch bất động sản'],
  openGraph: { type: 'website', locale: 'vi_VN', siteName: 'An Cư' },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="min-h-dvh flex flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <SeoLinks />
        <Footer />
        <CookieConsent />
        <TroGiup />
      </body>
    </html>
  )
}
