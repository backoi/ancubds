'use server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { writeAudit } from '@/lib/data/legal'
import { ipNguoiGui } from '@/lib/auth/ip'

type KetQua = { ok: boolean; loi?: string }

const KHONG_THAY: KetQua = { ok: false, loi: 'Không tìm thấy tin này trong tài khoản của bạn' }

const SUA_DUOC = ['PUBLISHED', 'RESERVED', 'HIDDEN', 'EXPIRED', 'CONTENT_REVIEW', 'CONTENT_REJECTED', 'DRAFT', 'WAITING_PROPERTY']

const SAN_DANG_GIU = ['REPORTED_HOLD', 'TAKEN_DOWN']

async function doiTrangThai(
  listingId: string,
  tuCac: string[],
  sang: string,
  hanhDong: string,
  datHiddenBy: string | null = null,
): Promise<KetQua> {
  const user = await getSessionUser()
  if (!user) return { ok: false, loi: 'Cần đăng nhập' }
  if (typeof listingId !== 'string' || !listingId) return KHONG_THAY

  const tin = await db.listing.findFirst({
    where: { id: listingId, createdById: user.id },
    select: { id: true, code: true, status: true, title: true, hiddenBy: true },
  })
  if (!tin) return KHONG_THAY

  if (SAN_DANG_GIU.includes(tin.status)) {
    return {
      ok: false,
      loi: 'Tin đang do sàn xử lý (bị báo cáo hoặc đã bị gỡ). Liên hệ hỗ trợ nếu bạn muốn khiếu nại.',
    }
  }

  if (tin.hiddenBy === 'MOD') {
    return {
      ok: false,
      loi: 'Tin này do sàn ẩn. Xem lý do ở phần ghi chú, sửa tin rồi gửi duyệt lại, '
        + 'hoặc liên hệ hỗ trợ nếu bạn muốn khiếu nại.',
    }
  }

  if (!tuCac.includes(tin.status)) {
    return { ok: false, loi: `Không áp dụng được cho tin đang ở trạng thái “${tin.status}”` }
  }

  const kq = await db.listing.updateMany({
    where: { id: listingId, createdById: user.id, status: { in: tuCac } },
    data: {
      status: sang,
      hiddenBy: datHiddenBy,
      ...(sang === 'PUBLISHED' ? { publishedAt: new Date() } : {}),
    },
  })
  if (kq.count === 0) return KHONG_THAY

  await writeAudit({
    actorId: user.id,
    actorRole: 'OWNER',
    action: hanhDong,
    resourceType: 'Listing',
    resourceId: listingId,
    beforeJson: { status: tin.status },
    afterJson: { status: sang },
    ip: await ipNguoiGui(),
  }).catch(() => 0)

  revalidatePath('/tai-khoan/tin-dang')
  return { ok: true }
}

export async function anTinCuaToi(listingId: string): Promise<KetQua> {
  return doiTrangThai(listingId, ['PUBLISHED', 'RESERVED'], 'HIDDEN', 'OWNER_LISTING_HIDDEN', 'OWNER')
}

export async function hienLaiTinCuaToi(listingId: string): Promise<KetQua> {
  return doiTrangThai(listingId, ['HIDDEN', 'EXPIRED'], 'PUBLISHED', 'OWNER_LISTING_RESTORED')
}

export async function danhDauDaBan(listingId: string): Promise<KetQua> {
  return doiTrangThai(listingId, ['PUBLISHED', 'RESERVED', 'HIDDEN'], 'SOLD', 'OWNER_LISTING_SOLD')
}

export async function moBanLai(listingId: string): Promise<KetQua> {
  return doiTrangThai(listingId, ['SOLD'], 'PUBLISHED', 'OWNER_LISTING_RELISTED')
}

export async function goTinCuaToi(listingId: string): Promise<KetQua> {
  return doiTrangThai(listingId, SUA_DUOC, 'DELETED', 'OWNER_LISTING_DELETED')
}
