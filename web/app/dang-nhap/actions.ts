'use server'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { duongDanNoiBo } from '@/lib/auth/safe-next'
import { setSession } from '@/lib/auth/session'
import { verifyPassword } from '@/lib/auth/password'
import { cauBaoKhoa, ghiSai, khoaTaiKhoan, khoaTheoIp, kiemKhoa, xoaSai } from '@/lib/auth/throttle'
import type { PasswordState } from './constants'

export async function loginWithPassword(
  _prev: PasswordState, form: FormData
): Promise<PasswordState> {
  const username = String(form.get('username') ?? '').trim().toLowerCase()
  const password = String(form.get('password') ?? '')
  const next = String(form.get('next') ?? '/')

  if (!username || !password) {
    return { username, error: 'Nhập đủ tài khoản và mật khẩu' }
  }

  const khoaTk = khoaTaiKhoan(username)
  const khoaIp = await khoaTheoIp()
  const khoa = [khoaTk, ...(khoaIp ? [khoaIp] : [])]
  const tt = await kiemKhoa(...khoa)
  if (tt.khoa) return { username, error: cauBaoKhoa(tt.conLaiGiay) }

  const user = await db.user.findUnique({
    where: { username },
    select: { id: true, passwordHash: true, anonymizedAt: true },
  })

  const ok = await verifyPassword(password, user?.passwordHash ?? null)

  if (!user || !ok || user.anonymizedAt) {
    await ghiSai(...khoa)
    return { username, error: 'Tài khoản hoặc mật khẩu không đúng' }
  }

  await xoaSai(...khoa)
  await setSession(user.id)
  redirect(duongDanNoiBo(next))
}
