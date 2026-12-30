'use server'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { duongDanNoiBo } from '@/lib/auth/safe-next'
import { setSession } from '@/lib/auth/session'
import { hashPassword } from '@/lib/auth/password'
import { cheEmail, chuanHoaEmail, emailHopLe } from '@/lib/auth/email'
import { kiemMa, taoVaGuiMa } from '@/lib/auth/otp-email'
import { khoaTheoIp, kiemKhoa, cauBaoKhoa, ghiSai, xoaSai, khoaTaiKhoan, kiemHanMucXinMa, cauBaoHanMucXinMa } from '@/lib/auth/throttle'
import {
  HAN_PHUT, datVeDangKy, docBanDangKyCho, donBanHetHan, xoaVeDangKy,
} from '@/lib/auth/dang-ky-cho'
import { PHONE_RE, thongTinSchema, type RegisterState, type TruongThongTin } from './constants'

export async function guiMaDangKy(_prev: RegisterState, form: FormData): Promise<RegisterState> {
  const raw = {
    fullName: String(form.get('fullName') ?? ''),
    username: String(form.get('username') ?? ''),
    password: String(form.get('password') ?? ''),
    password2: String(form.get('password2') ?? ''),
    email: String(form.get('email') ?? ''),
  }
  const values = {
    fullName: raw.fullName,
    username: raw.username,
    email: raw.email,
  }
  const loi = (errors: RegisterState['errors']): RegisterState => ({ step: 'THONG_TIN', values, errors })

  const parsed = thongTinSchema.safeParse(raw)
  if (!parsed.success) {
    const errors: RegisterState['errors'] = {}
    for (const issue of parsed.error.issues) {
      const f = issue.path[0]
      if (typeof f === 'string' && !errors[f as TruongThongTin]) {
        errors[f as TruongThongTin] = issue.message
      }
    }
    return loi(errors)
  }
  const data = parsed.data
  const email = chuanHoaEmail(data.email)
  if (!emailHopLe(email)) return loi({ email: 'Địa chỉ email không hợp lệ' })

  const low = data.password.toLowerCase()
  if (low === data.username || low === email) {
    return loi({ password: 'Mật khẩu không được trùng tài khoản hoặc email' })
  }

  const [theoTk, theoMail] = await Promise.all([
    db.user.findUnique({ where: { username: data.username }, select: { id: true } }),
    db.user.findUnique({ where: { email }, select: { id: true } }),
  ])
  if (theoTk) return loi({ username: 'Tài khoản này đã có người dùng' })
  if (theoMail) return loi({ email: 'Email này đã đăng ký. Dùng tài khoản + mật khẩu để đăng nhập.' })

  const han = await kiemHanMucXinMa(email)
  if (han.khoa) return loi({ form: cauBaoHanMucXinMa(han.conLaiGiay) })

  await donBanHetHan()
  await db.pendingSignup.deleteMany({ where: { email } })

  const ban = await db.pendingSignup.create({
    data: {
      email,
      fullName: data.fullName,
      username: data.username,
      passwordHash: await hashPassword(data.password),
      expiresAt: new Date(Date.now() + HAN_PHUT * 60_000),
    },
    select: { id: true },
  })

  const kq = await taoVaGuiMa(email).catch((e) => {
    console.error('[dang-ky] gửi mã hỏng:', e)
    return { ok: false as const, loi: 'Chưa gửi được thư lúc này. Thử lại sau ít phút.' }
  })
  if (!kq.ok) {
    await db.pendingSignup.delete({ where: { id: ban.id } }).catch(() => 0)
    return loi({ form: kq.loi })
  }

  await datVeDangKy(ban.id)
  return {
    step: 'MA',
    values,
    emailChe: cheEmail(email),
    thongBao: `Đã gửi mã 6 số tới ${cheEmail(email)}. Mã có hiệu lực 5 phút.`,
  }
}

export async function guiLaiMaDangKy(prev: RegisterState): Promise<RegisterState> {
  const ban = await docBanDangKyCho()
  if (!ban) return hetHan()

  const chung = { step: 'MA' as const, values: prev.values, emailChe: cheEmail(ban.email) }

  const han = await kiemHanMucXinMa(ban.email)
  if (han.khoa) return { ...chung, errors: { ma: cauBaoHanMucXinMa(han.conLaiGiay) } }

  const kq = await taoVaGuiMa(ban.email).catch((e) => {
    console.error('[dang-ky] gửi lại mã hỏng:', e)
    return { ok: false as const, loi: 'Chưa gửi được thư lúc này. Thử lại sau ít phút.' }
  })
  return kq.ok
    ? { ...chung, thongBao: `Đã gửi mã mới tới ${cheEmail(ban.email)}.` }
    : { ...chung, errors: { ma: kq.loi } }
}

export async function xacThucMaDangKy(prev: RegisterState, form: FormData): Promise<RegisterState> {
  const ban = await docBanDangKyCho()
  if (!ban) return hetHan()

  const chung = { step: 'MA' as const, values: prev.values, emailChe: cheEmail(ban.email) }

  const khoaMail = khoaTaiKhoan(ban.email)
  const khoaIp = await khoaTheoIp()
  const khoa = [khoaMail, ...(khoaIp ? [khoaIp] : [])]
  const tt = await kiemKhoa(...khoa)
  if (tt.khoa) return { ...chung, errors: { ma: cauBaoKhoa(tt.conLaiGiay) } }

  const kq = await kiemMa(ban.email, String(form.get('ma') ?? ''))
  if (!kq.ok) {
    await ghiSai(...khoa)
    return { ...chung, errors: { ma: kq.loi } }
  }
  await xoaSai(...khoa)

  await db.pendingSignup.update({ where: { id: ban.id }, data: { emailVerified: true } })
  return {
    step: 'SDT',
    values: prev.values,
    emailChe: cheEmail(ban.email),
    thongBao: 'Đã xác thực email. Còn một bước cuối.',
  }
}

export async function hoanTatDangKy(prev: RegisterState, form: FormData): Promise<RegisterState> {
  const phone = String(form.get('phone') ?? '').replace(/\s/g, '')
  const next = String(form.get('next') ?? '/')

  const ban = await docBanDangKyCho()
  if (!ban) return hetHan()

  const chung = { step: 'SDT' as const, values: prev.values, emailChe: cheEmail(ban.email), phone }

  if (!ban.emailVerified) return hetHan()

  if (!PHONE_RE.test(phone)) {
    return { ...chung, errors: { phone: 'Số điện thoại 10 số, bắt đầu bằng 0' } }
  }

  const [theoTk, theoMail, theoSdt] = await Promise.all([
    db.user.findUnique({ where: { username: ban.username }, select: { id: true } }),
    db.user.findUnique({ where: { email: ban.email }, select: { id: true } }),
    db.user.findUnique({ where: { phone }, select: { id: true } }),
  ])
  if (theoSdt) return { ...chung, errors: { phone: 'Số điện thoại này đã có tài khoản khác dùng' } }
  if (theoTk) {
    return { ...chung, errors: { form: `Tài khoản "${ban.username}" vừa có người khác lấy mất. Bắt đầu lại với tên khác.` } }
  }
  if (theoMail) {
    return { ...chung, errors: { form: 'Email này vừa được đăng ký ở nơi khác. Dùng tài khoản + mật khẩu để đăng nhập.' } }
  }

  const day = await db.pendingSignup.findUnique({ where: { id: ban.id }, select: { passwordHash: true } })
  if (!day) return hetHan()

  const user = await db.user.create({
    data: {
      fullName: ban.fullName,
      username: ban.username,
      email: ban.email,
      passwordHash: day.passwordHash,
      phone,
      roles: 'USER',
    },
    select: { id: true },
  })

  await db.pendingSignup.delete({ where: { id: ban.id } }).catch(() => 0)
  await xoaVeDangKy()
  await setSession(user.id)
  redirect(duongDanNoiBo(next))
}

export async function huyDangKy(): Promise<void> {
  const ban = await docBanDangKyCho()
  if (ban) await db.pendingSignup.delete({ where: { id: ban.id } }).catch(() => 0)
  await xoaVeDangKy()
  redirect('/dang-ky')
}

function hetHan(): RegisterState {
  return {
    step: 'THONG_TIN',
    values: { fullName: '', username: '', email: '' },
    errors: { form: `Phiên đăng ký đã hết hạn (quá ${HAN_PHUT} phút). Nhập lại từ đầu.` },
  }
}
