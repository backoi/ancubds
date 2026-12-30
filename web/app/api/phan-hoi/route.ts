import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { baoPhanHoiMoi } from '@/lib/data/phan-hoi'
import { cauBaoHanMucGopY, kiemHanMucGopY } from '@/lib/auth/throttle'

const LOAI = new Set(['DANH_GIA', 'HO_TRO'])

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên không đọc được' }, { status: 400 })
  }

  const kind = String(body.kind ?? '')
  if (!LOAI.has(kind)) {
    return NextResponse.json({ ok: false, error: 'Loại phản hồi không hợp lệ' }, { status: 400 })
  }

  const score = kind === 'DANH_GIA' ? Number(body.score) : null
  if (kind === 'DANH_GIA' && (!Number.isInteger(score) || score! < 1 || score! > 5)) {
    return NextResponse.json({ ok: false, error: 'Hãy chọn một mức hài lòng' }, { status: 400 })
  }

  const cat = (v: unknown, n: number) => {
    const s = typeof v === 'string' ? v.trim() : ''
    return s ? s.slice(0, n) : null
  }
  const name = cat(body.name, 80)
  const phone = cat(body.phone, 20)

  if (kind === 'HO_TRO' && (!name || !phone)) {
    return NextResponse.json({ ok: false, error: 'Cần tên và số điện thoại để liên hệ lại' }, { status: 400 })
  }

  const user = await getSessionUser()

  const han = await kiemHanMucGopY(user?.id ?? null)
  if (han.khoa) {
    return NextResponse.json(
      { ok: false, error: cauBaoHanMucGopY(han.conLaiGiay) },
      { status: 429 },
    )
  }

  const fb = await db.feedback.create({
    data: {
      kind, score: score ?? null,
      message: cat(body.message, 2000),
      name, phone, email: cat(body.email, 120),
      path: cat(body.path, 300),
      userId: user?.id ?? null,
    },
    select: { id: true, kind: true, score: true, message: true, name: true, path: true },
  })

  try {
    await baoPhanHoiMoi(fb)
  } catch (e) {
    console.error('[phan-hoi] không báo được cho người trong sàn:', e)
  }

  return NextResponse.json({ ok: true })
}
