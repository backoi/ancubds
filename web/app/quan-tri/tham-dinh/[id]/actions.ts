'use server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser, hasRole } from '@/lib/auth/session'
import { baoLeoThang, writeAudit } from '@/lib/data/legal'
import { INFO_REASONS, REJECT_REASONS, nhanLyDo } from '@/lib/domain/status'
import { diemDeCongBo } from '@/lib/data/legal-score-service'

type Result = { ok: boolean; error?: string; message?: string }

const HET_KHOA_GIO = 24

const HANH_DONG_HOP_LE = new Set(['APPROVE', 'REJECT', 'REQUEST_INFO', 'ESCALATE'])
const MA_TU_CHOI = new Set<string>(REJECT_REASONS.map((r) => r.code))
const MA_BO_SUNG = new Set<string>(INFO_REASONS.map((r) => r.code))

const CHO_HOAC_HIEN = new Set(['PUBLISHED', 'WAITING_PROPERTY', 'CONTENT_REVIEW'])

const TU_DUYET = 'Không thẩm định được hồ sơ của chính mình. Chuyển cho đồng nghiệp khác xử lý.'

const TRANG_THAI_MO = new Set([
  'SUBMITTED', 'AUTO_CHECKING', 'MANUAL_REVIEW', 'INFO_REQUESTED', 'ESCALATED',
  'SUSPENDED',
])

export async function claimCase(caseId: string): Promise<Result> {
  const user = await getSessionUser()
  if (!hasRole(user, 'VERIFIER', 'VERIFIER_SENIOR')) return { ok: false, error: 'Không có quyền' }

  const c = await db.legalCase.findUnique({
    where: { id: caseId },
    select: {
      status: true, assignedToId: true, propertyId: true,
      property: { select: { ownerId: true } },
      reviews: { select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
    },
  })
  if (!c) return { ok: false, error: 'Không tìm thấy hồ sơ' }
  if (c.property.ownerId === user!.id) return { ok: false, error: TU_DUYET }
  const capCao = hasRole(user, 'VERIFIER_SENIOR')
  const hoatDongCuoi = c.reviews[0]?.createdAt ?? null
  const boNgo = !hoatDongCuoi || Date.now() - hoatDongCuoi.getTime() > HET_KHOA_GIO * 3600_000
  if (c.assignedToId && c.assignedToId !== user!.id && !capCao && !boNgo) {
    return { ok: false, error: `Hồ sơ đang được người khác xử lý. Khoá tự mở sau ${HET_KHOA_GIO} giờ không có hoạt động.` }
  }

  const newStatus = c.status === 'SUBMITTED' || c.status === 'AUTO_CHECKING' ? 'MANUAL_REVIEW' : c.status

  const nhan = await db.legalCase.updateMany({
    where: { id: caseId, assignedToId: c.assignedToId },
    data: { assignedToId: user!.id, status: newStatus },
  })
  if (nhan.count === 0) {
    return { ok: false, error: 'Vừa có người khác nhận hồ sơ này. Tải lại trang để xem ai đang giữ.' }
  }

  await db.$transaction([
    db.property.update({ where: { id: c.propertyId }, data: { legalStatus: newStatus } }),
    db.legalReview.create({
      data: { legalCaseId: caseId, reviewerId: user!.id, action: 'CLAIM', prevStatus: c.status, newStatus },
    }),
  ])
  await writeAudit({
    actorId: user!.id, actorRole: 'VERIFIER', action: 'LEGAL_CASE_CLAIMED',
    resourceType: 'LegalCase', resourceId: caseId,
    beforeJson: { status: c.status, assignedToId: c.assignedToId },
    afterJson: { status: newStatus, assignedToId: user!.id },
  })

  revalidatePath(`/quan-tri/tham-dinh/${caseId}`)
  revalidatePath('/quan-tri/tham-dinh')
  return { ok: true, message: 'Bạn đang xử lý hồ sơ này' }
}

export async function decideCase(
  caseId: string,
  action: 'APPROVE' | 'REJECT' | 'REQUEST_INFO' | 'ESCALATE',
  reasonCode: string | null,
  note: string
): Promise<Result> {
  const user = await getSessionUser()
  if (!hasRole(user, 'VERIFIER', 'VERIFIER_SENIOR')) return { ok: false, error: 'Không có quyền' }

  const c = await db.legalCase.findUnique({
    where: { id: caseId },
    select: {
      status: true, propertyId: true, priority: true, assignedToId: true, scoreJson: true,
      property: {
        select: {
          listings: { select: { id: true, priceVnd: true, status: true } },
          ownerId: true, code: true, legalTier: true, legalScore: true, addressLine: true,
        },
      },
    },
  })
  if (!c) return { ok: false, error: 'Không tìm thấy hồ sơ' }
  if (c.property.ownerId === user!.id) return { ok: false, error: TU_DUYET }

  if (!TRANG_THAI_MO.has(c.status)) {
    return { ok: false, error: 'Hồ sơ đã có kết luận, không đổi được nữa' }
  }

  if (c.assignedToId && c.assignedToId !== user!.id && !hasRole(user, 'VERIFIER_SENIOR')) {
    return { ok: false, error: 'Hồ sơ đang do người khác phụ trách — cần nhận xử lý trước' }
  }
  if (!c.assignedToId) {
    return { ok: false, error: 'Hãy bấm "Nhận xử lý" trước khi ra quyết định' }
  }

  if (!HANH_DONG_HOP_LE.has(action)) {
    return { ok: false, error: 'Hành động không hợp lệ' }
  }
  if (action === 'REJECT' || action === 'REQUEST_INFO') {
    const danhMuc = action === 'REJECT' ? MA_TU_CHOI : MA_BO_SUNG
    if (!reasonCode) return { ok: false, error: 'Phải chọn lý do' }
    if (!danhMuc.has(reasonCode)) return { ok: false, error: 'Lý do không có trong danh mục' }
  } else if (reasonCode) {
    reasonCode = null
  }
  if (c.status === 'ESCALATED' && !hasRole(user, 'VERIFIER_SENIOR')) {
    return { ok: false, error: 'Hồ sơ đã leo thang — chỉ thẩm định cấp cao xử lý tiếp' }
  }

  if (action === 'ESCALATE' && hasRole(user, 'VERIFIER_SENIOR')) {
    return {
      ok: false,
      error: 'Bạn đã là thẩm định cấp cao — hồ sơ này do bạn quyết. '
        + 'Chọn Duyệt, Từ chối hoặc Yêu cầu bổ sung.',
    }
  }

  let tierCongBo: string | null = null
  let diemCongBo: number | null = null
  if (action === 'APPROVE') {
    const diem = await diemDeCongBo(caseId)
    if (!diem) {
      return {
        ok: false,
        error: 'Chưa lưu kết quả chấm điểm. Hoàn tất bảng "Chấm điểm xác thực" bên phải '
          + 'và bấm lưu trước khi duyệt — sàn chịu trách nhiệm pháp lý về nhãn này.',
      }
    }
    if (!['BASIC', 'FULL'].includes(diem.result.tier)) {
      return {
        ok: false,
        error: `Hồ sơ không đạt mức công bố (${diem.result.percent}/100). `
          + 'Yêu cầu bổ sung hoặc từ chối, không duyệt.',
      }
    }
    tierCongBo = diem.result.tier
    diemCongBo = diem.result.percent
  }

  const newStatus =
    action === 'APPROVE' ? 'VERIFIED'
    : action === 'REJECT' ? 'REJECTED'
    : action === 'REQUEST_INFO' ? 'INFO_REQUESTED'
    : 'ESCALATED'

  const decided = action === 'APPROVE' || action === 'REJECT'

  const ops: import('@/lib/generated/prisma').Prisma.PrismaPromise<unknown>[] = [
    db.legalCase.update({
      where: { id: caseId },
      data: {
        status: newStatus,
        decidedAt: decided ? new Date() : null,
        ...(action === 'ESCALATE' ? { assignedToId: null } : {}),
      },
    }),
    db.property.update({
      where: { id: c.propertyId },
      data: {
        legalStatus: newStatus,
        verifiedAt: action === 'APPROVE' ? new Date() : null,
        ...(action === 'APPROVE' ? { legalScore: diemCongBo, legalTier: tierCongBo } : {}),
        ...(action === 'REJECT' ? { legalScore: null, legalTier: null } : {}),
      },
    }),
    db.legalReview.create({
      data: {
        legalCaseId: caseId, reviewerId: user!.id, action,
        reasonCode, note: note || null, prevStatus: c.status, newStatus,
      },
    }),
  ]

  for (const l of c.property.listings) {
    if (action === 'APPROVE' && l.status === 'WAITING_PROPERTY') {
      ops.push(db.listing.update({ where: { id: l.id }, data: { status: 'CONTENT_REVIEW' } }))
    } else if (action === 'REJECT' && CHO_HOAC_HIEN.has(l.status)) {
      ops.push(db.listing.update({ where: { id: l.id }, data: { status: 'DRAFT' } }))
    }
  }

  const titles: Record<string, string> = {
    APPROVE: 'Tài sản của bạn đã được xác thực',
    REJECT: 'Hồ sơ tài sản bị từ chối',
    REQUEST_INFO: 'Cần bổ sung giấy tờ',
    ESCALATE: 'Hồ sơ đang được rà soát thêm',
  }
  const noiBo = action === 'ESCALATE'
  ops.push(db.notification.create({
    data: {
      userId: c.property.ownerId, kind: 'PHAP_LY',
      title: titles[action],
      body: noiBo
        ? `Hồ sơ ${c.property.code} đang được sàn rà soát thêm. `
          + 'Bạn chưa cần làm gì; sàn sẽ báo lại khi có kết quả.'
        : [nhanLyDo(reasonCode), note].filter(Boolean).join(' — ')
          || `Hồ sơ ${c.property.code} đã được cập nhật trạng thái.`,
      link: '/tai-khoan/tin-dang',
    },
  }))

  await db.$transaction(ops)

  if (action === 'ESCALATE') {
    await baoLeoThang({
      caseId,
      maBds: c.property.code,
      diaChi: c.property.addressLine ?? null,
      nguoiDay: user!.fullName || 'Chuyên viên thẩm định',
      lyDo: [nhanLyDo(reasonCode), note].filter(Boolean).join(' — ') || null,
    }).catch(() => 0)
  }

  await writeAudit({
    actorId: user!.id,
    actorRole: hasRole(user, 'VERIFIER_SENIOR') ? 'VERIFIER_SENIOR' : 'VERIFIER',
    action: `LEGAL_${action}`,
    resourceType: 'Property', resourceId: c.propertyId,
    reason: note || reasonCode || undefined,
    beforeJson: { legalStatus: c.status },
    afterJson: { legalStatus: newStatus },
  })

  revalidatePath(`/quan-tri/tham-dinh/${caseId}`)
  revalidatePath('/quan-tri/tham-dinh')
  revalidatePath('/quan-tri')
  revalidatePath('/')
  revalidatePath('/nha-dat-ban')
  revalidatePath('/nha-dat-cho-thue')
  revalidatePath('/[slug]', 'page')

  const msgs: Record<string, string> = {
    APPROVE: 'Đã cấp nhãn xác thực. Tin lên sàn sau khi duyệt nội dung.',
    REJECT: 'Đã từ chối và thông báo cho chủ tài sản.',
    REQUEST_INFO: 'Đã gửi yêu cầu bổ sung cho chủ tài sản.',
    ESCALATE: 'Đã chuyển lên thẩm định cấp cao.',
  }
  return { ok: true, message: msgs[action] }
}

export async function nhaHoSo(caseId: string): Promise<Result> {
  const user = await getSessionUser()
  if (!hasRole(user, 'VERIFIER', 'VERIFIER_SENIOR')) return { ok: false, error: 'Không có quyền' }

  const c = await db.legalCase.findUnique({
    where: { id: caseId },
    select: { status: true, assignedToId: true, propertyId: true },
  })
  if (!c) return { ok: false, error: 'Không tìm thấy hồ sơ' }
  if (!c.assignedToId) return { ok: false, error: 'Hồ sơ đang không ai giữ' }
  if (c.assignedToId !== user!.id && !hasRole(user, 'VERIFIER_SENIOR')) {
    return { ok: false, error: 'Chỉ người đang giữ hoặc thẩm định cấp cao mới nhả được' }
  }
  if (!TRANG_THAI_MO.has(c.status)) {
    return { ok: false, error: 'Hồ sơ đã có kết luận' }
  }

  await db.legalCase.update({ where: { id: caseId }, data: { assignedToId: null } })
  await writeAudit({
    actorId: user!.id,
    actorRole: hasRole(user, 'VERIFIER_SENIOR') ? 'VERIFIER_SENIOR' : 'VERIFIER',
    action: 'LEGAL_CASE_RELEASED',
    resourceType: 'LegalCase',
    resourceId: caseId,
    reason: c.assignedToId === user!.id ? 'Tự nhả hồ sơ' : 'Cấp cao thu hồi khoá nhận xử lý',
  })

  revalidatePath(`/quan-tri/tham-dinh/${caseId}`)
  revalidatePath('/quan-tri/tham-dinh')
  return { ok: true, message: 'Đã nhả hồ sơ về hàng đợi' }
}

export async function thuHoiXacThuc(caseId: string, lyDo: string): Promise<Result> {
  const user = await getSessionUser()
  if (!hasRole(user, 'VERIFIER_SENIOR')) {
    return { ok: false, error: 'Chỉ thẩm định cấp cao mới thu hồi được nhãn xác thực' }
  }
  if (lyDo.trim().length < 5) {
    return { ok: false, error: 'Phải ghi lý do thu hồi (tối thiểu 5 ký tự) — chủ tài sản sẽ đọc lý do này' }
  }

  const c = await db.legalCase.findUnique({
    where: { id: caseId },
    select: {
      status: true, propertyId: true,
      property: { select: { ownerId: true, code: true, legalStatus: true, legalTier: true, legalScore: true } },
    },
  })
  if (!c) return { ok: false, error: 'Không tìm thấy hồ sơ' }
  if (c.property.ownerId === user!.id) return { ok: false, error: TU_DUYET }
  if (c.status !== 'VERIFIED' && c.property.legalStatus !== 'VERIFIED') {
    return { ok: false, error: 'Hồ sơ này chưa được xác thực nên không có nhãn để thu hồi' }
  }

  const luc = new Date()
  await db.$transaction([
    db.legalCase.update({
      where: { id: caseId },
      data: { status: 'SUSPENDED', decidedAt: null, assignedToId: null },
    }),
    db.property.update({
      where: { id: c.propertyId },
      data: { legalStatus: 'SUSPENDED', verifiedAt: null, legalTier: null, legalScore: null },
    }),
    db.legalReview.create({
      data: {
        legalCaseId: caseId, reviewerId: user!.id, action: 'REVOKE',
        note: lyDo.trim(), prevStatus: c.status, newStatus: 'SUSPENDED',
      },
    }),
    db.notification.create({
      data: {
        userId: c.property.ownerId, kind: 'PHAP_LY',
        title: 'Nhãn xác thực của tài sản đã bị thu hồi',
        body: `Tài sản ${c.property.code} tạm thời không còn nhãn "Đã xác thực". `
          + `Lý do: ${lyDo.trim()} — bổ sung giấy tờ rồi liên hệ sàn để thẩm định lại.`,
        link: '/tai-khoan/tin-dang',
      },
    }),
  ])

  await writeAudit({
    actorId: user!.id, actorRole: 'VERIFIER_SENIOR',
    action: 'LEGAL_REVOKE',
    resourceType: 'Property', resourceId: c.propertyId,
    reason: lyDo.trim(),
    beforeJson: { legalStatus: c.property.legalStatus, legalTier: c.property.legalTier, legalScore: c.property.legalScore },
    afterJson: { legalStatus: 'SUSPENDED', legalTier: null, legalScore: null, luc: luc.toISOString() },
  })

  revalidatePath(`/quan-tri/tham-dinh/${caseId}`)
  revalidatePath('/quan-tri/tham-dinh')
  revalidatePath('/nha-dat-ban')
  revalidatePath('/nha-dat-cho-thue')
  revalidatePath('/[slug]', 'page')
  return { ok: true, message: `Đã thu hồi nhãn xác thực của ${c.property.code} và báo cho chủ tài sản` }
}
