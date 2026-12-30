import { ipNguoiGui } from './ip'

const BI_MAT = process.env.TURNSTILE_SECRET_KEY
const DIA_CHI = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export function capchaBat(): boolean {
  return Boolean(BI_MAT)
}

export async function capchaHopLe(the: unknown): Promise<boolean> {
  if (!BI_MAT) return true
  if (typeof the !== 'string' || the.length === 0 || the.length > 2048) return false

  const than = new URLSearchParams({ secret: BI_MAT, response: the })
  const ip = await ipNguoiGui().catch(() => 'khong-ro')
  if (ip && ip !== 'khong-ro') than.set('remoteip', ip)

  try {
    const res = await fetch(DIA_CHI, {
      method: 'POST',
      body: than,
      signal: AbortSignal.timeout(5_000),
    })
    if (!res.ok) return true
    const kq = (await res.json()) as { success?: boolean }
    return kq.success === true
  } catch {
    return true
  }
}
