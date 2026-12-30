import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { formatLichHen, maskPhone } from '@/lib/domain/format'
import { CalendarDays } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { ThaoTacLich } from './ThaoTacLich'

export const metadata: Metadata = {
  title: 'Lịch xem nhà',
  robots: { index: false, follow: false },
}

const DANG_MO = ['REQUESTED', 'CONFIRMED', 'RESCHEDULED']

function nhanTrangThai(tt: string, laChu: boolean): { chu: string; nen: string; mau: string } {
  switch (tt) {
    case 'REQUESTED':
      return laChu
        ? { chu: 'Chờ bạn trả lời', nen: 'var(--pending-soft)', mau: 'var(--pending)' }
        : { chu: 'Chờ chủ tin xác nhận', nen: 'var(--pending-soft)', mau: 'var(--pending)' }
    case 'CONFIRMED':
      return { chu: 'Đã hẹn chắc', nen: 'var(--verified-soft)', mau: 'var(--verified)' }
    case 'RESCHEDULED':
      return laChu
        ? { chu: 'Đã đề nghị giờ khác, chờ khách đồng ý', nen: 'var(--pending-soft)', mau: 'var(--pending)' }
        : { chu: 'Chủ tin đề nghị giờ khác', nen: 'var(--pending-soft)', mau: 'var(--pending)' }
    case 'DONE':
      return { chu: 'Đã xem xong', nen: 'var(--bg-muted)', mau: 'var(--text-muted)' }
    case 'NO_SHOW':
      return { chu: 'Khách không tới', nen: 'var(--danger-soft)', mau: 'var(--danger)' }
    case 'CANCELLED':
      return { chu: 'Đã huỷ', nen: 'var(--bg-muted)', mau: 'var(--text-muted)' }
    default:
      return { chu: tt, nen: 'var(--bg-muted)', mau: 'var(--text-muted)' }
  }
}

export default async function Page() {
  const user = await getSessionUser()
  if (!user) redirect('/dang-nhap?tiep=' + encodeURIComponent('/tai-khoan/lich-xem'))

  const chonTin = {
    select: {
      slug: true, title: true, code: true, contactName: true, contactPhone: true,
      property: { select: { wardName: true, provinceName: true } },
    },
  }

  const [toiDat, khachDat] = await Promise.all([
    db.viewing.findMany({
      where: { buyerId: user.id },
      orderBy: { scheduledAt: 'asc' },
      select: { id: true, scheduledAt: true, status: true, note: true, outcome: true, listing: chonTin },
    }),
    db.viewing.findMany({
      where: { listing: { createdById: user.id } },
      orderBy: { scheduledAt: 'asc' },
      select: {
        id: true, scheduledAt: true, status: true, note: true, outcome: true,
        listing: chonTin,
        buyer: { select: { fullName: true, phone: true } },
      },
    }),
  ])

  const dangCho = khachDat.filter((v) => v.status === 'REQUESTED').length

  return (
    <div className="container-page py-8">
      <nav className="mb-3 text-body" style={{ color: 'var(--text-subtle)' }}>
        <Link href="/" className="hover:underline">Trang chủ</Link> / Lịch xem nhà
      </nav>

      <h1 className="text-display font-bold">Lịch xem nhà</h1>
      <p className="mt-1.5 max-w-3xl text-base" style={{ color: 'var(--text-muted)' }}>
        Sàn giữ hộ lịch hẹn và trạng thái của nó. Việc gọi điện, dẫn đường và xem nhà
        vẫn là giữa hai bên — sàn không đi cùng và không đứng ra bảo đảm.
      </p>

      {dangCho > 0 && (
        <p className="mt-4 rounded-[var(--radius)] border p-3.5 text-base"
           style={{ background: 'var(--pending-soft)', borderColor: 'var(--pending)', color: 'var(--pending)' }}>
          <strong>{dangCho}</strong> khách đang chờ bạn trả lời. Trả lời sớm thì khách
          không đi xem chỗ khác.
        </p>
      )}

      <h2 className="mt-8 text-head font-bold">
        Khách đặt xem tin của bạn {khachDat.length > 0 && <span style={{ color: 'var(--text-subtle)' }}>({khachDat.length})</span>}
      </h2>
      {khachDat.length === 0 ? (
        <p className="card mt-3 p-5 text-base" style={{ color: 'var(--text-muted)' }}>
          Chưa có khách nào đặt lịch. Tin có ảnh rõ và địa chỉ đầy đủ thường được đặt lịch nhiều hơn.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {xepTheoUuTien(khachDat).map((v) => (
            <li key={v.id} className="card p-4">
              <DongHen v={v} laChu />
              <p className="mt-2 text-base">
                Khách: <strong>{v.buyer.fullName}</strong>{' '}
                <a href={`tel:${v.buyer.phone}`} className="link">{v.buyer.phone}</a>
              </p>
              {v.note && (
                <p className="mt-1.5 rounded-[var(--radius-sm)] p-2.5 text-base"
                   style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}>
                  “{v.note}”
                </p>
              )}
              <ThaoTacLich id={v.id} trangThai={v.status} laChu daQuaGio={v.scheduledAt < new Date()} />
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 text-head font-bold">
        Lịch bạn đã đặt {toiDat.length > 0 && <span style={{ color: 'var(--text-subtle)' }}>({toiDat.length})</span>}
      </h2>
      {toiDat.length === 0 ? (
        <div className="card mt-3 flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full" style={{ background: 'var(--bg-muted)' }}>
            <CalendarDays size={CO_ICON.to} strokeWidth={NET_ICON} aria-hidden="true" />
          </span>
          <h3 className="text-title-lg font-bold">Chưa đặt lịch xem nhà nào</h3>
          <p className="max-w-lg text-base" style={{ color: 'var(--text-muted)' }}>
            Ở mỗi trang tin, trong ô liên hệ bên phải có nút <strong>Đặt lịch xem nhà</strong>.
            Chọn ngày giờ bạn tiện, chủ tin xác nhận hoặc đề nghị giờ khác.
          </p>
          <Link href="/nha-dat-ban" className="btn btn-primary mt-1">Xem nhà đất bán</Link>
        </div>
      ) : (
        <ul className="mt-3 space-y-3">
          {xepTheoUuTien(toiDat).map((v) => (
            <li key={v.id} className="card p-4">
              <DongHen v={v} laChu={false} />
              <p className="mt-2 text-base" style={{ color: 'var(--text-muted)' }}>
                Người đăng: <strong style={{ color: 'var(--text)' }}>{v.listing.contactName}</strong>
                {' · '}{maskPhone(v.listing.contactPhone)}
                {' · '}<Link href={`/${v.listing.slug}`} className="link">xem số ở trang tin</Link>
              </p>
              {v.note && (
                <p className="mt-1.5 rounded-[var(--radius-sm)] p-2.5 text-base"
                   style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}>
                  Lời nhắn của bạn: “{v.note}”
                </p>
              )}
              <ThaoTacLich id={v.id} trangThai={v.status} laChu={false} daQuaGio={v.scheduledAt < new Date()} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function xepTheoUuTien<T extends { status: string; scheduledAt: Date }>(ds: T[]): T[] {
  const mo = ds.filter((v) => DANG_MO.includes(v.status))
    .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime())
  const dong = ds.filter((v) => !DANG_MO.includes(v.status))
    .sort((a, b) => b.scheduledAt.getTime() - a.scheduledAt.getTime())
  return [...mo, ...dong]
}

function DongHen({ v, laChu }: {
  v: {
    scheduledAt: Date; status: string; outcome: string | null
    listing: { slug: string; title: string; code: string; property: { wardName: string; provinceName: string | null } | null }
  }
  laChu: boolean
}) {
  const nhan = nhanTrangThai(v.status, laChu)
  const quaGio = v.scheduledAt < new Date() && DANG_MO.includes(v.status)

  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <Link href={`/${v.listing.slug}`} className="block text-title font-bold hover:underline">
          {v.listing.title}
        </Link>
        <p className="mt-0.5 text-body" style={{ color: 'var(--text-subtle)' }}>
          <span className="font-mono">{v.listing.code}</span>
          {v.listing.property && (
            <> · {[v.listing.property.wardName, v.listing.property.provinceName].filter(Boolean).join(', ')}</>
          )}
        </p>
        <p className="mt-1.5 text-title font-bold">{formatLichHen(v.scheduledAt)}</p>
        {quaGio && (
          <p className="mt-0.5 text-body font-semibold" style={{ color: 'var(--pending)' }}>
            Giờ hẹn đã qua mà chưa ai chốt kết quả.
          </p>
        )}
        {v.outcome && (
          <p className="mt-0.5 text-body" style={{ color: 'var(--text-muted)' }}>{v.outcome}</p>
        )}
      </div>
      <span className="badge shrink-0" style={{ background: nhan.nen, color: nhan.mau }}>{nhan.chu}</span>
    </div>
  )
}
