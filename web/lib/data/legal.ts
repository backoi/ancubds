import { db } from '../db'
import { createHash } from 'node:crypto'

export async function writeAudit(o: {
  actorId?: string | null
  actorRole?: string
  action: string
  resourceType: string
  resourceId: string
  reason?: string
  beforeJson?: unknown
  afterJson?: unknown
  ip?: string
}) {
  return db.$transaction(async (tx) => {
    const last = await tx.auditLog.findFirst({
      orderBy: { seq: 'desc' },
      select: { seq: true, hash: true },
    })
    const prevHash = last?.hash ?? null
    const payload = JSON.stringify({ ...o, prevHash, at: new Date().toISOString() })
    const hash = createHash('sha256').update(payload).digest('hex')

    return tx.auditLog.create({
      data: {
        seq: (last?.seq ?? 0) + 1,
        actorId: o.actorId ?? null,
        actorRole: o.actorRole,
        action: o.action,
        resourceType: o.resourceType,
        resourceId: o.resourceId,
        reason: o.reason,
        beforeJson: o.beforeJson ? JSON.stringify(o.beforeJson) : null,
        afterJson: o.afterJson ? JSON.stringify(o.afterJson) : null,
        ip: o.ip ?? null,
        hash,
        prevHash,
      },
    })
  })
}

export type QueueFilter = {
  status?: string[]
  priority?: number
  assignedToMe?: string
  overdueOnly?: boolean
  q?: string
  newest?: boolean
  trang?: number
}

const MOI_TRANG = 50

export async function getLegalQueue(f: QueueFilter = {}) {
  const OPEN = ['SUBMITTED', 'AUTO_CHECKING', 'MANUAL_REVIEW', 'INFO_REQUESTED', 'ESCALATED']
  const statuses = (f.status?.length ? f.status : OPEN)
    .filter((st) => !(f.overdueOnly && st === 'INFO_REQUESTED'))

  const trang = Math.max(1, f.trang ?? 1)
  const dieuKien = {
    status: { in: statuses },
    ...(f.priority ? { priority: f.priority } : {}),
    ...(f.assignedToMe ? { assignedToId: f.assignedToMe } : {}),
    ...(f.overdueOnly ? { slaDueAt: { lt: new Date() } } : {}),
    ...(f.q
      ? {
          OR: [
            { property: { code: { contains: f.q } } },
            { property: { addressLine: { contains: f.q } } },
            { property: { wardName: { contains: f.q } } },
            { property: { owner: { fullName: { contains: f.q } } } },
          ],
        }
      : {}),
  }

  const tong = await db.legalCase.count({ where: dieuKien })

  const cases = await db.legalCase.findMany({
    where: dieuKien,
    select: {
      id: true, status: true, priority: true, riskFlags: true,
      slaDueAt: true, submittedAt: true, assignedToId: true,
      property: {
        select: {
          id: true, code: true, propertyType: true, areaSqm: true,
          addressLine: true, wardName: true, legalStatus: true, nationalCode: true,
          owner: { select: { fullName: true, kycStatus: true } },
          listings: { select: { priceVnd: true, transactionType: true, title: true }, take: 1 },
          media: { select: { url: true }, where: { isCover: true }, take: 1 },
          documents: { select: { id: true } },
        },
      },
    },
    orderBy: f.newest
      ? [{ submittedAt: 'desc' as const }]
      : [{ priority: 'asc' }, { submittedAt: 'asc' }],
    skip: (trang - 1) * MOI_TRANG,
    take: MOI_TRANG,
  })

  return { items: cases, tong, trang, soTrang: Math.max(1, Math.ceil(tong / MOI_TRANG)) }
}

export async function getQueueStats() {
  const OPEN = ['SUBMITTED', 'AUTO_CHECKING', 'MANUAL_REVIEW', 'INFO_REQUESTED', 'ESCALATED']
  const now = new Date()
  const [open, overdue, highPriority, verifiedToday, rejectedToday] = await Promise.all([
    db.legalCase.count({ where: { status: { in: OPEN } } }),
    db.legalCase.count({
      where: {
        status: { in: OPEN.filter((st) => st !== 'INFO_REQUESTED') },
        slaDueAt: { lt: now },
      },
    }),
    db.legalCase.count({ where: { status: { in: OPEN }, priority: 1 } }),
    db.legalCase.count({
      where: { status: 'VERIFIED', decidedAt: { gte: startOfToday() } },
    }),
    db.legalCase.count({
      where: { status: 'REJECTED', decidedAt: { gte: startOfToday() } },
    }),
  ])
  return { open, overdue, highPriority, verifiedToday, rejectedToday }
}

function startOfToday() {
  const d = new Date(); d.setHours(0, 0, 0, 0); return d
}

export async function getLegalCase(id: string) {
  return db.legalCase.findUnique({
    where: { id },
    select: {
      scoreJson: true, score: true, gatesOk: true,
      id: true, status: true, priority: true, riskFlags: true,
      autoCheckResult: true, nationalLookup: true,
      slaDueAt: true, submittedAt: true, decidedAt: true, assignedToId: true,
      checklistVersion: true,
      property: {
        select: {
          id: true, code: true, nationalCode: true, propertyType: true,
          areaSqm: true, bedrooms: true, bathrooms: true, floors: true,
          direction: true, legalDocType: true, addressLine: true,
          wardName: true, provinceName: true, lat: true, lng: true,
          legalStatus: true, createdAt: true,
          location: { select: { name: true } },
          owner: { select: { id: true, fullName: true, phone: true, kycStatus: true, kycVerifiedAt: true } },
          documents: { select: { id: true, docType: true, fileUrl: true, fileName: true, ocrData: true, ocrConfidence: true, uploadedAt: true } },
          media: { select: { url: true, caption: true, isCover: true }, orderBy: { sortOrder: 'asc' } },
          listings: { select: { id: true, slug: true, title: true, priceVnd: true, transactionType: true, status: true, description: true } },
        },
      },
      reviews: {
        select: {
          id: true, action: true, reasonCode: true, note: true,
          prevStatus: true, newStatus: true, createdAt: true,
          reviewer: { select: { fullName: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  })
}

export async function getDistrictPriceMedian(wardName: string, transactionType: string) {
  const rows = await db.listing.findMany({
    where: { transactionType, status: 'PUBLISHED', property: { wardName } },
    select: { priceVnd: true, property: { select: { areaSqm: true } } },
  })
  const ppsm = rows
    .filter((r) => r.property.areaSqm > 0)
    .map((r) => r.priceVnd / r.property.areaSqm)
    .sort((a, b) => a - b)
  if (!ppsm.length) return null
  return { median: ppsm[Math.floor(ppsm.length / 2)], count: ppsm.length }
}

export const DOC_CHECKLIST: Record<string, { code: string; label: string; required: boolean }[]> = {
  SALE: [
    { code: 'SO_DO', label: 'Giấy chứng nhận quyền sử dụng đất / sở hữu nhà', required: true },
    { code: 'CCCD', label: 'CCCD của chủ sở hữu', required: true },
    { code: 'DONG_SO_HUU', label: 'Văn bản đồng ý của đồng sở hữu', required: false },
    { code: 'GIAY_UY_QUYEN', label: 'Hợp đồng uỷ quyền (nếu bán qua uỷ quyền)', required: false },
    { code: 'HON_NHAN', label: 'Giấy xác nhận tình trạng hôn nhân', required: false },
  ],
  RENT: [
    { code: 'SO_DO', label: 'Giấy tờ chứng minh quyền sở hữu hoặc quyền cho thuê lại', required: true },
    { code: 'CCCD', label: 'CCCD của bên cho thuê', required: true },
    { code: 'GIAY_UY_QUYEN', label: 'Hợp đồng thuê gốc (nếu cho thuê lại)', required: false },
  ],
}

export const DOC_LABELS: Record<string, string> = {
  SO_DO: 'Giấy chứng nhận (sổ đỏ/hồng)',
  CCCD: 'CCCD chủ sở hữu',
  DONG_SO_HUU: 'Văn bản đồng sở hữu',
  GIAY_UY_QUYEN: 'Giấy uỷ quyền',
  HON_NHAN: 'Xác nhận hôn nhân',
  HDMB: 'Hợp đồng mua bán',
  KHAC: 'Giấy tờ khác',
}

export const VAI_TRO_NHAN_LEO_THANG = ['VERIFIER_SENIOR'] as const

export async function baoLeoThang(hs: {
  caseId: string
  maBds: string
  diaChi: string | null
  nguoiDay: string
  lyDo: string | null
}): Promise<number> {
  const nhan = (await db.user.findMany({
    where: { OR: VAI_TRO_NHAN_LEO_THANG.map((r) => ({ roles: { contains: r } })) },
    select: { id: true, roles: true },
  })).filter((u) =>
    u.roles.split(',').some((r) => (VAI_TRO_NHAN_LEO_THANG as readonly string[]).includes(r.trim())),
  )
  if (!nhan.length) return 0

  await db.notification.createMany({
    data: nhan.map((u) => ({
      userId: u.id,
      kind: 'PHAP_LY',
      title: `Hồ sơ ${hs.maBds} chuyển lên thẩm định cấp cao`,
      body: [`${hs.nguoiDay} chuyển lên`, hs.lyDo, hs.diaChi].filter(Boolean).join(' — '),
      link: `/quan-tri/tham-dinh/${hs.caseId}`,
    })),
  })
  return nhan.length
}
