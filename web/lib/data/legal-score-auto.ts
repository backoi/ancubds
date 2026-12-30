import { distanceMeters } from '@/lib/domain/rng'
import { GEO_TOLERANCE_M } from '@/lib/domain/legal-score'
import type { CriterionCode } from '@/lib/domain/legal-score'
import { formatDecimal } from '@/lib/domain/format'

export type AutoFact = { code: CriterionCode; passed: boolean; detail: string }

export type AutoInput = {
  areaSqm: number
  propertyType: string | null
  wardId: string | null
  wardLat: number | null
  wardLng: number | null
  lat: number
  lng: number
  direction: string | null
  floors: number | null
  frontageM: number | null
  roadWidthM: number | null
  nationalCode: string | null
  media: { kind: string }[]
  contactPhone: string
  ownerPhone: string
}

export function autoScore(p: AutoInput): AutoFact[] {
  const out: AutoFact[] = []

  const samePhone = normPhone(p.contactPhone) === normPhone(p.ownerPhone)
  out.push({
    code: 'PHONE_VERIFIED', passed: samePhone,
    detail: samePhone
      ? 'Số liên hệ trùng số tài khoản đã xác thực OTP'
      : 'Số liên hệ KHÁC số tài khoản chủ sở hữu — cần kiểm tra uỷ quyền',
  })

  const req = p.areaSqm > 0 && Boolean(p.propertyType) && Boolean(p.wardId)
  out.push({
    code: 'REQUIRED_FIELDS', passed: req,
    detail: req ? 'Đủ diện tích, loại hình và địa chỉ tới phường'
                : 'Thiếu một trong: diện tích, loại hình, phường/xã',
  })

  const extras = [p.direction, p.floors, p.frontageM, p.roadWidthM].filter((x) => x !== null && x !== undefined).length
  out.push({
    code: 'EXTRA_FIELDS', passed: extras >= 2,
    detail: `Có ${extras}/4 trường bổ sung (hướng, số tầng, mặt tiền, đường trước nhà)`,
  })

  const photos = p.media.filter((m) => m.kind === 'IMAGE').length
  out.push({ code: 'PHOTOS_OK', passed: photos >= 5, detail: `${photos} ảnh` })

  const hasVideo = p.media.some((m) => m.kind === 'VIDEO')
  out.push({
    code: 'VIDEO_ONSITE', passed: hasVideo,
    detail: hasVideo ? 'Có video' : 'Chưa có video quay tại tài sản',
  })

  out.push({
    code: 'NATIONAL_CODE', passed: Boolean(p.nationalCode),
    detail: p.nationalCode ? `Mã quốc gia ${p.nationalCode}` : 'Chưa tra được mã định danh quốc gia',
  })

  if (p.wardLat === null || p.wardLng === null) {
    out.push({ code: 'GEO_MATCH', passed: false, detail: 'Phường chưa có toạ độ để đối chiếu' })
  } else {
    const d = Math.round(distanceMeters(p.lat, p.lng, p.wardLat, p.wardLng))
    out.push({
      code: 'GEO_MATCH', passed: d <= GEO_TOLERANCE_M,
      detail: `Cách tâm phường ${d < 1000 ? `${d} m` : `${formatDecimal(d / 1000)} km`}` +
              (d <= GEO_TOLERANCE_M ? '' : ' — ghim có thể sai vị trí'),
    })
  }

  return out
}

const normPhone = (s: string) => s.replace(/\D/g, '').replace(/^84/, '0')
