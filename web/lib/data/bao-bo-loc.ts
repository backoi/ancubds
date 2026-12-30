import 'server-only'
import { db } from '@/lib/db'
import { xepTheoTen } from '@/lib/domain/sort-vi'
import { parseSearchParams, type RawParams } from '@/lib/domain/search-params'
import { searchListings } from './listings'
import { formatArea, formatPriceByTx } from '@/lib/domain/format'
import { guiMail } from '@/lib/mail/gui-mail'

const CACH_NHAU_GIO: Record<string, number> = {
  INSTANT: 1,
  DAILY: 20,
  WEEKLY: 24 * 6.5,
}

const TOI_DA_TIN = 5

type KetQua = { daXet: number; daGui: number; tinMoi: number; boQua: number }

export function baoDuoc(duongDan: string): 'SALE' | 'RENT' | null {
  try {
    const u = new URL(duongDan, 'http://x')
    if (u.pathname === '/nha-dat-ban') return 'SALE'
    if (u.pathname === '/nha-dat-cho-thue') return 'RENT'
    return null
  } catch {
    return null
  }
}

export async function guiBaoBoLoc(now = new Date()): Promise<KetQua> {
  const ds = await db.savedSearch.findMany({
    where: { alertFreq: { not: 'OFF' } },
    select: {
      id: true, name: true, queryJson: true, alertFreq: true,
      createdAt: true, lastNotifiedAt: true,
      user: { select: { id: true, email: true, fullName: true } },
    },
  })

  const kq: KetQua = { daXet: ds.length, daGui: 0, tinMoi: 0, boQua: 0 }
  if (ds.length === 0) return kq

  const wardRows = await db.location.findMany({
    where: { level: 'WARD' },
    select: { id: true, name: true, slug: true },
    orderBy: { name: 'asc' },
  }).then(xepTheoTen)
  const slugToId = new Map(wardRows.map((d) => [d.slug, d.id]))

  for (const bl of ds) {
    if (!bl.user.email) { kq.boQua++; continue }

    const cach = CACH_NHAU_GIO[bl.alertFreq]
    if (!cach) { kq.boQua++; continue }

    const tu = bl.lastNotifiedAt ?? bl.createdAt
    if (now.getTime() - tu.getTime() < cach * 3600_000) { kq.boQua++; continue }

    let duongDan: string
    try {
      duongDan = JSON.parse(bl.queryJson)?.duongDan
    } catch { kq.boQua++; continue }
    if (typeof duongDan !== 'string') { kq.boQua++; continue }

    const tx = baoDuoc(duongDan)
    if (!tx) { kq.boQua++; continue }

    const u = new URL(duongDan, 'http://x')
    const tho: RawParams = {}
    for (const k of new Set(u.searchParams.keys())) {
      const v = u.searchParams.getAll(k)
      tho[k] = v.length > 1 ? v : v[0]
    }

    const loc = parseSearchParams(tho, tx, slugToId)
    const kqTim = await searchListings({ ...loc, sort: 'NEWEST', page: 1, perPage: 50 })
    const moi = kqTim.items.filter((l) => l.publishedAt && l.publishedAt > tu)
    if (moi.length === 0) {
      await db.savedSearch.update({ where: { id: bl.id }, data: { lastNotifiedAt: now } })
      continue
    }

    const goc = process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000'
    const hien = moi.slice(0, TOI_DA_TIN)
    const dong = hien.map((l) => {
      const p = l.property
      return `• ${l.title}\n  ${formatPriceByTx(l.priceVnd, l.transactionType)} · ${formatArea(p.areaSqm)} · ${p.wardName}\n  ${goc}/${l.slug}`
    }).join('\n\n')
    const conLai = moi.length > hien.length
      ? `\n\nCòn ${moi.length - hien.length} tin nữa khớp bộ lọc này.`
      : ''

    const text =
      `Chào ${bl.user.fullName},\n\n` +
      `Có ${moi.length} tin mới khớp bộ lọc “${bl.name}” của bạn:\n\n` +
      `${dong}${conLai}\n\n` +
      `Xem toàn bộ bộ lọc: ${goc}${duongDan}\n` +
      `Đổi tần suất báo hoặc bỏ lưu: ${goc}/tai-khoan/da-luu\n\n` +
      `An Cư — sàn giao dịch bất động sản Hà Nội`

    try {
      await guiMail({
        den: bl.user.email,
        tieuDe: `${moi.length} tin mới khớp “${bl.name}”`,
        text,
      })
    } catch {
      kq.boQua++
      continue
    }

    await db.savedSearch.update({ where: { id: bl.id }, data: { lastNotifiedAt: now } })
    kq.daGui++
    kq.tinMoi += moi.length
  }

  return kq
}
