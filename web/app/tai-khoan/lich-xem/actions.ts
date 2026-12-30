'use server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { conChoLienHe } from '@/lib/domain/listing-access'
import { writeAudit } from '@/lib/data/legal'
import { ipNguoiGui } from '@/lib/auth/ip'
import { formatLichHen } from '@/lib/domain/format'

const MUI_GIO_LECH = '+07:00'
const TOI_DA_NGAY = 60
const SOM_NHAT_GIO = 2
const TOI_DA_MOI_NGAY = 10

async function baoChoBenKia(nhan: {
  userId: string
  tieuDe: string
  than: string
}): Promise<void> {
  await db.notification.create({
    data: {
      userId: nhan.userId,
      kind: 'LIEN_HE',
      title: nhan.tieuDe,
      body: nhan.than,
      link: '/tai-khoan/lich-xem',
    },
  }).catch(() => 0)
}

type KetQua = { ok: boolean; loi?: string }
const KHONG_THAY: KetQua = { ok: false, loi: 'Không tìm thấy lịch hẹn này' }

const DANG_MO = ['REQUESTED', 'CONFIRMED', 'RESCHEDULED']

function ghepGio(ngay: string, gio: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay) || !/^\d{2}:\d{2}$/.test(gio)) return null
  const d = new Date(`${ngay}T${gio}:00${MUI_GIO_LECH}`)
  return Number.isNaN(d.getTime()) ? null : d
}

function kiemGio(d: Date): string | null {
  const now = Date.now()
  if (d.getTime() < now + SOM_NHAT_GIO * 3600_000) {
    return `Chọn giờ cách hiện tại ít nhất ${SOM_NHAT_GIO} tiếng để bên kia kịp trả lời.`
  }
  if (d.getTime() > now + TOI_DA_NGAY * 86400_000) {
    return `Chỉ đặt lịch trong vòng ${TOI_DA_NGAY} ngày tới.`
  }
  return null
}

export async function datLichXem(
  listingId: string, ngay: string, gio: string, ghiChu: string,
): Promise<KetQua> {
  const user = await getSessionUser()
  if (!user) return { ok: false, loi: 'Cần đăng nhập để đặt lịch' }
  if (typeof listingId !== 'string' || !listingId) return KHONG_THAY

  const khi = ghepGio(ngay, gio)
  if (!khi) return { ok: false, loi: 'Chọn ngày và giờ hẹn' }
  const loiGio = kiemGio(khi)
  if (loiGio) return { ok: false, loi: loiGio }

  const chu = ghiChu.trim()
  if (chu.length > 500) return { ok: false, loi: 'Lời nhắn tối đa 500 ký tự' }

  const tin = await db.listing.findUnique({
    where: { id: listingId },
    select: { id: true, code: true, title: true, status: true, createdById: true },
  })
  if (!tin) return KHONG_THAY
  if (!conChoLienHe(tin.status)) return { ok: false, loi: 'Tin này không còn nhận liên hệ' }
  if (tin.createdById === user.id) return { ok: false, loi: 'Đây là tin của bạn' }

  const dangCo = await db.viewing.findFirst({
    where: { listingId, buyerId: user.id, status: { in: DANG_MO } },
    select: { id: true },
  })
  if (dangCo) {
    return { ok: false, loi: 'Bạn đã có một lịch hẹn đang mở cho tin này. Xem ở mục Lịch xem nhà.' }
  }

  const tuHomNay = new Date(Date.now() - 86400_000)
  const demHomNay = await db.viewing.count({
    where: { buyerId: user.id, createdAt: { gte: tuHomNay } },
  })
  if (demHomNay >= TOI_DA_MOI_NGAY) {
    return { ok: false, loi: `Bạn đã đặt ${TOI_DA_MOI_NGAY} lịch trong 24 giờ qua. Thử lại vào ngày mai.` }
  }

  const lich = await db.viewing.create({
    data: { listingId, buyerId: user.id, scheduledAt: khi, note: chu || null, status: 'REQUESTED' },
    select: { id: true },
  })

  await writeAudit({
    actorId: user.id,
    actorRole: 'BUYER',
    action: 'VIEWING_REQUESTED',
    resourceType: 'Viewing',
    resourceId: lich.id,
    afterJson: { listingCode: tin.code, scheduledAt: khi.toISOString() },
    ip: await ipNguoiGui(),
  }).catch(() => 0)

  await baoChoBenKia({
    userId: tin.createdById,
    tieuDe: 'Có khách muốn xem nhà',
    than: `${user.fullName} đề nghị xem tin ${tin.code} — ${formatLichHen(khi)}. `
      + 'Vào Lịch xem nhà để đồng ý hoặc đề nghị giờ khác.',
  })

  revalidatePath('/tai-khoan/lich-xem')
  return { ok: true }
}

type VaiTro = {
  lich: {
    id: string; status: string; buyerId: string; listingId: string
    scheduledAt: Date
    maTin: string
    chuTinId: string
  }
  laChu: boolean
  laKhach: boolean
}

async function layVaiTro(viewingId: string, userId: string): Promise<VaiTro | null> {
  if (typeof viewingId !== 'string' || !viewingId) return null
  const lich = await db.viewing.findUnique({
    where: { id: viewingId },
    select: {
      id: true, status: true, buyerId: true, listingId: true, scheduledAt: true,
      listing: { select: { createdById: true, code: true } },
    },
  })
  if (!lich) return null
  const laChu = lich.listing.createdById === userId
  const laKhach = lich.buyerId === userId
  if (!laChu && !laKhach) return null
  return {
    lich: {
      id: lich.id, status: lich.status, buyerId: lich.buyerId, listingId: lich.listingId,
      scheduledAt: lich.scheduledAt, maTin: lich.listing.code, chuTinId: lich.listing.createdById,
    },
    laChu, laKhach,
  }
}

async function doiTrangThai(
  viewingId: string,
  sang: string,
  opts: {
    tuCac: string[]
    ai: 'CHU' | 'KHACH' | 'CA_HAI'
    hanhDong: string
    gioMoi?: Date
    ketQua?: string | null
    loiSai?: string
    tin?: ((ten: string, maTin: string, khi: Date) => { tieuDe: string; than: string }) | null
  },
): Promise<KetQua> {
  const user = await getSessionUser()
  if (!user) return { ok: false, loi: 'Cần đăng nhập' }

  const v = await layVaiTro(viewingId, user.id)
  if (!v) return KHONG_THAY
  if (opts.ai === 'CHU' && !v.laChu) return { ok: false, loi: 'Chỉ chủ tin làm được việc này' }
  if (opts.ai === 'KHACH' && !v.laKhach) return { ok: false, loi: 'Chỉ người đặt lịch làm được việc này' }
  if (!opts.tuCac.includes(v.lich.status)) {
    return { ok: false, loi: opts.loiSai ?? 'Lịch hẹn đã đổi trạng thái, tải lại trang để xem mới nhất.' }
  }

  const kq = await db.viewing.updateMany({
    where: { id: viewingId, status: { in: opts.tuCac } },
    data: {
      status: sang,
      ...(opts.gioMoi ? { scheduledAt: opts.gioMoi } : {}),
      ...(opts.ketQua !== undefined ? { outcome: opts.ketQua } : {}),
    },
  })
  if (kq.count === 0) return { ok: false, loi: 'Lịch hẹn vừa được bên kia cập nhật. Tải lại trang.' }

  if (opts.tin) {
    const soan = opts.tin(user.fullName, v.lich.maTin, opts.gioMoi ?? v.lich.scheduledAt)
    await baoChoBenKia({
      userId: v.laChu ? v.lich.buyerId : v.lich.chuTinId,
      tieuDe: soan.tieuDe,
      than: soan.than,
    })
  }

  await writeAudit({
    actorId: user.id,
    actorRole: v.laChu ? 'OWNER' : 'BUYER',
    action: opts.hanhDong,
    resourceType: 'Viewing',
    resourceId: viewingId,
    beforeJson: { status: v.lich.status },
    afterJson: { status: sang, ...(opts.gioMoi ? { scheduledAt: opts.gioMoi.toISOString() } : {}) },
    ip: await ipNguoiGui(),
  }).catch(() => 0)

  revalidatePath('/tai-khoan/lich-xem')
  return { ok: true }
}

export async function xacNhanLich(viewingId: string): Promise<KetQua> {
  return doiTrangThai(viewingId, 'CONFIRMED', {
    tuCac: ['REQUESTED'], ai: 'CHU', hanhDong: 'VIEWING_CONFIRMED',
    tin: (ten, maTin, khi) => ({
      tieuDe: 'Lịch xem nhà đã được xác nhận',
      than: `${ten} đồng ý cho bạn xem tin ${maTin} — ${formatLichHen(khi)}.`,
    }),
  })
}

export async function doiGioLich(viewingId: string, ngay: string, gio: string): Promise<KetQua> {
  const khi = ghepGio(ngay, gio)
  if (!khi) return { ok: false, loi: 'Chọn ngày và giờ mới' }
  const loiGio = kiemGio(khi)
  if (loiGio) return { ok: false, loi: loiGio }
  return doiTrangThai(viewingId, 'RESCHEDULED', {
    tuCac: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED'], ai: 'CHU',
    hanhDong: 'VIEWING_RESCHEDULED', gioMoi: khi,
    tin: (ten, maTin, gioMoi) => ({
      tieuDe: 'Chủ nhà đề nghị giờ xem khác',
      than: `${ten} đề nghị xem tin ${maTin} vào ${formatLichHen(gioMoi)}. `
        + 'Vào Lịch xem nhà để đồng ý hoặc huỷ.',
    }),
  })
}

export async function dongYGioMoi(viewingId: string): Promise<KetQua> {
  return doiTrangThai(viewingId, 'CONFIRMED', {
    tuCac: ['RESCHEDULED'], ai: 'KHACH', hanhDong: 'VIEWING_RESCHEDULE_ACCEPTED',
    tin: (ten, maTin, khi) => ({
      tieuDe: 'Khách đã đồng ý giờ mới',
      than: `${ten} đồng ý xem tin ${maTin} vào ${formatLichHen(khi)}.`,
    }),
  })
}

export async function huyLich(viewingId: string): Promise<KetQua> {
  return doiTrangThai(viewingId, 'CANCELLED', {
    tuCac: DANG_MO, ai: 'CA_HAI', hanhDong: 'VIEWING_CANCELLED',
    loiSai: 'Lịch hẹn này đã kết thúc, không huỷ được nữa.',
    tin: (ten, maTin, khi) => ({
      tieuDe: 'Lịch xem nhà đã bị huỷ',
      than: `${ten} huỷ buổi xem tin ${maTin} (${formatLichHen(khi)}).`,
    }),
  })
}

export async function chotKetQua(viewingId: string, den: boolean): Promise<KetQua> {
  return doiTrangThai(viewingId, den ? 'DONE' : 'NO_SHOW', {
    tuCac: ['CONFIRMED', 'RESCHEDULED', 'REQUESTED'], ai: 'CHU',
    hanhDong: den ? 'VIEWING_DONE' : 'VIEWING_NO_SHOW',
    ketQua: den ? 'Khách đã tới xem' : 'Khách không tới',
    tin: null,
  })
}
