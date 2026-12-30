import { INTERNAL_ROLES } from '../auth/roles'

const CONG_KHAI = new Set(['PUBLISHED', 'RESERVED', 'SOLD', 'EXPIRED'])

export function tinDaXoa(status: string): boolean {
  return status === 'DELETED'
}

export function tinCongKhai(status: string): boolean {
  return CONG_KHAI.has(status)
}

export function conChoLienHe(status: string): boolean {
  return status === 'PUBLISHED' || status === 'RESERVED'
}

export function duocXemTinRieng(
  tin: { createdById: string; property: { ownerId: string } },
  nguoiXem: { id: string; roles: string[] } | null
): boolean {
  if (!nguoiXem) return false
  if (nguoiXem.id === tin.createdById || nguoiXem.id === tin.property.ownerId) return true
  return nguoiXem.roles.some((r) => (INTERNAL_ROLES as readonly string[]).includes(r))
}
