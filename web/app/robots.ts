import type { MetadataRoute } from 'next'
import { GOC_SITE } from '@/lib/domain/goc-site'

const GOC = GOC_SITE
const CHO_LAP_CHI_MUC = process.env.NEXT_PUBLIC_CHO_LAP_CHI_MUC === '1'

export default function robots(): MetadataRoute.Robots {
  if (!CHO_LAP_CHI_MUC) {
    return { rules: [{ userAgent: '*', disallow: '/' }] }
  }
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/quan-tri/', '/tai-khoan/', '/dang-nhap', '/dang-ky', '/api/'],
      },
    ],
    sitemap: `${GOC}/sitemap.xml`,
  }
}
