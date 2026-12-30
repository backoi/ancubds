export const WHERE_DA_XAC_THUC = {
  OR: [
    { legalTier: 'FULL' },
    { legalTier: null, legalStatus: 'VERIFIED' },
  ],
}

export const WHERE_DU_TIN_CAY = {
  OR: [
    { legalTier: { in: ['FULL', 'BASIC'] } },
    { legalTier: null, legalStatus: 'VERIFIED' },
  ],
}

export const WHERE_CHUA_DU_TIN_CAY = {
  OR: [
    { legalTier: { notIn: ['FULL', 'BASIC'] } },
    { legalTier: null, NOT: { legalStatus: 'VERIFIED' } },
  ],
}

export function mucXacThuc(
  p: { legalTier?: string | null; legalStatus?: string | null }
): 'FULL' | 'BASIC' | null {
  if (p.legalTier === 'FULL' || p.legalTier === 'BASIC') return p.legalTier
  if (!p.legalTier && p.legalStatus === 'VERIFIED') return 'FULL'
  return null
}
