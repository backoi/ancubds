import { db } from '../db'
import { WHERE_DA_XAC_THUC } from '../domain/trust'
import { distanceMeters } from '../domain/rng'
import type { SortCode } from '../domain/taxonomy'

export type ListingFilter = {
  transactionType?: 'SALE' | 'RENT'
  propertyTypes?: string[]
  wardIds?: string[]
  priceMin?: number
  priceMax?: number
  areaMin?: number
  areaMax?: number
  bedrooms?: number
  bathrooms?: number
  directions?: string[]
  legalDocTypes?: string[]
  furnishings?: string[]
  verifiedOnly?: boolean
  ownerOnly?: boolean
  hasVideo?: boolean
  projectId?: string
  q?: string
  bbox?: { north: number; south: number; east: number; west: number }
  sort?: SortCode
  page?: number
  perPage?: number
}

export type ListingCardData = Awaited<ReturnType<typeof searchListings>>['items'][number]

export const LISTING_SELECT = {
  id: true, slug: true, code: true, title: true, priceVnd: true, priceUnit: true,
  transactionType: true, status: true, publishedAt: true, negotiable: true,
  viewCount: true, saveCount: true, createdAt: true,
  contactName: true, contactPhone: true, hidePhone: true,
  createdById: true,
  property: {
    select: {
      id: true, code: true, propertyType: true, areaSqm: true,
      bedrooms: true, bathrooms: true, floors: true, direction: true,
      furnishing: true, legalDocType: true, frontageM: true, roadWidthM: true, balconyDir: true,
      addressLine: true, wardName: true, provinceName: true,
      lat: true, lng: true, hideExactLocation: true,
      legalStatus: true, verifiedAt: true, nationalCode: true, legalScore: true, legalTier: true,
      ownerId: true,
      location: { select: { id: true, name: true, slug: true } },
      project: { select: { id: true, name: true, slug: true } },
      media: {
        select: { url: true, kind: true, isCover: true, caption: true },
        orderBy: { sortOrder: 'asc' as const },
      },
    },
  },
} as const

export async function searchListings(f: ListingFilter) {
  const page = Math.max(1, f.page ?? 1)
  const perPage = Math.min(60, f.perPage ?? 20)

  const where: Record<string, unknown> = {
    status: 'PUBLISHED',
    ...(f.transactionType ? { transactionType: f.transactionType } : {}),
    ...(f.priceMin || f.priceMax
      ? { priceVnd: { ...(f.priceMin ? { gte: f.priceMin } : {}), ...(f.priceMax ? { lte: f.priceMax } : {}) } }
      : {}),
    property: {
      ...(f.propertyTypes?.length ? { propertyType: { in: f.propertyTypes } } : {}),
      ...(f.wardIds?.length ? { wardId: { in: f.wardIds } } : {}),
      ...(f.areaMin || f.areaMax
        ? { areaSqm: { ...(f.areaMin ? { gte: f.areaMin } : {}), ...(f.areaMax ? { lte: f.areaMax } : {}) } }
        : {}),
      ...(f.bedrooms ? { bedrooms: { gte: f.bedrooms } } : {}),
      ...(f.bathrooms ? { bathrooms: { gte: f.bathrooms } } : {}),
      ...(f.directions?.length ? { direction: { in: f.directions } } : {}),
      ...(f.legalDocTypes?.length ? { legalDocType: { in: f.legalDocTypes } } : {}),
      ...(f.furnishings?.length ? { furnishing: { in: f.furnishings } } : {}),
      ...(f.verifiedOnly ? WHERE_DA_XAC_THUC : {}),
      ...(f.projectId ? { projectId: f.projectId } : {}),
      ...(f.bbox
        ? {
            lat: { gte: f.bbox.south, lte: f.bbox.north },
            lng: { gte: f.bbox.west, lte: f.bbox.east },
          }
        : {}),
    },
  }

  if (f.q) {
    where.OR = [
      { title: { contains: f.q } },
      { description: { contains: f.q } },
      { property: { addressLine: { contains: f.q } } },
      { property: { wardName: { contains: f.q } } },
    ]
  }

  const xepTrongBoNho = !f.sort || f.sort === 'RELEVANT' || f.sort === 'PPSM_ASC'

  if (xepTrongBoNho) {
    const khoa = await db.listing.findMany({
      where: where as never,
      select: {
        id: true, priceVnd: true, publishedAt: true, viewCount: true,
        property: {
          select: {
            areaSqm: true, legalStatus: true, nationalCode: true,
            media: { select: { kind: true } },
          },
        },
      },
    })

    const xep =
      f.sort === 'PPSM_ASC'
        ? [...khoa].sort((a, b) => giaMoiM2(a) - giaMoiM2(b))
        : [...khoa].sort((a, b) => relevanceScore(b) - relevanceScore(a))

    const soTrang = Math.max(1, Math.ceil(xep.length / perPage))
    const trang = Math.min(page, soTrang)
    const maTrang = xep.slice((trang - 1) * perPage, trang * perPage).map((x) => x.id)
    const nap = await db.listing.findMany({
      where: { id: { in: maTrang } },
      select: LISTING_SELECT,
    })
    const theoMa = new Map(nap.map((x) => [x.id, x]))
    const items = maTrang.map((id) => theoMa.get(id)!).filter(Boolean)

    return { items, total: khoa.length, page: trang, perPage, totalPages: soTrang }
  }

  const total = await db.listing.count({ where: where as never })
  const soTrang = Math.max(1, Math.ceil(total / perPage))
  const trang = Math.min(page, soTrang)

  const items = await db.listing.findMany({
    where: where as never,
    select: LISTING_SELECT,
    orderBy: buildOrderBy(f.sort),
    skip: (trang - 1) * perPage,
    take: perPage,
  })

  return { items, total, page: trang, perPage, totalPages: soTrang }
}

function buildOrderBy(sort?: SortCode) {
  switch (sort) {
    case 'NEWEST': return [{ publishedAt: 'desc' as const }]
    case 'PRICE_ASC': return [{ priceVnd: 'asc' as const }]
    case 'PRICE_DESC': return [{ priceVnd: 'desc' as const }]
    case 'AREA_DESC': return [{ property: { areaSqm: 'desc' as const } }]
    default: return [{ publishedAt: 'desc' as const }]
  }
}

function giaMoiM2(l: { priceVnd: number; property: { areaSqm: number } }): number {
  return l.property.areaSqm > 0 ? l.priceVnd / l.property.areaSqm : Number.MAX_SAFE_INTEGER
}

function relevanceScore(l: {
  property: { legalStatus: string; media: { kind: string }[]; nationalCode: string | null }
  publishedAt: Date | null
  viewCount: number
}): number {
  let s = 0
  if (l.property.legalStatus === 'VERIFIED') s += 40
  if (l.property.nationalCode) s += 8
  const imgs = l.property.media.filter((m) => m.kind === 'IMAGE').length
  s += Math.min(12, imgs * 1.5)
  if (l.property.media.some((m) => m.kind === 'VIDEO')) s += 6
  if (l.publishedAt) {
    const days = (Date.now() - l.publishedAt.getTime()) / 86400000
    s += Math.max(0, 20 - (days / 45) * 20)
  }
  s += Math.min(8, Math.log10(l.viewCount + 1) * 3)
  return s
}

export async function demTinTheoPhuong(
  transactionType?: 'SALE' | 'RENT',
  propertyType?: string
): Promise<Map<string, number>> {
  const rows = await db.property.groupBy({
    by: ['wardId'],
    where: {
      wardId: { not: null },
      ...(propertyType ? { propertyType } : {}),
      listings: { some: { status: 'PUBLISHED', ...(transactionType ? { transactionType } : {}) } },
    },
    _count: { _all: true },
  })
  return new Map(rows.filter((r) => r.wardId).map((r) => [r.wardId as string, r._count._all]))
}

export async function getTinCuaNguoiDang(userId: string) {
  return db.listing.findMany({
    where: { createdById: userId, status: 'PUBLISHED' },
    select: LISTING_SELECT,
    orderBy: [{ publishedAt: 'desc' }],
  })
}

export async function getListingBySlug(slug: string) {
  return db.listing.findUnique({
    where: { slug },
    select: {
      ...LISTING_SELECT,
      description: true,
      descriptionDraft: true,
      descriptionConfirmedAt: true,
      contactCount: true,
      reportCount: true,
      expiresAt: true,
      priceHistory: { select: { priceVnd: true, changedAt: true, note: true }, orderBy: { changedAt: 'asc' } },
      createdBy: {
        select: {
          id: true, fullName: true, phone: true, avatarUrl: true, roles: true, kycStatus: true,
          agentProfile: { select: { verified: true, yearsExp: true, dealsClosed: true, rating: true, licenseNo: true, bio: true } },
          org: { select: { name: true, kind: true } },
        },
      },
    },
  })
}

export async function getSimilarListings(listing: {
  id: string
  priceVnd: number
  transactionType: string
  property: { propertyType: string; wardName: string }
}, take = 8) {
  return db.listing.findMany({
    where: {
      id: { not: listing.id },
      status: 'PUBLISHED',
      transactionType: listing.transactionType,
      priceVnd: { gte: listing.priceVnd * 0.7, lte: listing.priceVnd * 1.3 },
      property: {
        propertyType: listing.property.propertyType,
        wardName: listing.property.wardName,
      },
    },
    select: LISTING_SELECT,
    orderBy: { publishedAt: 'desc' },
    take,
  })
}

export async function getNearbyPois(lat: number, lng: number, radiusM = 3000) {
  const all = await db.poi.findMany()
  return all
    .map((p) => ({ ...p, distanceM: Math.round(distanceMeters(lat, lng, p.lat, p.lng)) }))
    .filter((p) => p.distanceM <= radiusM)
    .sort((a, b) => a.distanceM - b.distanceM)
}

export async function getPriceBenchmarkTheoPhuong(transactionType: 'SALE' | 'RENT' = 'SALE') {
  const rows = await db.listing.findMany({
    where: { status: 'PUBLISHED', transactionType },
    select: { priceVnd: true, property: { select: { areaSqm: true, wardName: true, propertyType: true } } },
  })

  const groups = new Map<string, { ppsm: number[]; tong: number[]; dienTich: number[] }>()
  for (const r of rows) {
    if (!r.property.areaSqm) continue
    const key = r.property.wardName
    if (!groups.has(key)) groups.set(key, { ppsm: [], tong: [], dienTich: [] })
    const g = groups.get(key)!
    g.ppsm.push(r.priceVnd / r.property.areaSqm)
    g.tong.push(r.priceVnd)
    g.dienTich.push(r.property.areaSqm)
  }

  const phanVi = (xs: number[], q: number) => xs[Math.floor(xs.length * q)]

  return [...groups.entries()]
    .map(([wardName, g]) => {
      const ppsm = g.ppsm.sort((a, b) => a - b)
      const tong = g.tong.sort((a, b) => a - b)
      const dt = g.dienTich.sort((a, b) => a - b)
      return {
        wardName,
        count: ppsm.length,
        median: phanVi(ppsm, 0.5),
        p25: phanVi(ppsm, 0.25),
        p75: phanVi(ppsm, 0.75),
        min: ppsm[0],
        max: ppsm[ppsm.length - 1],
        medianTong: phanVi(tong, 0.5),
        p25Tong: phanVi(tong, 0.25),
        p75Tong: phanVi(tong, 0.75),
        medianDienTich: phanVi(dt, 0.5),
      }
    })
    .sort((a, b) => b.median - a.median)
}
