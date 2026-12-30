import 'server-only'
import { db } from '../db'
import { writeAudit } from './legal'
import { thuHoiMoiPhien } from '../auth/session'

export const CHO_HUY_GIO = 24

export type TrangThaiXoa =
  | { trangThai: 'BINH_THUONG' }
  | { trangThai: 'DANG_CHO'; xoaLuc: Date; conLaiGiay: number }
  | { trangThai: 'DA_XOA'; xoaLuc: Date }

export function trangThaiXoa(u: {
  deletionRequestedAt: Date | null
  anonymizedAt: Date | null
}): TrangThaiXoa {
  if (u.anonymizedAt) return { trangThai: 'DA_XOA', xoaLuc: u.anonymizedAt }
  if (!u.deletionRequestedAt) return { trangThai: 'BINH_THUONG' }
  const xoaLuc = new Date(u.deletionRequestedAt.getTime() + CHO_HUY_GIO * 3600_000)
  return {
    trangThai: 'DANG_CHO',
    xoaLuc,
    conLaiGiay: Math.max(0, Math.ceil((xoaLuc.getTime() - Date.now()) / 1000)),
  }
}

export async function yeuCauXoa(userId: string, ip?: string) {
  const u = await db.user.findUnique({
    where: { id: userId },
    select: { deletionRequestedAt: true, anonymizedAt: true },
  })
  if (!u) return { ok: false as const, error: 'Không tìm thấy tài khoản' }
  if (u.anonymizedAt) return { ok: false as const, error: 'Tài khoản đã xoá' }
  if (u.deletionRequestedAt) return { ok: false as const, error: 'Yêu cầu xoá đang chờ xử lý' }

  const luc = new Date()
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { deletionRequestedAt: luc } }),
    db.listing.updateMany({
      where: { createdById: userId, status: { in: ['PUBLISHED', 'RESERVED'] } },
      data: { status: 'HIDDEN' },
    }),
  ])

  await writeAudit({
    actorId: userId, actorRole: 'USER',
    action: 'ACCOUNT_DELETION_REQUESTED',
    resourceType: 'User', resourceId: userId,
    reason: `Người dùng yêu cầu xoá tài khoản. Xoá thật sau ${CHO_HUY_GIO} giờ.`,
    ip,
  })
  return { ok: true as const, xoaLuc: new Date(luc.getTime() + CHO_HUY_GIO * 3600_000) }
}

export async function huyYeuCauXoa(userId: string, ip?: string) {
  const u = await db.user.findUnique({
    where: { id: userId },
    select: { deletionRequestedAt: true, anonymizedAt: true },
  })
  if (!u) return { ok: false as const, error: 'Không tìm thấy tài khoản' }
  if (u.anonymizedAt) return { ok: false as const, error: 'Tài khoản đã xoá, không khôi phục được' }
  if (!u.deletionRequestedAt) return { ok: false as const, error: 'Không có yêu cầu xoá nào đang chờ' }

  await db.user.update({ where: { id: userId }, data: { deletionRequestedAt: null } })
  await writeAudit({
    actorId: userId, actorRole: 'USER',
    action: 'ACCOUNT_DELETION_CANCELLED',
    resourceType: 'User', resourceId: userId,
    reason: 'Người dùng huỷ yêu cầu xoá tài khoản',
    ip,
  })
  return { ok: true as const }
}

export async function thucHienXoaDenHan(): Promise<{ daXoa: number }> {
  const han = new Date(Date.now() - CHO_HUY_GIO * 3600_000)
  const ds = await db.user.findMany({
    where: { deletionRequestedAt: { lte: han }, anonymizedAt: null },
    select: { id: true },
  })

  for (const u of ds) await xoaDanhTinh(u.id)
  return { daXoa: ds.length }
}

export async function xoaDanhTinh(userId: string) {
  const luc = new Date()

  const truoc = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, phone: true },
  })
  const dauVet = `da-xoa-${userId.slice(-8)}`

  await db.$transaction([
    db.user.update({
      where: { id: userId },
      data: {
        fullName: 'Người dùng đã xoá',
        phone: dauVet,
        username: null,
        email: null,
        passwordHash: null,
        avatarUrl: null,
        kycStatus: 'NONE',
        kycVerifiedAt: null,
        anonymizedAt: luc,
      },
    }),
    db.listing.updateMany({
      where: { createdById: userId, status: { in: ['PUBLISHED', 'RESERVED'] } },
      data: { status: 'HIDDEN' },
    }),
    db.listing.updateMany({
      where: { createdById: userId },
      data: { contactName: 'Người dùng đã xoá', contactPhone: dauVet, contactEmail: null },
    }),
    db.lead.updateMany({
      where: { buyerId: userId },
      data: { name: 'Người dùng đã xoá', phone: dauVet },
    }),
    db.crmContact.deleteMany({ where: { agentId: userId } }),
    db.feedback.updateMany({
      where: { userId },
      data: { name: null, phone: null, email: null },
    }),

    db.listingReport.updateMany({
      where: { reporterId: userId },
      data: { reporterPhone: null },
    }),

    db.listingDraft.deleteMany({ where: { userId } }),

    db.agentProfile.deleteMany({ where: { userId } }),

    db.savedItem.deleteMany({ where: { userId } }),
    db.savedSearch.deleteMany({ where: { userId } }),
    db.buyerRequirement.deleteMany({ where: { userId } }),
    db.notification.deleteMany({ where: { userId } }),

    db.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: luc },
    }),

    ...(truoc?.email
      ? [
          db.emailOtp.deleteMany({ where: { email: truoc.email } }),
          db.pendingSignup.deleteMany({ where: { email: truoc.email } }),
        ]
      : []),
  ])

  await writeAudit({
    actorId: null, actorRole: 'SYSTEM',
    action: 'ACCOUNT_ANONYMIZED',
    resourceType: 'User', resourceId: userId,
    reason: `Xoá danh tính sau ${CHO_HUY_GIO} giờ chờ, theo Luật 91/2025 Điều 19. `
      + 'Sổ kiểm tra, hồ sơ thẩm định, giao dịch và bản ghi đồng ý được giữ lại theo nghĩa vụ lưu trữ.',
  })
}
