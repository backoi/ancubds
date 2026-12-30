import { NextResponse } from 'next/server'
import { guiBaoBoLoc } from '@/lib/data/bao-bo-loc'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const bimat = process.env.CRON_SECRET
  if (!bimat) {
    return NextResponse.json({ error: 'Chưa cấu hình CRON_SECRET' }, { status: 503 })
  }
  if (req.headers.get('authorization') !== `Bearer ${bimat}`) {
    return NextResponse.json({ error: 'Không có quyền' }, { status: 401 })
  }

  const r = await guiBaoBoLoc()
  return NextResponse.json({ ok: true, ...r })
}
