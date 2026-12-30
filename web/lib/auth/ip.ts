import 'server-only'
import { headers } from 'next/headers'

export async function ipNguoiGui(): Promise<string> {
  const h = await headers()

  const real = h.get('x-real-ip')?.trim()
  if (real) return real

  const xff = h.get('x-forwarded-for')
  if (xff) {
    const phan = xff.split(',').map((x) => x.trim()).filter(Boolean)
    if (phan.length) return phan[phan.length - 1]
  }

  return 'khong-ro'
}
