import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'

const TOI_DA_BYTE = 64 * 1024

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })

  const raw = await req.text()
  if (!raw || raw.length > TOI_DA_BYTE) {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 })
  }
  let than: unknown
  try {
    than = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 })
  }
  if (!than || typeof than !== 'object' || Array.isArray(than)) {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 })
  }

  const goi = than as { cuaAi?: unknown; draft?: unknown }
  const khaiDangSoanHo = typeof goi.cuaAi === 'string' ? goi.cuaAi : null
  if (khaiDangSoanHo && khaiDangSoanHo !== user.id) {
    return NextResponse.json({ error: 'Phiên đăng nhập đã đổi người' }, { status: 409 })
  }

  const draft = goi.draft !== undefined ? goi.draft : than
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 })
  }
  const duLieu = JSON.stringify(draft)

  await db.listingDraft.upsert({
    where: { userId: user.id },
    create: { userId: user.id, data: duLieu },
    update: { data: duLieu },
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
  const cua = new URL(req.url).searchParams.get('cua')
  if (cua && cua !== user.id) {
    return NextResponse.json({ error: 'Phiên đăng nhập đã đổi người' }, { status: 409 })
  }
  await db.listingDraft.deleteMany({ where: { userId: user.id } })
  return NextResponse.json({ ok: true })
}
