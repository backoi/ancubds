import 'server-only'
import { db } from '../db'
import { ipNguoiGui } from './ip'

const NGUONG = 5
const BAC_KHOA_PHUT = [15, 30, 60]
const QUEN_SAU_GIO = 24

export type TrangThaiKhoa = { khoa: boolean; conLaiGiay: number }

function phutKhoa(fails: number): number {
  const bac = Math.floor(fails / NGUONG) - 1
  return BAC_KHOA_PHUT[Math.min(Math.max(bac, 0), BAC_KHOA_PHUT.length - 1)]
}

const IP_NOI_BO = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1', 'khong-ro'])

export async function khoaTheoIp(): Promise<string | null> {
  const ip = await ipNguoiGui()
  return IP_NOI_BO.has(ip) ? null : `ip:${ip}`
}

export function khoaTaiKhoan(tenDangNhap: string): string {
  return `user:${tenDangNhap.trim().toLowerCase()}`
}

export async function kiemKhoa(...keys: string[]): Promise<TrangThaiKhoa> {
  const ds = await db.loginThrottle.findMany({
    where: { key: { in: keys }, lockedUntil: { gt: new Date() } },
    select: { lockedUntil: true },
  })
  if (ds.length === 0) return { khoa: false, conLaiGiay: 0 }
  const muon = Math.max(...ds.map((x) => x.lockedUntil!.getTime()))
  return { khoa: true, conLaiGiay: Math.ceil((muon - Date.now()) / 1000) }
}

export async function ghiSai(...keys: string[]): Promise<void> {
  const now = new Date()
  const quen = new Date(now.getTime() - QUEN_SAU_GIO * 3600_000)

  for (const key of keys) {
    const cu = await db.loginThrottle.findUnique({ where: { key } })
    const fails = (!cu || cu.lastFailAt < quen ? 0 : cu.fails) + 1
    const khoaToi =
      fails % NGUONG === 0 ? new Date(now.getTime() + phutKhoa(fails) * 60_000) : cu?.lockedUntil ?? null

    await db.loginThrottle.upsert({
      where: { key },
      create: { key, fails, lastFailAt: now, lockedUntil: khoaToi },
      update: { fails, lastFailAt: now, lockedUntil: khoaToi },
    })
  }
}

export async function xoaSai(...keys: string[]): Promise<void> {
  await db.loginThrottle.deleteMany({ where: { key: { in: keys } } })
}

export function cauBaoKhoa(conLaiGiay: number): string {
  const phut = Math.max(1, Math.ceil(conLaiGiay / 60))
  return `Sai quá nhiều lần. Thử lại sau ${phut} phút.`
}

export function khoaXinMa(dinhDanh: string): string {
  return `xin-ma:${dinhDanh.trim().toLowerCase()}`
}

export async function kiemHanMucXinMa(email: string): Promise<TrangThaiKhoa> {
  const ip = await khoaTheoIp()
  return kiemVaGhi([khoaXinMa(email), ...(ip ? [khoaXinMa(ip)] : [])])
}

export async function kiemHanMucGopY(userId: string | null): Promise<TrangThaiKhoa> {
  const ip = await khoaTheoIp()
  const keys = [
    ...(ip ? [`gop-y:${ip}`] : []),
    ...(userId ? [`gop-y:user:${userId}`] : []),
  ]
  if (keys.length === 0) return { khoa: false, conLaiGiay: 0 }
  return kiemVaGhi(keys)
}

export function cauBaoHanMucGopY(conLaiGiay: number): string {
  const phut = Math.max(1, Math.ceil(conLaiGiay / 60))
  return `Bạn gửi nhanh quá. Thử lại sau ${phut} phút.`
}

async function kiemVaGhi(keys: string[]): Promise<TrangThaiKhoa> {
  const tt = await kiemKhoa(...keys)
  if (tt.khoa) return tt
  await ghiSai(...keys)
  return { khoa: false, conLaiGiay: 0 }
}

export function cauBaoHanMucXinMa(conLaiGiay: number): string {
  const phut = Math.max(1, Math.ceil(conLaiGiay / 60))
  return `Bạn đã yêu cầu mã quá nhiều lần. Thử lại sau ${phut} phút.`
}
