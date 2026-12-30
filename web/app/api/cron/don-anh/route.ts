import { NextResponse } from 'next/server'
import { donAnhMoCoi } from '@/lib/anh/don-anh-mo-coi'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(req: Request) {
  const bimat = process.env.CRON_SECRET
  if (!bimat) {
    return NextResponse.json({ error: 'Chưa cấu hình CRON_SECRET' }, { status: 503 })
  }
  if (req.headers.get('authorization') !== `Bearer ${bimat}`) {
    return NextResponse.json({ error: 'Không có quyền' }, { status: 401 })
  }

  const chiLietKe = new URL(req.url).searchParams.get('thu') === '1'
  const r = await donAnhMoCoi({ chiLietKe })
  return NextResponse.json({ ok: true, chayThu: chiLietKe, ...r })
}
