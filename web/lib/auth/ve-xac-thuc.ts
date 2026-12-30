import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'

export type MucDichVe = 'dang-ky' | 'quen-cho-ma' | 'quen-da-xac-thuc'

const HAN_MS = 15 * 60_000

function khoa(muc: MucDichVe): string {
  const k = process.env.SESSION_SECRET
  if (k && k.length >= 32) return `ve:${muc}:${k}`
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Thiếu SESSION_SECRET (tối thiểu 32 ký tự). Sinh bằng: openssl rand -hex 32')
  }
  return `ve:${muc}:khoa-chi-dung-cho-may-phat-trien-khong-bao-gio-len-server`
}

const ky = (muc: MucDichVe, payload: string) =>
  createHmac('sha256', khoa(muc)).update(payload).digest('hex')

export function taoVe(giaTri: string, muc: MucDichVe, hanMs = HAN_MS): string {
  const payload = `${giaTri}.${Date.now() + hanMs}`
  return `${payload}.${ky(muc, payload)}`
}

export function docVe(raw: string | undefined | null, muc: MucDichVe): string | null {
  if (!raw) return null
  const i = raw.lastIndexOf('.')
  if (i < 0) return null
  const payload = raw.slice(0, i)
  const sig = raw.slice(i + 1)
  const mong = ky(muc, payload)
  if (sig.length !== mong.length) return null
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(mong))) return null

  const j = payload.lastIndexOf('.')
  if (j < 0) return null
  const giaTri = payload.slice(0, j)
  const han = Number(payload.slice(j + 1))
  if (!giaTri || !Number.isFinite(han) || Date.now() > han) return null
  return giaTri
}
