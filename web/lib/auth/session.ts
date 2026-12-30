import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { db } from '../db'
import type { SessionUser } from './roles'

const COOKIE = 'bds_session'
const HAN_MS = 1000 * 60 * 60 * 24 * 30

function khoa(): string {
  const k = process.env.SESSION_SECRET
  if (k && k.length >= 32) return k
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Thiếu SESSION_SECRET (tối thiểu 32 ký tự). Sinh bằng: openssl rand -hex 32'
    )
  }
  return 'khoa-chi-dung-cho-may-phat-trien-khong-bao-gio-len-server'
}

function ky(payload: string): string {
  return createHmac('sha256', khoa()).update(payload).digest('hex')
}

function docMaPhien(raw: string | undefined): string | null {
  if (!raw) return null
  const i = raw.lastIndexOf('.')
  if (i < 0) return null
  const sessionId = raw.slice(0, i)
  const sig = raw.slice(i + 1)
  if (!sessionId) return null
  const mong = ky(sessionId)
  if (sig.length !== mong.length) return null
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(mong))) return null
  return sessionId
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies()
  const sessionId = docMaPhien(store.get(COOKIE)?.value)
  if (!sessionId) return null

  const phien = await db.session.findUnique({
    where: { id: sessionId },
    select: {
      revokedAt: true,
      expiresAt: true,
      user: { include: { org: { select: { name: true } } } },
    },
  })
  if (!phien) return null
  if (phien.revokedAt || phien.expiresAt.getTime() <= Date.now()) return null

  const u = phien.user
  if (u.anonymizedAt) return null

  return {
    id: u.id,
    phone: u.phone,
    fullName: u.fullName,
    avatarUrl: u.avatarUrl,
    roles: u.roles.split(',').filter(Boolean),
    kycStatus: u.kycStatus,
    orgId: u.orgId,
    orgName: u.org?.name ?? null,
  }
}

export async function setSession(userId: string) {
  const [store, h] = await Promise.all([cookies(), headers()])

  const ua = h.get('user-agent')?.slice(0, 300) ?? null
  const ip = h.get('x-real-ip')?.trim()
    || h.get('x-forwarded-for')?.split(',').map((x) => x.trim()).filter(Boolean).pop()
    || null

  await db.session.deleteMany({
    where: { userId, expiresAt: { lt: new Date(Date.now() - 30 * 86400_000) } },
  }).catch(() => 0)

  const phien = await db.session.create({
    data: { userId, expiresAt: new Date(Date.now() + HAN_MS), ip, userAgent: ua },
    select: { id: true },
  })

  store.set(COOKIE, `${phien.id}.${ky(phien.id)}`, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: HAN_MS / 1000,
    secure: process.env.NODE_ENV === 'production',
  })
}

export async function clearSession() {
  const store = await cookies()
  const sessionId = docMaPhien(store.get(COOKIE)?.value)
  if (sessionId) {
    await db.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }
  store.delete(COOKIE)
}

export async function thuHoiMoiPhien(userId: string): Promise<number> {
  const r = await db.session.updateMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    data: { revokedAt: new Date() },
  })
  return r.count
}

export { hasRole, ROLE_LABELS, INTERNAL_ROLES } from './roles'
export type { SessionUser } from './roles'
