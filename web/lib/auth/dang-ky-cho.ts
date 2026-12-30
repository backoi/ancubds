import 'server-only'
import { cookies } from 'next/headers'
import { db } from '../db'
import { docVe, taoVe } from './ve-xac-thuc'

const COOKIE = 'bds_dang_ky'

export const HAN_PHUT = 30

export async function datVeDangKy(id: string) {
  const store = await cookies()
  store.set(COOKIE, taoVe(id, 'dang-ky', HAN_PHUT * 60_000), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: HAN_PHUT * 60,
    secure: process.env.NODE_ENV === 'production',
  })
}

export async function xoaVeDangKy() {
  const store = await cookies()
  store.delete(COOKIE)
}

export type BanDangKyCho = {
  id: string
  email: string
  fullName: string
  username: string
  emailVerified: boolean
}

export async function docBanDangKyCho(): Promise<BanDangKyCho | null> {
  const store = await cookies()
  const id = docVe(store.get(COOKIE)?.value, 'dang-ky')
  if (!id) return null

  const r = await db.pendingSignup.findUnique({
    where: { id },
    select: { id: true, email: true, fullName: true, username: true, emailVerified: true, expiresAt: true },
  })
  if (!r || r.expiresAt < new Date()) return null

  const { expiresAt: _bo, ...con } = r
  return con
}

export async function donBanHetHan() {
  await db.pendingSignup.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => 0)
}
