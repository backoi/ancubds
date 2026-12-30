export const NOI_BO_TAT_CA = ['VERIFIER', 'VERIFIER_SENIOR', 'OPS_ADMIN', 'DPO', 'AUDITOR'] as const

export const LAM_KIEM_DUYET = ['VERIFIER', 'VERIFIER_SENIOR', 'OPS_ADMIN'] as const

export const XEM_NGUOI_DUNG = ['OPS_ADMIN', 'DPO'] as const

export const XEM_SO_KIEM_TRA = ['OPS_ADMIN', 'DPO', 'AUDITOR'] as const

export const QUYEN_TRANG: Record<string, readonly string[]> = {
  '/quan-tri': NOI_BO_TAT_CA,
  '/quan-tri/tham-dinh': LAM_KIEM_DUYET,
  '/quan-tri/tin-dang': LAM_KIEM_DUYET,
  '/quan-tri/nguoi-dung': XEM_NGUOI_DUNG,
  '/quan-tri/thong-ke': NOI_BO_TAT_CA,
  '/quan-tri/audit': XEM_SO_KIEM_TRA,
}
