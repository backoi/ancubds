'use server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser, hasRole } from '@/lib/auth/session'
import { writeAudit } from '@/lib/data/legal'
import { VAI_TRO_DUOC_XOA, xoaTinDang as xoaTin } from '@/lib/data/quan-tri-xoa'
import { LY_DO_BAO_CAO } from '@/lib/data/moderation'

const DUOC_PHEP = ['OPS_ADMIN', 'VERIFIER_SENIOR', 'VERIFIER'] as const

const TU_DUYET = 'Không duyệt được tin của chính mình. Nhờ đồng nghiệp khác duyệt.'

async function kiemQuyen() {
  const user = await getSessionUser()
  if (!hasRole(user, ...DUOC_PHEP)) {
    throw new Error('Không đủ quyền kiểm duyệt tin')
  }
  return user!
}

export type KetQua = { ok: true; thongBao: string } | { ok: false; loi: string }

export async function doiTrangThaiTin(
  listingId: string,
  trangThaiMoi: 'HIDDEN' | 'PUBLISHED',
  lyDo: string,
): Promise<KetQua> {
  const user = await kiemQuyen()
  if (trangThaiMoi === 'HIDDEN' && lyDo.trim().length < 5) {
    return { ok: false, loi: 'Phải ghi lý do ẩn tin (tối thiểu 5 ký tự)' }
  }

  const truoc = await db.listing.findUnique({
    where: { id: listingId },
    select: { status: true, code: true, title: true, createdById: true },
  })
  if (!truoc) return { ok: false, loi: 'Không tìm thấy tin' }
  if (trangThaiMoi === 'PUBLISHED' && truoc.createdById === user.id) {
    return { ok: false, loi: 'Không tự hiện lại được tin của chính mình. Nhờ đồng nghiệp khác xử lý.' }
  }

  const NGUON_HOP_LE = trangThaiMoi === 'HIDDEN'
    ? ['PUBLISHED', 'RESERVED']
    : ['HIDDEN']
  if (!NGUON_HOP_LE.includes(truoc.status)) {
    return {
      ok: false,
      loi: trangThaiMoi === 'HIDDEN'
        ? `Chỉ ẩn được tin đang hiển thị. Tin ${truoc.code} đang ở trạng thái ${truoc.status}.`
        : `Chỉ hiện lại được tin do sàn ẩn. Tin ${truoc.code} đang ở trạng thái ${truoc.status}; `
          + 'muốn đưa lên sàn thì dùng "Duyệt, cho lên sàn".',
    }
  }

  await db.listing.update({
    where: { id: listingId },
    data: {
      status: trangThaiMoi,
      hiddenBy: trangThaiMoi === 'HIDDEN' ? 'MOD' : null,
    },
  })
  await writeAudit({
    actorId: user.id,
    actorRole: user.roles.join(','),
    action: trangThaiMoi === 'HIDDEN' ? 'LISTING_HIDDEN' : 'LISTING_RESTORED',
    resourceType: 'Listing',
    resourceId: listingId,
    reason: lyDo.trim() || undefined,
    beforeJson: { status: truoc.status },
    afterJson: { status: trangThaiMoi },
  })

  revalidatePath('/quan-tri/tin-dang')
  revalidatePath('/nha-dat-ban')
  return {
    ok: true,
    thongBao: trangThaiMoi === 'HIDDEN' ? `Đã ẩn tin ${truoc.code}` : `Đã hiện lại tin ${truoc.code}`,
  }
}

export async function dongBaoCao(
  reportId: string,
  ketLuan: 'RESOLVED_OK' | 'RESOLVED_VIOLATION',
): Promise<KetQua> {
  const user = await kiemQuyen()
  if (ketLuan !== 'RESOLVED_OK' && ketLuan !== 'RESOLVED_VIOLATION') {
    return { ok: false, loi: 'Kết luận không hợp lệ' }
  }

  const bc = await db.listingReport.findUnique({
    where: { id: reportId },
    select: {
      listingId: true, reasonCode: true, status: true,
      listing: { select: { id: true, code: true, status: true, createdById: true } },
    },
  })
  if (!bc) return { ok: false, loi: 'Không tìm thấy báo cáo' }
  if (bc.status !== 'OPEN') {
    return { ok: false, loi: 'Báo cáo này đã được xử lý rồi. Tải lại trang để xem kết luận hiện tại.' }
  }

  await db.listingReport.update({ where: { id: reportId }, data: { status: ketLuan } })

  const tin = bc.listing
  let hauQua = ''

  if (ketLuan === 'RESOLVED_VIOLATION') {
    if (!['TAKEN_DOWN', 'DELETED'].includes(tin.status)) {
      await db.listing.update({
        where: { id: tin.id },
        data: { status: 'TAKEN_DOWN', hiddenBy: 'MOD' },
      })
      await db.notification.create({
        data: {
          userId: tin.createdById, kind: 'TIN_DANG',
          title: 'Tin của bạn đã bị gỡ khỏi sàn',
          body: `Tin ${tin.code} bị gỡ sau khi sàn xem xét báo cáo vi phạm `
            + `(${LY_DO_BAO_CAO[bc.reasonCode] ?? bc.reasonCode}). `
            + 'Liên hệ hỗ trợ nếu bạn muốn khiếu nại.',
          link: '/tai-khoan/tin-dang',
        },
      })
      hauQua = ` và gỡ tin ${tin.code} khỏi sàn`
    }
  } else {
    const conMo = await db.listingReport.count({ where: { listingId: tin.id, status: 'OPEN' } })
    if (conMo === 0) {
      await db.listing.update({ where: { id: tin.id }, data: { reportCount: 0 } })
      if (tin.status === 'REPORTED_HOLD') {
        await db.listing.update({
          where: { id: tin.id },
          data: { status: 'PUBLISHED', hiddenBy: null },
        })
        await db.notification.create({
          data: {
            userId: tin.createdById, kind: 'TIN_DANG',
            title: 'Tin của bạn đã hiển thị trở lại',
            body: `Sàn đã xem xét các báo cáo với tin ${tin.code} và kết luận không có vi phạm. `
              + 'Tin đang hiển thị bình thường.',
            link: '/tai-khoan/tin-dang',
          },
        })
        hauQua = ` và hiện lại tin ${tin.code}`
      }
    } else {
      hauQua = ` — còn ${conMo} báo cáo chưa xử lý ở tin ${tin.code}`
    }
  }

  await writeAudit({
    actorId: user.id,
    actorRole: user.roles.join(','),
    action: 'REPORT_RESOLVED',
    resourceType: 'ListingReport',
    resourceId: reportId,
    reason: `${bc.reasonCode} → ${ketLuan}${hauQua}`,
    beforeJson: { status: bc.status, listingStatus: tin.status },
    afterJson: { status: ketLuan, listingId: bc.listingId },
  })

  revalidatePath('/quan-tri/tin-dang')
  revalidatePath('/nha-dat-ban')
  revalidatePath('/nha-dat-cho-thue')
  revalidatePath('/[slug]', 'page')
  return {
    ok: true,
    thongBao: (ketLuan === 'RESOLVED_VIOLATION' ? 'Đã ghi nhận vi phạm' : 'Đã đóng báo cáo') + hauQua,
  }
}

export async function duyetTin(listingId: string): Promise<KetQua> {
  const user = await kiemQuyen()

  const truoc = await db.listing.findUnique({
    where: { id: listingId },
    select: { status: true, code: true, createdById: true },
  })
  if (!truoc) return { ok: false, loi: 'Không tìm thấy tin' }
  if (truoc.createdById === user.id) return { ok: false, loi: TU_DUYET }
  if (truoc.status !== 'CONTENT_REVIEW') {
    return { ok: false, loi: 'Tin này không ở trạng thái chờ duyệt' }
  }

  await db.listing.update({
    where: { id: listingId },
    data: {
      status: 'PUBLISHED',
      publishedAt: new Date(),
      expiresAt: new Date(Date.now() + 60 * 86400000),
    },
  })
  await db.notification.create({
    data: {
      userId: truoc.createdById, kind: 'TIN_DANG',
      title: 'Tin của bạn đã lên sàn',
      body: `Tin ${truoc.code} đã được duyệt và đang hiển thị công khai.`,
      link: '/tai-khoan/tin-dang',
    },
  })
  await writeAudit({
    actorId: user.id, actorRole: user.roles.join(','),
    action: 'LISTING_APPROVED',
    resourceType: 'Listing', resourceId: listingId,
    beforeJson: { status: truoc.status }, afterJson: { status: 'PUBLISHED' },
  })

  revalidatePath('/quan-tri/tin-dang')
  revalidatePath('/nha-dat-ban')
  revalidatePath('/nha-dat-cho-thue')
  return { ok: true, thongBao: `Đã duyệt tin ${truoc.code}` }
}

export async function tuChoiTin(listingId: string, lyDo: string): Promise<KetQua> {
  const user = await kiemQuyen()
  if (lyDo.trim().length < 5) {
    return { ok: false, loi: 'Phải ghi lý do để chủ tin biết cần sửa gì (tối thiểu 5 ký tự)' }
  }

  const truoc = await db.listing.findUnique({
    where: { id: listingId },
    select: { status: true, code: true, createdById: true },
  })
  if (!truoc) return { ok: false, loi: 'Không tìm thấy tin' }
  if (truoc.createdById === user.id) return { ok: false, loi: TU_DUYET }
  if (truoc.status !== 'CONTENT_REVIEW') {
    return { ok: false, loi: 'Tin này không ở trạng thái chờ duyệt' }
  }

  await db.listing.update({ where: { id: listingId }, data: { status: 'DRAFT' } })
  await db.notification.create({
    data: {
      userId: truoc.createdById, kind: 'TIN_DANG',
      title: 'Tin cần sửa trước khi lên sàn',
      body: `Tin ${truoc.code} chưa được duyệt. Lý do: ${lyDo.trim()}`,
      link: '/tai-khoan/tin-dang',
    },
  })
  await writeAudit({
    actorId: user.id, actorRole: user.roles.join(','),
    action: 'LISTING_REJECTED',
    resourceType: 'Listing', resourceId: listingId,
    reason: lyDo.trim(),
    beforeJson: { status: truoc.status }, afterJson: { status: 'DRAFT' },
  })

  revalidatePath('/quan-tri/tin-dang')
  return { ok: true, thongBao: `Đã trả tin ${truoc.code} về cho chủ tin sửa` }
}

export async function xoaTinDang(listingId: string, lyDo: string): Promise<KetQua> {
  const user = await getSessionUser()
  if (!hasRole(user, ...VAI_TRO_DUOC_XOA)) {
    return { ok: false, loi: 'Chỉ quản trị vận hành và thẩm định cấp cao mới xoá được tin' }
  }
  const r = await xoaTin(listingId, { id: user!.id, roles: user!.roles }, lyDo)
  if (r.ok) {
    revalidatePath('/quan-tri/tin-dang')
    revalidatePath('/quan-tri')
  }
  return r
}
