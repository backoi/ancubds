import 'server-only'
import { createHash } from 'node:crypto'
import { db } from '../db'

export const NHAN_HANH_DONG: Record<string, string> = {
  PROPERTY_SUBMITTED: 'Nộp hồ sơ tài sản',
  LISTING_SUBMITTED: 'Gửi tin đăng',
  LEGAL_APPROVED: 'Duyệt hồ sơ pháp lý',
  LEGAL_REJECTED: 'Từ chối hồ sơ',
  LEGAL_REQUEST_INFO: 'Yêu cầu bổ sung giấy tờ',
  LEGAL_ESCALATED: 'Chuyển cấp trên',
  LEGAL_SCORED: 'Chấm điểm pháp lý',
  LEGAL_CASE_CLAIMED: 'Nhận xử lý hồ sơ',
  LEGAL_CASE_RELEASED: 'Nhả hồ sơ về hàng đợi',
  LISTING_APPROVED: 'Duyệt tin lên sàn',
  LISTING_REJECTED: 'Trả tin về cho chủ sửa',
  LISTING_HIDDEN: 'Ẩn tin',
  LISTING_RESTORED: 'Hiện lại tin',
  REPORT_RESOLVED: 'Đóng báo cáo vi phạm',
  CONSENT_GRANT: 'Đồng ý xử lý dữ liệu',
  CONSENT_WITHDRAW: 'Rút lại đồng ý',
  ACCOUNT_DELETION_REQUESTED: 'Yêu cầu xoá tài khoản',
  ACCOUNT_DELETION_CANCELLED: 'Huỷ yêu cầu xoá tài khoản',
  ACCOUNT_ANONYMIZED: 'Đã xoá danh tính tài khoản',
}

export const HANH_DONG_CAN_THIEP = new Set([
  'LISTING_HIDDEN', 'LISTING_RESTORED', 'LEGAL_REJECTED', 'REPORT_RESOLVED', 'LEGAL_ESCALATED',
  'LEGAL_CASE_RELEASED', 'ACCOUNT_ANONYMIZED', 'LISTING_REJECTED',
])

const MOI_TRANG = 50

export async function laySoAudit(loc: {
  hanhDong?: string; loaiTaiNguyen?: string; q?: string; trang?: number
}) {
  const trang = Math.max(1, loc.trang ?? 1)
  const where: Record<string, unknown> = {}
  if (loc.hanhDong) where.action = loc.hanhDong
  if (loc.loaiTaiNguyen) where.resourceType = loc.loaiTaiNguyen
  if (loc.q) where.OR = [{ resourceId: { contains: loc.q } }, { reason: { contains: loc.q } }]

  const [items, tong, theoHanhDong, theoLoai] = await Promise.all([
    db.auditLog.findMany({
      where, orderBy: { occurredAt: 'desc' },
      skip: (trang - 1) * MOI_TRANG, take: MOI_TRANG,
      select: {
        id: true, action: true, resourceType: true, resourceId: true, reason: true,
        actorRole: true, occurredAt: true, hash: true, prevHash: true,
        actor: { select: { fullName: true, phone: true } },
      },
    }),
    db.auditLog.count({ where }),
    db.auditLog.groupBy({ by: ['action'], _count: true }),
    db.auditLog.groupBy({ by: ['resourceType'], _count: true }),
  ])

  return {
    items, tong, trang,
    soTrang: Math.max(1, Math.ceil(tong / MOI_TRANG)),
    theoHanhDong: Object.fromEntries(theoHanhDong.map((d) => [d.action, d._count])),
    theoLoai: Object.fromEntries(theoLoai.map((d) => [d.resourceType, d._count])),
  }
}

export async function kiemChuoiBam(gioiHan = 2000) {
  const moiNhat = await db.auditLog.findMany({
    orderBy: { seq: 'desc' }, take: gioiHan,
    select: { id: true, seq: true, hash: true, prevHash: true, occurredAt: true },
  })
  const ds = moiNhat.reverse()

  let dut = 0
  let dauTienDut: { id: string; seq: number; occurredAt: Date } | null = null
  for (let i = 1; i < ds.length; i++) {
    if (ds[i].prevHash !== ds[i - 1].hash) {
      dut++
      dauTienDut ??= { id: ds[i].id, seq: ds[i].seq, occurredAt: ds[i].occurredAt }
    }
  }
  return { daKiem: ds.length, dut, dauTienDut, thieuBam: ds.filter((x) => !x.hash).length }
}

export { createHash }
