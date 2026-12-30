import type { MetadataRoute } from 'next'
import { db } from '@/lib/db'
import { GOC_SITE } from '@/lib/domain/goc-site'

const GOC = GOC_SITE

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [tin, duAn, baiViet] = await Promise.all([
    db.listing.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true, publishedAt: true },
      orderBy: { publishedAt: 'desc' },
      take: 5000,
    }),
    db.project.findMany({ select: { slug: true } }),
    db.article.findMany({ where: { publishedAt: { not: undefined } }, select: { slug: true, publishedAt: true } }),
  ])

  const tinh: MetadataRoute.Sitemap = [
    '', '/nha-dat-ban', '/nha-dat-cho-thue', '/ban-do', '/du-an', '/tin-tuc',
    '/gia-nha-dat', '/moi-gioi', '/xac-thuc-nghia-la-gi', '/cong-cu/tinh-khoan-vay',
    '/gioi-thieu', '/quy-che-hoat-dong', '/chinh-sach-bao-mat', '/lien-he',
  ].map((p) => ({ url: `${GOC}${p}`, changeFrequency: 'daily' as const, priority: p === '' ? 1 : 0.7 }))

  return [
    ...tinh,
    ...tin.map((l) => ({
      url: `${GOC}/${l.slug}`,
      lastModified: l.publishedAt ?? undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...duAn.map((d) => ({ url: `${GOC}/du-an/${d.slug}`, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...baiViet.map((a) => ({
      url: `${GOC}/tin-tuc/${a.slug}`,
      lastModified: a.publishedAt ?? undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.4,
    })),
  ]
}
