import { z } from 'zod'

export const USERNAME_RE = /^[a-z0-9._]{4,32}$/

export const thongTinSchema = z.object({
  fullName: z.string().trim().min(2, 'Nhập họ tên').max(80, 'Họ tên quá dài'),
  username: z.string().trim().toLowerCase()
    .regex(USERNAME_RE, 'Tài khoản 4–32 ký tự, chỉ gồm chữ thường, số, dấu chấm và gạch dưới'),
  password: z.string()
    .min(8, 'Mật khẩu tối thiểu 8 ký tự')
    .max(200, 'Mật khẩu quá dài'),
  password2: z.string(),
  email: z.string().trim().toLowerCase().min(6, 'Nhập email').max(254, 'Email quá dài'),
}).refine((d) => d.password === d.password2, {
  message: 'Hai lần nhập mật khẩu không giống nhau',
  path: ['password2'],
})

export const PHONE_RE = /^0\d{9}$/

export type TruongThongTin = 'fullName' | 'username' | 'password' | 'password2' | 'email'

export type GiaTriThongTin = { fullName: string; username: string; email: string }

export type RegisterState = {
  step: 'THONG_TIN' | 'MA' | 'SDT'
  values: GiaTriThongTin
  emailChe?: string
  phone?: string
  errors?: Partial<Record<TruongThongTin | 'ma' | 'phone' | 'form', string>>
  thongBao?: string
}

export const EMPTY_REGISTER: RegisterState = {
  step: 'THONG_TIN',
  values: { fullName: '', username: '', email: '' },
}
