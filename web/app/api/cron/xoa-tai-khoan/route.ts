import { NextResponse } from 'next/server'
import { thucHienXoaDenHan } from '@/lib/data/xoa-tai-khoan'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const bimat = process.env.CRON_SECRET
  if (!bimat) {
    return NextResponse.json({ error: 'Chưa cấu hình CRON_SECRET' }, { status: 503 })
  }
  if (req.headers.get('authorization') !== `Bearer ${bimat}`) {
    return NextResponse.json({ error: 'Không có quyền' }, { status: 401 })
  }

  const r = await thucHienXoaDenHan()
  return NextResponse.json({ ok: true, daXoa: r.daXoa })
}
