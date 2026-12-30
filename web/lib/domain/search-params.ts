import type { ListingFilter } from '../data/listings'
import {
  AREA_BANDS, DIRECTIONS, FURNISHING, LEGAL_DOC_TYPES, PRICE_BANDS_RENT, PRICE_BANDS_SALE,
  PROPERTY_TYPES, SORT_OPTIONS, type SortCode,
} from './taxonomy'

export type RawParams = Record<string, string | string[] | undefined>

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const many = (v: string | string[] | undefined) =>
  !v ? [] : Array.isArray(v) ? v.flatMap((x) => x.split(',')) : v.split(',')

function locTheoDanhMuc(ds: string[], hopLe: Set<string>): string[] {
  return ds.filter((x) => hopLe.has(x))
}

const MA_LOAI = new Set(PROPERTY_TYPES.map((x) => x.code))
const MA_HUONG = new Set(DIRECTIONS.map((x) => x.code))
const MA_PHAP_LY = new Set(LEGAL_DOC_TYPES.map((x) => x.code))
const MA_NOI_THAT = new Set(FURNISHING.map((x) => x.code))
const MA_SAP_XEP = new Set<string>(SORT_OPTIONS.map((x) => x.code))

export function parseSearchParams(
  sp: RawParams,
  transactionType: 'SALE' | 'RENT',
  wardSlugToId: Map<string, string>
): ListingFilter {
  const bands = transactionType === 'SALE' ? PRICE_BANDS_SALE : PRICE_BANDS_RENT
  const band = bands.find((b) => b.slug === one(sp.gia))
  const areaBand = AREA_BANDS.find((a) => a.slug === one(sp.dientich))

  const wardIds = many(sp.phuong)
    .map((s) => wardSlugToId.get(s))
    .filter((x): x is string => !!x)

  return {
    transactionType,
    propertyTypes: locTheoDanhMuc(many(sp.loai), MA_LOAI),
    wardIds,
    priceMin: band?.min ?? numOr(one(sp.giamin)),
    priceMax: band?.max ?? numOr(one(sp.giamax)),
    areaMin: areaBand?.min ?? numOr(one(sp.dtmin)),
    areaMax: areaBand?.max ?? numOr(one(sp.dtmax)),
    bedrooms: numOr(one(sp.pn)),
    bathrooms: numOr(one(sp.wc)),
    directions: locTheoDanhMuc(many(sp.huong), MA_HUONG),
    legalDocTypes: locTheoDanhMuc(many(sp.phaply), MA_PHAP_LY),
    furnishings: locTheoDanhMuc(many(sp.noithat), MA_NOI_THAT),
    verifiedOnly: one(sp['xac-thuc']) === '1',
    q: one(sp.q),
    sort: MA_SAP_XEP.has(one(sp['sap-xep']) ?? '') ? (one(sp['sap-xep']) as SortCode) : 'RELEVANT',
    page: Math.max(1, Number(one(sp.trang) ?? 1) || 1),
    perPage: 20,
  }
}

function numOr(v?: string): number | undefined {
  if (!v) return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

export function buildQuery(current: RawParams, changes: Record<string, string | string[] | null>): string {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(current)) {
    if (v === undefined || k === 'trang') continue
    const arr = Array.isArray(v) ? v : [v]
    arr.forEach((x) => x && p.append(k, x))
  }
  for (const [k, v] of Object.entries(changes)) {
    p.delete(k)
    if (v === null) continue
    const arr = Array.isArray(v) ? v : [v]
    arr.forEach((x) => x && p.append(k, x))
  }
  const s = p.toString()
  return s ? `?${s}` : ''
}

export function shouldIndex(sp: RawParams): boolean {
  const indexable = new Set(['phuong', 'loai', 'gia', 'pn'])
  const keys = Object.keys(sp).filter((k) => sp[k] !== undefined && k !== 'trang')
  if (keys.some((k) => !indexable.has(k))) return false
  if (many(sp.phuong).length > 1) return false
  if (many(sp.loai).length > 1) return false
  return true
}

export function buildPageTitle(
  transactionType: 'SALE' | 'RENT',
  opts: { propertyTypeLabel?: string; wardName?: string; bandLabel?: string; total?: number }
): { h1: string; title: string; description: string } {
  const verb = transactionType === 'SALE' ? 'Bán' : 'Cho thuê'
  const what = opts.propertyTypeLabel ? opts.propertyTypeLabel.toLowerCase() : 'nhà đất'
  const where = opts.wardName ? ` tại ${opts.wardName}, Hà Nội` : ' tại Hà Nội'
  const band = opts.bandLabel ? ` giá ${opts.bandLabel.toLowerCase()}` : ''

  const h1 = `${verb} ${what}${where}${band}`
  return {
    h1,
    title: `${h1}${opts.total ? ` — ${opts.total} tin` : ''}`,
    description:
      `Danh sách ${what}${where}${band}. ` +
      `Tài sản được sàn kiểm tra giấy tờ sở hữu và đối chiếu chủ sở hữu trước khi đăng. ` +
      `Cập nhật liên tục, có bộ lọc theo diện tích, số phòng, hướng và tình trạng pháp lý.`,
  }
}

export function canonicalDanhSach(base: string, sp: RawParams): string {
  if (!shouldIndex(sp)) return base

  const u = new URLSearchParams()
  for (const k of ['phuong', 'loai', 'gia', 'pn'] as const) {
    const v = one(sp[k])
    if (v) u.set(k, v)
  }
  const q = u.toString()
  return q ? `${base}?${q}` : base
}
