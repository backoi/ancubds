import type { Metadata } from 'next'
import { ListingSearchPage } from '@/components/listing/ListingSearchPage'
import { buildPageTitle, canonicalDanhSach, shouldIndex, type RawParams } from '@/lib/domain/search-params'
import { db } from '@/lib/db'
import { propertyTypeLabel, PRICE_BANDS_SALE } from '@/lib/domain/taxonomy'

export const revalidate = 600

export async function generateMetadata({
  searchParams,
}: { searchParams: Promise<RawParams> }): Promise<Metadata> {
  const sp = await searchParams
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

  const districtSlug = one(sp.phuong)
  const district = districtSlug
    ? await db.location.findFirst({ where: { slug: districtSlug, level: 'WARD' }, select: { name: true } })
    : null
  const typeCode = one(sp.loai)
  const bandLabel = PRICE_BANDS_SALE.find((b) => b.slug === one(sp.gia))?.label

  const { title, description } = buildPageTitle('SALE', {
    propertyTypeLabel: typeCode ? propertyTypeLabel(typeCode) : undefined,
    wardName: district?.name,
    bandLabel,
  })

  const index = shouldIndex(sp)
  return {
    title,
    description,
    robots: { index, follow: true },
    alternates: { canonical: canonicalDanhSach('/nha-dat-ban', sp) },
  }
}

export default async function Page({ searchParams }: { searchParams: Promise<RawParams> }) {
  const sp = await searchParams
  return <ListingSearchPage transactionType="SALE" params={sp} basePath="/nha-dat-ban" />
}
