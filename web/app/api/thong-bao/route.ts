import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { id?: string; tatCa?: boolean }

  if (body.tatCa) {
    const r = await db.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: new Date() },
    })
    return NextResponse.json({ ok: true, soLuong: r.count })
  }

  if (typeof body.id === 'string' && body.id) {
    const r = await db.notification.updateMany({
      where: { id: body.id, userId: user.id, readAt: null },
      data: { readAt: new Date() },
    })
    return NextResponse.json({ ok: true, soLuong: r.count })
  }

  return NextResponse.json({ error: 'Thiếu id hoặc tatCa' }, { status: 400 })
}
