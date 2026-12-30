export type QuenState = {
  step: 'EMAIL' | 'MA' | 'MAT_KHAU'
  email?: string
  emailChe?: string
  ve?: string
  error?: string
  thongBao?: string
}

export const EMPTY_QUEN: QuenState = { step: 'EMAIL' }

export function cauDaXinMa(emailChe: string): string {
  return `Nếu ${emailChe} có tài khoản, mã 6 số đã được gửi tới đó. Mã có hiệu lực 5 phút.`
}
