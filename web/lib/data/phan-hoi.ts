import { db } from '../db'

export const TRANG_THAI_PHAN_HOI = {
  MOI: 'Mới',
  DA_XEM: 'Đã xem',
  DA_XU_LY: 'Đã xử lý',
} as const
export type TrangThaiPhanHoi = keyof typeof TRANG_THAI_PHAN_HOI

export const LOAI_PHAN_HOI = {
  DANH_GIA: 'Đánh giá trải nghiệm',
  HO_TRO: 'Yêu cầu hỗ trợ',
} as const
export type LoaiPhanHoi = keyof typeof LOAI_PHAN_HOI

export const VAI_TRO_NHAN_PHAN_HOI = ['OPS_ADMIN', 'VERIFIER_SENIOR', 'VERIFIER'] as const

export async function baoPhanHoiMoi(fb: {
  id: string
  kind: string
  score: number | null
  message: string | null
  name: string | null
  path: string | null
}): Promise<number> {
  const nhanVien = await db.user.findMany({
    where: { OR: VAI_TRO_NHAN_PHAN_HOI.map((r) => ({ roles: { contains: r } })) },
    select: { id: true, roles: true },
  })

  const nhan = nhanVien.filter((u) =>
    u.roles.split(',').some((r) => (VAI_TRO_NHAN_PHAN_HOI as readonly string[]).includes(r.trim()))
  )
  if (!nhan.length) return 0

  const laDanhGia = fb.kind === 'DANH_GIA'
  const tieuDe = laDanhGia
    ? `Đánh giá mới${fb.score ? ` — ${fb.score}/5 sao` : ''}`
    : 'Yêu cầu hỗ trợ mới'

  const trich = fb.message
    ? fb.message.length > 140 ? `${fb.message.slice(0, 140)}…` : fb.message
    : laDanhGia ? '(không kèm lời nhắn)' : '(không mô tả thêm)'
  const nguoiGui = fb.name ? `${fb.name}: ` : ''
  const tai = fb.path ? ` · gửi từ ${fb.path}` : ''

  const soChuaXuLy = await db.feedback.count({ where: { status: 'MOI' } })
  const gop = soChuaXuLy > 1
  const tieuDeCuoi = gop ? `Có ${soChuaXuLy} góp ý mới` : tieuDe
  const thanCuoi = gop
    ? 'Mở trang Phản hồi để xem danh sách.'
    : `${nguoiGui}${trich}${tai}`

  for (const u of nhan) {
    const dangCho = await db.notification.findFirst({
      where: { userId: u.id, kind: 'NOI_BO', link: '/quan-tri/phan-hoi', readAt: null },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    })
    if (dangCho) {
      await db.notification.update({
        where: { id: dangCho.id },
        data: { title: tieuDeCuoi, body: thanCuoi, createdAt: new Date() },
      })
    } else {
      await db.notification.create({
        data: {
          userId: u.id, kind: 'NOI_BO',
          title: tieuDeCuoi, body: thanCuoi, link: '/quan-tri/phan-hoi',
        },
      })
    }
  }
  return nhan.length
}

export async function demPhanHoiMoi(): Promise<number> {
  return db.feedback.count({ where: { status: 'MOI' } })
}

export async function danhSachPhanHoi(loc: {
  trangThai?: TrangThaiPhanHoi
  loai?: LoaiPhanHoi
  soLuong?: number
}) {
  return db.feedback.findMany({
    where: {
      ...(loc.trangThai ? { status: loc.trangThai } : {}),
      ...(loc.loai ? { kind: loc.loai } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: Math.min(200, loc.soLuong ?? 100),
    select: {
      id: true, kind: true, score: true, message: true,
      name: true, phone: true, email: true, path: true,
      status: true, createdAt: true,
      user: { select: { id: true, fullName: true, phone: true } },
    },
  })
}

export async function demTheoTrangThai(): Promise<Record<string, number>> {
  const rows = await db.feedback.groupBy({ by: ['status'], _count: { _all: true } })
  return Object.fromEntries(rows.map((r) => [r.status, r._count._all]))
}
