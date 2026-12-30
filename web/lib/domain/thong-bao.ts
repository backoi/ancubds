export const LOAI_THONG_BAO = {
  TIN_DANG: 'Tin đăng',
  PHAP_LY: 'Pháp lý',
  LIEN_HE: 'Liên hệ',
  TAI_KHOAN: 'Tài khoản',
  NOI_BO: 'Nội bộ',
} as const

export type LoaiThongBao = keyof typeof LOAI_THONG_BAO

export function laLoaiHopLe(k: string): k is LoaiThongBao {
  return k in LOAI_THONG_BAO
}

export function doanLoai(kind: string, title: string): LoaiThongBao {
  if (laLoaiHopLe(kind)) return kind
  if (/xác thực|hồ sơ|giấy tờ|rà soát|pháp lý/i.test(title)) return 'PHAP_LY'
  if (/liên hệ|số điện thoại|xem nhà|đặt lịch/i.test(title)) return 'LIEN_HE'
  if (/tài khoản|đăng nhập|mật khẩu|xoá|dữ liệu/i.test(title)) return 'TAI_KHOAN'
  return 'TIN_DANG'
}
