import 'server-only'
import { db } from '../db'
import { writeAudit } from './legal'
import { xoaDanhTinh } from './xoa-tai-khoan'

export const VAI_TRO_DUOC_XOA = ['OPS_ADMIN', 'VERIFIER_SENIOR'] as const

export type KetQuaXoa = { ok: true; thongBao: string } | { ok: false; loi: string }

async function demDuLieuCon(listingId: string) {
  const [giaCu, daLuu, baoCao, khopLenh, khachHang, lichXem, moiGioiChung, giaoDich] =
    await Promise.all([
      db.listingPriceHistory.count({ where: { listingId } }),
      db.savedItem.count({ where: { listingId } }),
      db.listingReport.count({ where: { listingId } }),
      db.matchResult.count({ where: { listingId } }),
      db.lead.count({ where: { listingId } }),
      db.viewing.count({ where: { listingId } }),
      db.coBroking.count({ where: { listingId } }),
      db.deal.count({ where: { listingId } }),
    ])
  return { giaCu, daLuu, baoCao, khopLenh, khachHang, lichXem, moiGioiChung, giaoDich }
}

export async function xoaTinDang(
  listingId: string,
  nguoiXoa: { id: string; roles: string[] },
  lyDo: string,
): Promise<KetQuaXoa> {
  if (lyDo.trim().length < 10) {
    return { ok: false, loi: 'Ghi rõ lý do xoá, ít nhất 10 ký tự' }
  }

  const tin = await db.listing.findUnique({
    where: { id: listingId },
    select: {
      id: true, slug: true, title: true, status: true, transactionType: true,
      priceVnd: true, createdById: true, publishedAt: true, createdAt: true,
      viewCount: true, contactCount: true, reportCount: true,
      property: { select: { id: true, code: true, propertyType: true, wardName: true, addressLine: true } },
    },
  })
  if (!tin) return { ok: false, loi: 'Không tìm thấy tin này' }

  if (tin.status === 'DELETED') return { ok: false, loi: 'Tin này đã được gỡ khỏi sàn trước đó' }

  const con = await demDuLieuCon(listingId)

  await writeAudit({
    actorId: nguoiXoa.id,
    actorRole: nguoiXoa.roles.join(','),
    action: 'LISTING_DELETED',
    resourceType: 'Listing',
    resourceId: listingId,
    reason: lyDo.trim(),
    beforeJson: { tin, soDongConDaXoa: con },
  })

  await db.listing.update({ where: { id: listingId }, data: { status: 'DELETED' } })

  return { ok: true, thongBao: `Đã gỡ tin "${tin.title.slice(0, 50)}" khỏi sàn và ghi vào sổ kiểm tra` }
}

export async function xoaNguoiDung(
  userId: string,
  nguoiXoa: { id: string; roles: string[] },
  lyDo: string,
): Promise<KetQuaXoa> {
  if (lyDo.trim().length < 10) {
    return { ok: false, loi: 'Ghi rõ lý do xoá, ít nhất 10 ký tự' }
  }
  if (userId === nguoiXoa.id) {
    return { ok: false, loi: 'Không tự xoá tài khoản của mình ở màn này. Dùng trang Quyền riêng tư.' }
  }

  const u = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true, fullName: true, username: true, phone: true, email: true,
      roles: true, anonymizedAt: true, createdAt: true,
    },
  })
  if (!u) return { ok: false, loi: 'Không tìm thấy tài khoản này' }
  if (u.anonymizedAt) return { ok: false, loi: 'Tài khoản này đã được xoá trước đó' }

  const vaiTroNoiBo = ['VERIFIER', 'VERIFIER_SENIOR', 'OPS_ADMIN', 'DPO', 'AUDITOR', 'FINANCE']
  const laNoiBo = u.roles.split(',').some((r) => vaiTroNoiBo.includes(r.trim()))
  if (laNoiBo) {
    return { ok: false, loi: 'Không xoá tài khoản nội bộ từ màn này — xem chú thích trong lib/data/quan-tri-xoa.ts' }
  }

  const tin = await db.listing.findMany({
    where: { createdById: userId, status: { not: 'DELETED' } },
    select: { id: true, code: true, title: true, status: true },
  })

  await writeAudit({
    actorId: nguoiXoa.id,
    actorRole: nguoiXoa.roles.join(','),
    action: 'ACCOUNT_DELETED_BY_ADMIN',
    resourceType: 'User',
    resourceId: userId,
    reason: lyDo.trim(),
    beforeJson: { nguoiDung: u, tinDaGo: tin },
  })

  if (tin.length) {
    await db.listing.updateMany({
      where: { id: { in: tin.map((t) => t.id) } },
      data: { status: 'DELETED' },
    })
  }

  await xoaDanhTinh(userId)

  return {
    ok: true,
    thongBao: `Đã xoá danh tính của "${u.fullName}" và gỡ ${tin.length} tin đăng khỏi sàn.`,
  }
}
