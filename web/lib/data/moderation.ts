import 'server-only'
import { db } from '../db'

export const TRANG_THAI_TIN = {
  CONTENT_REVIEW: 'Chờ duyệt',
  PUBLISHED: 'Đang hiển thị',
  HIDDEN: 'Đã ẩn',
  DRAFT: 'Nháp',
  WAITING_PROPERTY: 'Chờ thẩm định',
  RESERVED: 'Đã đặt cọc',
  SOLD: 'Đã bán',
  EXPIRED: 'Hết hạn',
  DELETED: 'Đã xoá',
} as const

export const LY_DO_BAO_CAO: Record<string, string> = {
  FAKE: 'Tin giả',
  WRONG_PRICE: 'Sai giá',
  ALREADY_SOLD: 'Đã bán rồi',
  DUPLICATE: 'Trùng tin',
  SCAM: 'Lừa đảo',
  OTHER: 'Khác',
}

export type BoLocTin = {
  trangThai?: string
  coBaoCao?: boolean
  tuKhoa?: string
  trang?: number
}

const MOI_TRANG = 25

export async function layDanhSachKiemDuyet(loc: BoLocTin) {
  const trang = Math.max(1, loc.trang ?? 1)

  const where: Record<string, unknown> = {}
  if (loc.trangThai) where.status = loc.trangThai
  else if (!loc.tuKhoa) where.status = { not: 'DELETED' }
  if (loc.tuKhoa) {
    where.OR = [
      { title: { contains: loc.tuKhoa } },
      { code: { contains: loc.tuKhoa } },
      { contactPhone: { contains: loc.tuKhoa } },
    ]
  }
  if (loc.coBaoCao) where.reports = { some: { status: 'OPEN' } }

  const [items, tong, demTheoTrangThai, soBaoCaoMo] = await Promise.all([
    db.listing.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      skip: (trang - 1) * MOI_TRANG,
      take: MOI_TRANG,
      select: {
        id: true, code: true, slug: true, title: true, status: true,
        priceVnd: true, transactionType: true, publishedAt: true, createdAt: true,
        contactName: true, contactPhone: true,
        property: { select: { areaSqm: true, wardName: true, legalTier: true, legalStatus: true } },
        createdBy: { select: { id: true, fullName: true, phone: true } },
        reports: {
          where: { status: 'OPEN' },
          select: { id: true, reasonCode: true, note: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    }),
    db.listing.count({ where }),
    db.listing.groupBy({ by: ['status'], _count: true }),
    db.listingReport.count({ where: { status: 'OPEN' } }),
  ])

  return {
    items,
    tong,
    trang,
    soTrang: Math.max(1, Math.ceil(tong / MOI_TRANG)),
    demTheoTrangThai: Object.fromEntries(demTheoTrangThai.map((d) => [d.status, d._count])),
    soBaoCaoMo,
  }
}

export type TinKiemDuyet = Awaited<ReturnType<typeof layDanhSachKiemDuyet>>['items'][number]

export const VAI_TRO_NHAN_BAO_CAO = ['OPS_ADMIN', 'VERIFIER_SENIOR', 'VERIFIER'] as const

export async function baoTinBiBaoCao(tin: {
  listingId: string
  tieuDe: string
  lyDo: string
  ghiChu: string | null
  soNguoiBao: number
  daTamAn: boolean
}): Promise<number> {
  const nhanVien = await db.user.findMany({
    where: { OR: VAI_TRO_NHAN_BAO_CAO.map((r) => ({ roles: { contains: r } })) },
    select: { id: true, roles: true },
  })
  const nhan = nhanVien.filter((u) =>
    u.roles.split(',').some((r) => (VAI_TRO_NHAN_BAO_CAO as readonly string[]).includes(r.trim()))
  )
  if (!nhan.length) return 0

  const tenLyDo = LY_DO_BAO_CAO[tin.lyDo] ?? tin.lyDo
  const tieuDe = tin.daTamAn
    ? `Tin bị tạm ẩn do báo cáo — ${tenLyDo}`
    : `Tin bị báo cáo — ${tenLyDo}`

  const trich = tin.ghiChu
    ? tin.ghiChu.length > 140 ? `${tin.ghiChu.slice(0, 140)}…` : tin.ghiChu
    : '(không mô tả thêm)'
  const dem = tin.soNguoiBao > 1 ? ` · ${tin.soNguoiBao} người đã báo tin này` : ''

  await db.notification.createMany({
    data: nhan.map((u) => ({
      userId: u.id,
      kind: 'NOI_BO',
      title: tieuDe,
      body: `${tin.tieuDe} — ${trich}${dem}`,
      link: '/quan-tri/tin-dang?bao_cao=1',
    })),
  })
  return nhan.length
}
