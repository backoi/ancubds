import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { capchaBat, capchaHopLe } from '@/lib/auth/captcha'
import { conChoLienHe, duocXemTinRieng, tinDaXoa } from '@/lib/domain/listing-access'

const HAN_7_NGAY = 40
const HAN_30_NGAY = 100

const NGUONG_CAPCHA_GIO = 8

const GIO = 3600_000
const NGAY = 24 * GIO

type KetQuaXem =
  | { loai: 'daXem'; conLai: number }
  | { loai: 'vuot'; theoTuan: boolean }
  | { loai: 'moi'; conLai: number }

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Cần đăng nhập để xem số' }, { status: 401 })

  const { listingId, capchaThe } = await req.json()
  if (typeof listingId !== 'string') {
    return NextResponse.json({ error: 'Thiếu listingId' }, { status: 400 })
  }

  const bayGio = Date.now()
  const moc30 = new Date(bayGio - 30 * NGAY)
  const moc7 = new Date(bayGio - 7 * NGAY)
  const mocGio = new Date(bayGio - GIO)

  const ds = await db.lead.findMany({
    where: { buyerId: user.id, channel: 'PHONE_REVEAL', createdAt: { gte: moc30 } },
    select: { createdAt: true },
  })
  const dem30 = ds.length
  const dem7 = ds.filter((x) => x.createdAt >= moc7).length
  const demGio = ds.filter((x) => x.createdAt >= mocGio).length

  if (dem7 >= HAN_7_NGAY || dem30 >= HAN_30_NGAY) {
    return NextResponse.json({ error: cauVuotHanMuc(dem7 >= HAN_7_NGAY) }, { status: 429 })
  }

  if (capchaBat() && demGio >= NGUONG_CAPCHA_GIO && !(await capchaHopLe(capchaThe))) {
    return NextResponse.json(
      { canCapcha: true, error: 'Xác minh nhanh để tiếp tục xem số' },
      { status: 428 }
    )
  }

  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: { id: true, status: true, contactPhone: true, contactName: true, createdById: true, property: { select: { ownerId: true } } },
  })
  if (!listing || tinDaXoa(listing.status)) {
    return NextResponse.json({ error: 'Không tìm thấy tin' }, { status: 404 })
  }

  if (!conChoLienHe(listing.status) && !duocXemTinRieng(listing, user)) {
    return NextResponse.json({ error: 'Tin này không còn nhận liên hệ' }, { status: 403 })
  }

  const kq: KetQuaXem = await db.$transaction(async (tx) => {
    const loc = { buyerId: user.id, channel: 'PHONE_REVEAL' as const }

    const daXem = await tx.lead.findFirst({
      where: { ...loc, listingId, createdAt: { gte: moc30 } },
      select: { id: true },
    })
    const d7 = await tx.lead.count({ where: { ...loc, createdAt: { gte: moc7 } } })
    const d30 = await tx.lead.count({ where: { ...loc, createdAt: { gte: moc30 } } })

    if (daXem) return { loai: 'daXem', conLai: conLaiTu(d7, d30) }
    if (d7 >= HAN_7_NGAY) return { loai: 'vuot', theoTuan: true }
    if (d30 >= HAN_30_NGAY) return { loai: 'vuot', theoTuan: false }

    await tx.lead.create({
      data: {
        listingId, buyerId: user.id, assigneeId: listing.createdById,
        name: user.fullName, phone: user.phone ?? '',
        channel: 'PHONE_REVEAL', status: 'NEW',
      },
    })
    await tx.listing.update({ where: { id: listingId }, data: { contactCount: { increment: 1 } } })
    return { loai: 'moi', conLai: conLaiTu(d7 + 1, d30 + 1) }
  })

  if (kq.loai === 'vuot') {
    return NextResponse.json({ error: cauVuotHanMuc(kq.theoTuan) }, { status: 429 })
  }
  if (kq.loai === 'daXem') {
    return NextResponse.json({
      phone: listing.contactPhone,
      name: listing.contactName,
      remaining: kq.conLai,
    })
  }

  await db.notification.create({
    data: {
      userId: listing.createdById, kind: 'LIEN_HE',
      title: 'Có người xem số điện thoại của bạn',
      body: `${user.fullName}${user.phone ? ` (${user.phone})` : ''} vừa xem liên hệ của một tin đăng.`,
      link: '/tai-khoan/tin-dang',
    },
  })

  return NextResponse.json({
    phone: listing.contactPhone,
    name: listing.contactName,
    remaining: kq.conLai,
  })
}

function conLaiTu(d7: number, d30: number): number {
  return Math.max(0, Math.min(HAN_7_NGAY - d7, HAN_30_NGAY - d30))
}

function cauVuotHanMuc(theoTuan: boolean): string {
  return theoTuan
    ? `Bạn đã xem ${HAN_7_NGAY} số trong 7 ngày qua. Hạn mức nới dần khi các lượt cũ quá 7 ngày.`
    : `Bạn đã xem ${HAN_30_NGAY} số trong 30 ngày qua. Hạn mức nới dần khi các lượt cũ quá 30 ngày.`
}
