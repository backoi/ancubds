import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { tinDaXoa } from '@/lib/domain/listing-access'
import { baoTinBiBaoCao } from '@/lib/data/moderation'

const AUTO_HOLD_THRESHOLD = 5

const LY_DO_HOP_LE = new Set(['FAKE', 'WRONG_PRICE', 'ALREADY_SOLD', 'DUPLICATE', 'SCAM', 'OTHER'])

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Cần đăng nhập để báo cáo' }, { status: 401 })

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 })
  }
  const { listingId, reasonCode, note } = body as Record<string, unknown>
  if (typeof listingId !== 'string' || typeof reasonCode !== 'string') {
    return NextResponse.json({ error: 'Thiếu dữ liệu' }, { status: 400 })
  }
  if (!LY_DO_HOP_LE.has(reasonCode)) {
    return NextResponse.json({ error: 'Lý do không hợp lệ' }, { status: 400 })
  }
  if (note !== undefined && note !== null && typeof note !== 'string') {
    return NextResponse.json({ error: 'Ghi chú không hợp lệ' }, { status: 400 })
  }

  const tin = await db.listing.findUnique({
    where: { id: listingId },
    select: { id: true, status: true, title: true },
  })
  if (!tin || tinDaXoa(tin.status)) return NextResponse.json({ error: 'Không tìm thấy tin' }, { status: 404 })

  const daBao = await db.listingReport.findFirst({
    where: { listingId, reporterId: user.id },
    select: { id: true },
  })
  if (daBao) return NextResponse.json({ ok: true })

  await db.listingReport.create({
    data: {
      listingId, reasonCode, note: (note as string) || null,
      reporterId: user.id, reporterPhone: user.phone, status: 'OPEN',
    },
  })

  const nguoiBao = await db.listingReport.findMany({
    where: { listingId, status: 'OPEN' },
    select: { reporterId: true },
    distinct: ['reporterId'],
  })
  await db.listing.update({ where: { id: listingId }, data: { reportCount: nguoiBao.length } })

  const daTamAn = nguoiBao.length >= AUTO_HOLD_THRESHOLD && tin.status === 'PUBLISHED'
  if (daTamAn) {
    await db.listing.update({ where: { id: listingId }, data: { status: 'REPORTED_HOLD' } })
  }

  void baoTinBiBaoCao({
    listingId,
    tieuDe: tin.title,
    lyDo: reasonCode,
    ghiChu: (note as string) || null,
    soNguoiBao: nguoiBao.length,
    daTamAn,
  }).catch(() => 0)

  return NextResponse.json({ ok: true })
}
