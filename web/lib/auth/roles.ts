export type SessionUser = {
  id: string
  phone: string | null
  fullName: string
  avatarUrl: string | null
  roles: string[]
  kycStatus: string
  orgId: string | null
  orgName: string | null
}

export const ROLE_LABELS: Record<string, string> = {
  USER: 'Người dùng',
  OWNER: 'Chủ nhà',
  BUYER: 'Người mua',
  AGENT: 'Môi giới',
  AGENT_LEAD: 'Trưởng nhóm môi giới',
  VERIFIER: 'Chuyên viên thẩm định',
  VERIFIER_SENIOR: 'Thẩm định cấp cao',
  OPS_ADMIN: 'Quản trị vận hành',
  FINANCE: 'Kế toán',
  DPO: 'Bảo vệ dữ liệu',
  DEVELOPER_ADMIN: 'Chủ đầu tư',
  ORG_ADMIN: 'Quản trị tổ chức',
  AUDITOR: 'Kiểm toán',
}

export function hasRole(user: SessionUser | null, ...roles: string[]): boolean {
  if (!user) return false
  return roles.some((r) => user.roles.includes(r))
}

export const INTERNAL_ROLES = ['VERIFIER', 'VERIFIER_SENIOR', 'OPS_ADMIN', 'DPO', 'AUDITOR', 'FINANCE'] as const
