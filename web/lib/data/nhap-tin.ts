import 'server-only'
import { db } from '../db'

export const HAN_NHAP_MS = 1000 * 60 * 60 * 24 * 7

export async function layNhapCuaToi(userId: string) {
  const n = await db.listingDraft.findUnique({ where: { userId } })
  if (!n) return null
  if (Date.now() - n.updatedAt.getTime() > HAN_NHAP_MS) {
    await db.listingDraft.deleteMany({ where: { userId } })
    return null
  }
  try {
    return { luc: n.updatedAt, draft: JSON.parse(n.data) as Record<string, unknown> }
  } catch {
    await db.listingDraft.deleteMany({ where: { userId } })
    return null
  }
}
