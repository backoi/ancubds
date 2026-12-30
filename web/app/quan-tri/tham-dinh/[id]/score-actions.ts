'use server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser, hasRole } from '@/lib/auth/session'
import { writeAudit } from '@/lib/data/legal'
import { persistScore, parseSaved, type SavedScore } from '@/lib/data/legal-score-service'

const TRANG_THAI_MO = new Set([
  'SUBMITTED', 'AUTO_CHECKING', 'MANUAL_REVIEW', 'INFO_REQUESTED', 'ESCALATED', 'SUSPENDED',
])

export async function saveLegalScore(
  caseId: string,
  saved: SavedScore
): Promise<{ ok: boolean; error?: string; percent?: number; tier?: string; gatesOk?: boolean }> {
  const user = await getSessionUser()
  if (!hasRole(user, 'VERIFIER', 'VERIFIER_SENIOR')) return { ok: false, error: 'Không có quyền' }

  const c = await db.legalCase.findUnique({
    where: { id: caseId },
    select: {
      propertyId: true, score: true, scoreJson: true, status: true, assignedToId: true,
      property: { select: { code: true, ownerId: true } },
    },
  })
  if (!c) return { ok: false, error: 'Không tìm thấy hồ sơ' }
  if (c.property.ownerId === user!.id) {
    return { ok: false, error: 'Không chấm điểm được hồ sơ của chính mình. Chuyển cho đồng nghiệp khác xử lý.' }
  }

  if (!TRANG_THAI_MO.has(c.status)) {
    return { ok: false, error: 'Hồ sơ đã có kết luận, không chấm lại được' }
  }
  if (c.assignedToId && c.assignedToId !== user!.id && !hasRole(user, 'VERIFIER_SENIOR')) {
    return { ok: false, error: 'Hồ sơ đang do người khác phụ trách' }
  }

  const before = parseSaved(c.scoreJson)
  const view = await persistScore(caseId, c.propertyId, saved)

  await writeAudit({
    actorId: user!.id,
    actorRole: hasRole(user, 'VERIFIER_SENIOR') ? 'VERIFIER_SENIOR' : 'VERIFIER',
    action: 'LEGAL_SCORED',
    resourceType: 'LegalCase',
    resourceId: caseId,
    beforeJson: { score: c.score, gates: before.gates, criteria: before.criteria },
    afterJson: { score: view.result.percent, tier: view.result.tier, gates: saved.gates, criteria: saved.criteria },
  })

  revalidatePath(`/quan-tri/tham-dinh/${caseId}`)
  revalidatePath('/quan-tri/tham-dinh')
  return { ok: true, percent: view.result.percent, tier: view.result.tier, gatesOk: view.result.gatesOk }
}
