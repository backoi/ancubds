export type GateCode = 'TITLE_DEED' | 'OWNER_ID' | 'NAME_MATCH' | 'AUTHORIZED'
export type Group = 'A' | 'B' | 'C' | 'D'

export const GATES: { code: GateCode; label: string; why: string }[] = [
  { code: 'TITLE_DEED', label: 'Có ảnh giấy chứng nhận, đọc được số sổ/số thửa',
    why: 'Không có thì không có gì để đối chiếu' },
  { code: 'OWNER_ID',   label: 'Có CCCD của chủ sở hữu',
    why: 'Không có thì không xác minh được ai đang bán' },
  { code: 'NAME_MATCH', label: 'Tên trên giấy chứng nhận khớp CCCD, hoặc có giấy uỷ quyền hợp lệ',
    why: 'Đây là điểm chống lừa đảo cốt lõi' },
  { code: 'AUTHORIZED', label: 'Người đăng đã cam kết được chủ sở hữu uỷ quyền',
    why: 'Đã ghi vào sổ lưu vết khi gửi hồ sơ' },
]

export type CriterionCode =
  | 'DEED_LEGIBLE' | 'NO_MORTGAGE_DISPUTE' | 'CO_OWNER_CONSENT'
  | 'PHONE_VERIFIED' | 'EKYC_MATCH'
  | 'REQUIRED_FIELDS' | 'EXTRA_FIELDS' | 'PHOTOS_OK' | 'VIDEO_ONSITE'
  | 'NATIONAL_CODE' | 'GEO_MATCH'

export type Criterion = {
  code: CriterionCode
  group: Group
  label: string
  points: number
  auto: boolean
  hint?: string
}

export const GROUP_LABEL: Record<Group, string> = {
  A: 'Giấy tờ pháp lý',
  B: 'Định danh chủ sở hữu',
  C: 'Thông tin tài sản',
  D: 'Đối chiếu dữ liệu ngoài',
}

export const GEO_TOLERANCE_M = 2500

export const CRITERIA: Criterion[] = [
  { code: 'DEED_LEGIBLE',        group: 'A', points: 15, auto: false, label: 'Ảnh sổ rõ nét, đọc được toàn bộ thông tin' },
  { code: 'NO_MORTGAGE_DISPUTE', group: 'A', points: 15, auto: false, label: 'Không thế chấp, không tranh chấp', hint: 'Tra cứu được hoặc chủ cam kết kèm chứng từ' },
  { code: 'CO_OWNER_CONSENT',    group: 'A', points: 10, auto: false, label: 'Có văn bản đồng ý của đồng sở hữu', hint: 'Cho điểm nếu tài sản không có đồng sở hữu' },
  { code: 'PHONE_VERIFIED',      group: 'B', points: 5,  auto: true,  label: 'Số điện thoại đã xác thực OTP' },
  { code: 'EKYC_MATCH',          group: 'B', points: 15, auto: false, label: 'eKYC khớp ảnh trên CCCD' },
  { code: 'REQUIRED_FIELDS',     group: 'C', points: 10, auto: true,  label: 'Đủ trường bắt buộc: diện tích, loại hình, địa chỉ tới phường' },
  { code: 'EXTRA_FIELDS',        group: 'C', points: 5,  auto: true,  label: 'Có trường bổ sung: hướng, số tầng, mặt tiền, đường trước nhà', hint: 'Đạt khi có từ 2 trong 4 trường' },
  { code: 'PHOTOS_OK',           group: 'C', points: 5,  auto: true,  label: 'Từ 5 ảnh trở lên' },
  { code: 'VIDEO_ONSITE',        group: 'C', points: 5,  auto: true,  label: 'Có video quay tại tài sản' },
  { code: 'NATIONAL_CODE',       group: 'D', points: 10, auto: true,  label: 'Tra được mã định danh bất động sản quốc gia' },
  { code: 'GEO_MATCH',           group: 'D', points: 5,  auto: true,  label: `Toạ độ nằm trong phạm vi hợp lý của phường (≤ ${GEO_TOLERANCE_M / 1000} km từ tâm)` },
]

export const MAX_POINTS = CRITERIA.reduce((s, c) => s + c.points, 0)

export type Tier = 'FAIL' | 'BASIC' | 'FULL'

export type ScoreConfig = {
  minToPublish: number
  minForFull: number
  nationalApiAvailable: boolean
}

export const DEFAULT_CONFIG: ScoreConfig = {
  minToPublish: 65,
  minForFull: 85,
  nationalApiAvailable: false,
}

export const TIER_LABEL: Record<Tier, string> = {
  FAIL: 'Chưa đạt mức công bố',
  BASIC: 'Đã kiểm tra cơ bản',
  FULL: 'Đã xác thực đầy đủ',
}

export const TIER_TONE: Record<Tier, string> = { FAIL: 'danger', BASIC: 'pending', FULL: 'verified' }

export type ScoreResult = {
  gatesOk: boolean
  failedGates: GateCode[]
  earned: number
  possible: number
  percent: number
  tier: Tier
  byGroup: Record<Group, { earned: number; possible: number }>
  missing: Criterion[]
}

export function scoreLegalCase(
  gates: Partial<Record<GateCode, boolean>>,
  checked: Partial<Record<CriterionCode, boolean>>,
  cfg: ScoreConfig = DEFAULT_CONFIG
): ScoreResult {
  const failedGates = GATES.map((g) => g.code).filter((c) => !gates[c])
  const gatesOk = failedGates.length === 0

  const counted = CRITERIA.filter((c) => cfg.nationalApiAvailable || c.group !== 'D')
  const byGroup = { A: { earned: 0, possible: 0 }, B: { earned: 0, possible: 0 },
                    C: { earned: 0, possible: 0 }, D: { earned: 0, possible: 0 } }

  let earned = 0
  let possible = 0
  const missing: Criterion[] = []
  for (const c of counted) {
    possible += c.points
    byGroup[c.group].possible += c.points
    if (checked[c.code]) {
      earned += c.points
      byGroup[c.group].earned += c.points
    } else {
      missing.push(c)
    }
  }

  const percent = possible === 0 ? 0 : Math.round((earned / possible) * 100)
  const tier: Tier = !gatesOk || percent < cfg.minToPublish ? 'FAIL'
    : percent >= cfg.minForFull ? 'FULL' : 'BASIC'

  return {
    gatesOk, failedGates, earned, possible, percent, tier, byGroup,
    missing: missing.sort((a, b) => b.points - a.points),
  }
}

export function improvementHint(r: ScoreResult, cfg: ScoreConfig = DEFAULT_CONFIG): string | null {
  if (!r.gatesOk) {
    const g = GATES.find((x) => x.code === r.failedGates[0])!
    return `Hồ sơ chưa được chấm điểm vì thiếu điều kiện bắt buộc: ${g.label.toLowerCase()}.`
  }
  if (r.tier === 'FULL') return null
  const need = (r.tier === 'FAIL' ? cfg.minToPublish : cfg.minForFull) - r.percent
  const top = r.missing[0]
  if (!top) return null
  const gain = Math.round((top.points / r.possible) * 100)
  return `Còn thiếu ${need} điểm để ${r.tier === 'FAIL' ? 'được công bố' : 'đạt mức xác thực đầy đủ'}. ` +
         `Bổ sung "${top.label.toLowerCase()}" được thêm khoảng ${gain} điểm.`
}
