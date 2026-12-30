import 'server-only'
import { db } from '../db'
import { TRANG_THAI_TIN } from './moderation'

const LECH_VN_MS = 7 * 3600_000

function ngayVN(d: Date): string {
  return new Date(d.getTime() + LECH_VN_MS).toISOString().slice(0, 10)
}

function thangVN(d: Date): string {
  return ngayVN(d).slice(0, 7)
}

export type DiemThoiGian = { moc: string; soTin: number; soDuyet: number }

function dungTrucNgay(soNgay: number): string[] {
  const hom_nay = new Date()
  return Array.from({ length: soNgay }, (_, i) => {
    const d = new Date(hom_nay.getTime() - (soNgay - 1 - i) * 86400_000)
    return ngayVN(d)
  })
}

function dungTrucThang(soThang: number): string[] {
  const n = new Date(Date.now() + LECH_VN_MS)
  return Array.from({ length: soThang }, (_, i) => {
    const d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() - (soThang - 1 - i), 1))
    return d.toISOString().slice(0, 7)
  })
}

export async function thongKeTinDang(opts: { soNgay?: number; soThang?: number } = {}) {
  const soNgay = opts.soNgay ?? 30
  const soThang = opts.soThang ?? 12

  const tuNgay = new Date(Date.now() - (soNgay + 1) * 86400_000)
  const tuThang = new Date(Date.now() - (soThang + 1) * 31 * 86400_000)
  const som = tuNgay < tuThang ? tuNgay : tuThang

  const [rows, theoTrangThai, theoGiaoDich, tongTin] = await Promise.all([
    db.listing.findMany({
      where: { createdAt: { gte: som } },
      select: { createdAt: true, publishedAt: true },
    }),
    db.listing.groupBy({ by: ['status'], _count: { _all: true } }),
    db.listing.groupBy({ by: ['transactionType'], where: { status: 'PUBLISHED' }, _count: { _all: true } }),
    db.listing.count(),
  ])

  const gom = (khoa: (d: Date) => string, truc: string[]) => {
    const dang = new Map(truc.map((m) => [m, 0]))
    const duyet = new Map(truc.map((m) => [m, 0]))
    for (const r of rows) {
      const kDang = khoa(r.createdAt)
      if (dang.has(kDang)) dang.set(kDang, dang.get(kDang)! + 1)
      if (r.publishedAt) {
        const kDuyet = khoa(r.publishedAt)
        if (duyet.has(kDuyet)) duyet.set(kDuyet, duyet.get(kDuyet)! + 1)
      }
    }
    return truc.map((moc): DiemThoiGian => ({ moc, soTin: dang.get(moc)!, soDuyet: duyet.get(moc)! }))
  }

  const theoNgay = gom(ngayVN, dungTrucNgay(soNgay))
  const theoThang = gom(thangVN, dungTrucThang(soThang))

  const homNay = ngayVN(new Date())
  const congDon = (ds: DiemThoiGian[], n: number) =>
    ds.slice(-n).reduce((s, x) => s + x.soTin, 0)

  return {
    theoNgay,
    theoThang,
    tomTat: {
      homNay: theoNgay.find((x) => x.moc === homNay)?.soTin ?? 0,
      bayNgay: congDon(theoNgay, 7),
      bamuoiNgay: congDon(theoNgay, 30),
      tong: tongTin,
    },
    theoTrangThai: theoTrangThai
      .map((r) => ({
        ma: r.status,
        ten: TRANG_THAI_TIN[r.status as keyof typeof TRANG_THAI_TIN] ?? r.status,
        so: r._count._all,
      }))
      .sort((a, b) => b.so - a.so),
    theoGiaoDich: theoGiaoDich.map((r) => ({
      ma: r.transactionType,
      ten: r.transactionType === 'SALE' ? 'Nhà đất bán' : 'Nhà đất cho thuê',
      so: r._count._all,
    })),
  }
}

export type ThongKeTinDang = Awaited<ReturnType<typeof thongKeTinDang>>
