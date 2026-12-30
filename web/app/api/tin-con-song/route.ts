import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tinCongKhai, tinDaXoa } from '@/lib/domain/listing-access'

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 })

  const tin = await db.listing.findUnique({ where: { id }, select: { status: true } })

  const tinhTrang = !tin || tinDaXoa(tin.status) ? 'xoa' : tinCongKhai(tin.status) ? 'con' : 'go'
  return NextResponse.json({ tinhTrang }, { headers: { 'Cache-Control': 'no-store' } })
}
