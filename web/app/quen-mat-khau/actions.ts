'use server'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { setSession, thuHoiMoiPhien } from '@/lib/auth/session'
import { hashPassword } from '@/lib/auth/password'
import { cheEmail, chuanHoaEmail, emailHopLe } from '@/lib/auth/email'
import { kiemMa, taoVaGuiMa } from '@/lib/auth/otp-email'
import { cauBaoHanMucXinMa, cauBaoKhoa, ghiSai, khoaTaiKhoan, khoaTheoIp, kiemHanMucXinMa, kiemKhoa, xoaSai } from '@/lib/auth/throttle'
import {
  datChoNhapMa, datDaXacThuc, docChoNhapMa, docDaXacThuc, xoaDoDang,
} from '@/lib/auth/quen-mat-khau-cho'
import { cauDaXinMa } from './constants'
import type { QuenState } from './constants'

export async function guiMaQuen(_prev: QuenState, form: FormData): Promise<QuenState> {
  const email = chuanHoaEmail(String(form.get('email') ?? ''))
  if (!emailHopLe(email)) return { step: 'EMAIL', email, error: 'Địa chỉ email không hợp lệ' }

  const han = await kiemHanMucXinMa(email)
  if (han.khoa) return { step: 'EMAIL', email, error: cauBaoHanMucXinMa(han.conLaiGiay) }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, anonymizedAt: true } })

  if (user && !user.anonymizedAt) {
    const kq = await taoVaGuiMa(email).catch((e) => {
      console.error('[quen-mat-khau] gửi mã hỏng:', e)
      return { ok: false as const, loi: 'gửi hỏng' }
    })
    if (!kq.ok) console.error('[quen-mat-khau] không gửi được mã cho một địa chỉ có thật')
  }

  await datChoNhapMa(email)
  return {
    step: 'MA',
    email,
    emailChe: cheEmail(email),
    thongBao: cauDaXinMa(cheEmail(email)),
  }
}

export async function guiLaiMaQuen(prev: QuenState): Promise<QuenState> {
  void prev
  const email = await docChoNhapMa()
  if (!email) return hetHan()
  const chung = { step: 'MA' as const, email, emailChe: cheEmail(email) }

  const han = await kiemHanMucXinMa(email)
  if (han.khoa) return { ...chung, error: cauBaoHanMucXinMa(han.conLaiGiay) }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, anonymizedAt: true } })
  if (user && !user.anonymizedAt) {
    const kq = await taoVaGuiMa(email).catch(() => ({ ok: false as const }))
    if (!kq.ok) console.error('[quen-mat-khau] gửi lại mã hỏng')
  }

  return { ...chung, thongBao: `Nếu địa chỉ ${cheEmail(email)} có tài khoản, mã mới đã được gửi tới đó.` }
}

export async function xacThucMaQuen(_prev: QuenState, form: FormData): Promise<QuenState> {
  const email = await docChoNhapMa()
  if (!email) return hetHan()
  const chung = { step: 'MA' as const, email, emailChe: cheEmail(email) }

  const khoa = [khoaTaiKhoan(email), ...((await khoaTheoIp()) ? [(await khoaTheoIp())!] : [])]
  const tt = await kiemKhoa(...khoa)
  if (tt.khoa) return { ...chung, error: cauBaoKhoa(tt.conLaiGiay) }

  const CAU_LOI_CHUNG = 'Mã không đúng hoặc đã hết hạn. Xin mã mới nếu cần.'
  const ma = String(form.get('ma') ?? '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(ma)) return { ...chung, error: 'Mã gồm 6 chữ số.' }

  const kq = await kiemMa(email, ma)
  if (!kq.ok) {
    await ghiSai(...khoa)
    return { ...chung, error: CAU_LOI_CHUNG }
  }
  await xoaSai(...khoa)

  const ve = await datDaXacThuc(email)
  return { step: 'MAT_KHAU', email, emailChe: cheEmail(email), ve, thongBao: 'Xác thực xong. Đặt mật khẩu mới.' }
}

export async function datMatKhauMoi(_prev: QuenState, form: FormData): Promise<QuenState> {
  const mk = String(form.get('password') ?? '')
  const mk2 = String(form.get('password2') ?? '')

  const email = await docDaXacThuc()
  if (!email) return hetHan()
  const chung = { step: 'MAT_KHAU' as const, email, emailChe: cheEmail(email) }

  if (mk.length < 8) return { ...chung, error: 'Mật khẩu tối thiểu 8 ký tự' }
  if (mk.length > 200) return { ...chung, error: 'Mật khẩu quá dài' }
  if (mk !== mk2) return { ...chung, error: 'Hai lần nhập mật khẩu không giống nhau' }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, username: true, anonymizedAt: true } })
  if (!user || user.anonymizedAt) return hetHan()
  if (mk.toLowerCase() === (user.username ?? '').toLowerCase() || mk.toLowerCase() === email) {
    return { ...chung, error: 'Mật khẩu không được trùng tài khoản hoặc email' }
  }

  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(mk) } })

  await thuHoiMoiPhien(user.id)

  await xoaDoDang()
  await setSession(user.id)
  redirect('/')
}

export async function doiEmailQuen(): Promise<void> {
  await xoaDoDang()
  redirect('/quen-mat-khau')
}

function hetHan(): QuenState {
  return { step: 'EMAIL', error: 'Phiên đặt lại mật khẩu đã hết hạn. Nhập lại email để nhận mã mới.' }
}
