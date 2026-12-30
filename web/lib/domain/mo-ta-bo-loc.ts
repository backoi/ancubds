import { db } from '@/lib/db'
import {
  AREA_BANDS, PRICE_BANDS_RENT, PRICE_BANDS_SALE,
  directionLabel, furnishingLabel, legalDocLabel, propertyTypeLabel,
} from './taxonomy'
import { formatPrice } from './format'

export type MoTaBoLoc = { nhan: string; manh?: boolean }

function nhieu(sp: URLSearchParams, ten: string): string[] {
  return sp.getAll(ten).flatMap((x) => x.split(',')).map((x) => x.trim()).filter(Boolean)
}

const TEN_TRANG: Record<string, string> = {
  '/nha-dat-ban': 'Nhà đất bán',
  '/nha-dat-cho-thue': 'Nhà đất cho thuê',
  '/tim-kiem': 'Tìm bằng câu nói thường',
  '/ban-do': 'Bản đồ',
  '/du-an': 'Dự án',
}

export async function moTaNhieuBoLoc(duongDans: string[]): Promise<MoTaBoLoc[][]> {
  const slugCan = new Set<string>()
  const daTach = duongDans.map((d) => {
    const u = new URL(d, 'http://x')
    for (const s of nhieu(u.searchParams, 'phuong')) slugCan.add(s)
    return u
  })

  const phuong = slugCan.size
    ? await db.location.findMany({
        where: { slug: { in: [...slugCan] } },
        select: { slug: true, name: true },
      })
    : []
  const tenPhuong = new Map(phuong.map((p) => [p.slug, p.name]))

  return daTach.map((u) => moTaMot(u, tenPhuong))
}

function moTaMot(u: URL, tenPhuong: Map<string, string>): MoTaBoLoc[] {
  const sp = u.searchParams
  const ra: MoTaBoLoc[] = []

  const trang = TEN_TRANG[u.pathname]
  if (trang) ra.push({ nhan: trang, manh: true })

  const q = sp.get('q')?.trim()
  if (q) ra.push({ nhan: `“${q}”`, manh: true })

  for (const loai of nhieu(sp, 'loai')) ra.push({ nhan: propertyTypeLabel(loai) })
  for (const s of nhieu(sp, 'phuong')) ra.push({ nhan: tenPhuong.get(s) ?? s })

  const bands = u.pathname === '/nha-dat-cho-thue' ? PRICE_BANDS_RENT : PRICE_BANDS_SALE
  const gia = bands.find((b) => b.slug === sp.get('gia'))
  if (gia) ra.push({ nhan: gia.label })
  else {
    const min = Number(sp.get('giamin')), max = Number(sp.get('giamax'))
    if (Number.isFinite(min) && min > 0 && Number.isFinite(max) && max > 0) ra.push({ nhan: `${formatPrice(min)}–${formatPrice(max)}` })
    else if (Number.isFinite(min) && min > 0) ra.push({ nhan: `Từ ${formatPrice(min)}` })
    else if (Number.isFinite(max) && max > 0) ra.push({ nhan: `Dưới ${formatPrice(max)}` })
  }

  const dt = AREA_BANDS.find((a) => a.slug === sp.get('dientich'))
  if (dt) ra.push({ nhan: dt.label })
  else {
    const min = Number(sp.get('dtmin')), max = Number(sp.get('dtmax'))
    if (Number.isFinite(min) && min > 0 && Number.isFinite(max) && max > 0) ra.push({ nhan: `${min}–${max} m²` })
    else if (Number.isFinite(min) && min > 0) ra.push({ nhan: `Từ ${min} m²` })
    else if (Number.isFinite(max) && max > 0) ra.push({ nhan: `Dưới ${max} m²` })
  }

  const pn = Number(sp.get('pn'))
  if (Number.isFinite(pn) && pn > 0) ra.push({ nhan: `Từ ${pn} phòng ngủ` })
  const wc = Number(sp.get('wc'))
  if (Number.isFinite(wc) && wc > 0) ra.push({ nhan: `Từ ${wc} WC` })

  for (const h of nhieu(sp, 'huong')) ra.push({ nhan: `Hướng ${directionLabel(h).toLowerCase()}` })
  for (const pl of nhieu(sp, 'phaply')) ra.push({ nhan: legalDocLabel(pl) })
  for (const nt of nhieu(sp, 'noithat')) ra.push({ nhan: furnishingLabel(nt) })
  if (sp.get('xac-thuc') === '1') ra.push({ nhan: 'Chỉ tin đã xác thực' })

  if (ra.length === 0 || (ra.length === 1 && ra[0].manh)) {
    ra.push({ nhan: 'Toàn bộ tin, không lọc thêm' })
  }
  return ra
}
