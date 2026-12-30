import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { tinDaXoa } from '@/lib/domain/listing-access'

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 })
  }
  const { listingId, saved } = body as { listingId?: unknown; saved?: unknown }
  if (typeof listingId !== 'string') {
    return NextResponse.json({ error: 'Thiếu listingId' }, { status: 400 })
  }

  const tin = await db.listing.findUnique({ where: { id: listingId }, select: { id: true, status: true } })
  if (!tin || tinDaXoa(tin.status)) return NextResponse.json({ error: 'Không tìm thấy tin' }, { status: 404 })

  const dangLuu = await db.savedItem.findUnique({
    where: { userId_listingId: { userId: user.id, listingId } },
    select: { userId: true },
  })

  if (saved && !dangLuu) {
    await db.savedItem.create({ data: { userId: user.id, listingId } })
    await db.listing.update({ where: { id: listingId }, data: { saveCount: { increment: 1 } } })
  } else if (!saved && dangLuu) {
    await db.savedItem.deleteMany({ where: { userId: user.id, listingId } })
    await db.listing.updateMany({
      where: { id: listingId, saveCount: { gt: 0 } },
      data: { saveCount: { decrement: 1 } },
    })
  }

  return NextResponse.json({ ok: true, saved: Boolean(saved) })
}
