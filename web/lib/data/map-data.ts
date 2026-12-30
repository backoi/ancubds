import { db } from '@/lib/db'
import { getPriceBenchmarkTheoPhuong } from './listings'
import { publicCoords } from '@/lib/domain/geo'

export type MapListing = {
  id: string
  slug: string
  title: string
  tx: 'SALE' | 'RENT'
  price: number
  area: number
  beds: number | null
  type: string
  wardName: string
  lat: number
  lng: number
  verified: boolean
  cover: string | null
}

export type GiaTheoPhuong = {
  name: string
  lat: number
  lng: number
  medianPerSqm: number
  count: number
}

export async function getMapData(tx: 'SALE' | 'RENT') {
  const [rows, phuongXa, bench] = await Promise.all([
    db.listing.findMany({
      where: { status: 'PUBLISHED', transactionType: tx },
      select: {
        id: true, slug: true, title: true, transactionType: true, priceVnd: true,
        property: {
          select: {
            areaSqm: true, bedrooms: true, propertyType: true, wardName: true,
            lat: true, lng: true, hideExactLocation: true, legalStatus: true,
            media: { select: { url: true, isCover: true }, orderBy: { sortOrder: 'asc' } },
          },
        },
      },
    }),
    db.location.findMany({ where: { level: 'WARD' }, select: { name: true, lat: true, lng: true } }),
    getPriceBenchmarkTheoPhuong(tx),
  ])

  const listings: MapListing[] = rows.map((l) => {
    const p = l.property
    const cover = p.media.find((m) => m.isCover) ?? p.media[0]
    return {
      id: l.id, slug: l.slug, title: l.title,
      tx: l.transactionType as 'SALE' | 'RENT',
      price: l.priceVnd, area: p.areaSqm, beds: p.bedrooms, type: p.propertyType,
      wardName: p.wardName,
      ...publicCoords(p.lat, p.lng, p.hideExactLocation),
      verified: p.legalStatus === 'VERIFIED',
      cover: cover?.url ?? null,
    }
  })

  const byName = new Map(bench.map((b) => [b.wardName, b]))
  const prices: GiaTheoPhuong[] = phuongXa
    .filter((d) => d.lat && d.lng && byName.has(d.name))
    .map((d) => ({
      name: d.name, lat: d.lat!, lng: d.lng!,
      medianPerSqm: byName.get(d.name)!.median,
      count: byName.get(d.name)!.count,
    }))

  return { listings, prices }
}
