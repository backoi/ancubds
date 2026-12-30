import { db } from '@/lib/db'
import { LISTING_SELECT, type ListingCardData } from './listings'

export type SavedChange =
  | { kind: 'REMOVED'; label: string }
  | { kind: 'PRICE_DOWN' | 'PRICE_UP'; label: string; deltaVnd: number }
  | { kind: 'VERIFIED'; label: string }

export type SavedListing = {
  savedAt: Date
  listing: ListingCardData
  changes: SavedChange[]
}

export async function countSaved(userId: string) {
  return db.savedItem.count({ where: { userId } })
}

export async function getSavedListings(userId: string): Promise<SavedListing[]> {
  const rows = await db.savedItem.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true, listing: { select: LISTING_SELECT } },
  })
  if (rows.length === 0) return []

  const history = await db.listingPriceHistory.findMany({
    where: { listingId: { in: rows.map((r) => r.listing.id) } },
    select: { listingId: true, priceVnd: true, changedAt: true },
    orderBy: { changedAt: 'asc' },
  })
  const byListing = new Map<string, { priceVnd: number; changedAt: Date }[]>()
  for (const h of history) {
    const arr = byListing.get(h.listingId) ?? []
    arr.push(h)
    byListing.set(h.listingId, arr)
  }

  return rows.map(({ createdAt: savedAt, listing }) => {
    const changes: SavedChange[] = []

    if (listing.status !== 'PUBLISHED') {
      changes.push({ kind: 'REMOVED', label: 'Tin không còn hiển thị trên sàn' })
    }

    const marks = byListing.get(listing.id) ?? []
    let priceAtSave: number | null = null
    for (const m of marks) {
      if (m.changedAt <= savedAt) priceAtSave = m.priceVnd
      else break
    }
    if (priceAtSave !== null && priceAtSave !== listing.priceVnd) {
      const delta = listing.priceVnd - priceAtSave
      changes.push(
        delta < 0
          ? { kind: 'PRICE_DOWN', label: 'Giảm giá sau khi bạn lưu', deltaVnd: delta }
          : { kind: 'PRICE_UP', label: 'Tăng giá sau khi bạn lưu', deltaVnd: delta }
      )
    }

    const verifiedAt = listing.property.verifiedAt
    if (verifiedAt && verifiedAt > savedAt) {
      changes.push({ kind: 'VERIFIED', label: 'Đã qua thẩm định pháp lý sau khi bạn lưu' })
    }

    return { savedAt, listing, changes }
  })
}
