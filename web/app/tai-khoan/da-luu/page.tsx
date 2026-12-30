import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { getSessionUser } from '@/lib/auth/session'
import { getSavedListings, type SavedChange } from '@/lib/data/saved'
import { ListingCard } from '@/components/listing/ListingCard'
import { formatPrice , formatDate} from '@/lib/domain/format'
import { db } from '@/lib/db'
import { moTaNhieuBoLoc } from '@/lib/domain/mo-ta-bo-loc'
import { baoDuoc } from '@/lib/data/bao-bo-loc'
import { ThaoTacBoLoc } from './DongBoLoc'
import { CircleAlert, Heart, SlidersHorizontal } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export const metadata: Metadata = {
  title: 'Tin và bộ lọc đã lưu',
  robots: { index: false, follow: false },
}

export default async function SavedPage() {
  const user = await getSessionUser()
  if (!user) redirect('/dang-nhap?tiep=' + encodeURIComponent('/tai-khoan/da-luu'))

  const [items, boLoc] = await Promise.all([
    getSavedListings(user.id),
    db.savedSearch.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, queryJson: true, alertFreq: true, createdAt: true },
    }),
  ])
  const changed = items.filter((x) => x.changes.length > 0).length

  const boLocCoDuongDan = boLoc.flatMap((b) => {
    try {
      const d = JSON.parse(b.queryJson)?.duongDan
      return typeof d === 'string' && d.startsWith('/') && !d.startsWith('//') ? [{ ...b, duongDan: d }] : []
    } catch { return [] }
  })
  const moTa = await moTaNhieuBoLoc(boLocCoDuongDan.map((b) => b.duongDan))

  return (
    <div className="container-page py-8">
      <nav className="mb-3 text-body" style={{ color: 'var(--text-subtle)' }}>
        <Link href="/" className="hover:underline">Trang chủ</Link> / Đã lưu
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-display font-bold">Đã lưu</h1>
          <p className="mt-1.5 text-base" style={{ color: 'var(--text-muted)' }}>
            {items.length > 0
              ? <>Bạn đang lưu <strong>{items.length}</strong> tin. Danh sách gắn với tài khoản {user.phone}, đăng nhập máy nào cũng thấy.</>
              : <>Danh sách gắn với tài khoản {user.phone}, đăng nhập máy nào cũng thấy.</>}
          </p>
        </div>
        {items.length > 0 && (
          <Link href="/nha-dat-ban" className="btn btn-outline">Tìm thêm nhà đất</Link>
        )}
      </div>

      {changed > 0 && (
        <div
          className="mt-5 flex items-start gap-3 rounded-[var(--radius)] border p-4"
          style={{ background: 'var(--primary-soft)', borderColor: 'var(--border-strong)' }}
        >
          <CircleAlert size={CO_ICON.lon} strokeWidth={NET_ICON} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="text-base" style={{ color: 'var(--primary-text)' }}>
            <strong>{changed}</strong> tin có thay đổi kể từ lúc bạn lưu — giá, tình trạng hiển thị hoặc kết quả thẩm định.
            Chi tiết ghi ngay trên từng tin bên dưới.
          </p>
        </div>
      )}

      <h2 className="mt-8 text-head font-bold">
        Tin đã lưu {items.length > 0 && <span style={{ color: 'var(--text-subtle)' }}>({items.length})</span>}
      </h2>

      {items.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {items.map(({ listing, savedAt, changes }) => (
            <div key={listing.id}>
              {changes.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {changes.map((c) => <ChangeChip key={c.kind} change={c} />)}
                </div>
              )}
              <ListingCard l={listing} saved />
              <p className="mt-1.5 px-1 text-body" style={{ color: 'var(--text-subtle)' }}>
                Lưu ngày {formatDate(savedAt)}
              </p>
            </div>
          ))}
        </div>
      )}

      <h2 className="mt-10 text-head font-bold">
        Bộ lọc đã lưu {boLocCoDuongDan.length > 0 && <span style={{ color: 'var(--text-subtle)' }}>({boLocCoDuongDan.length})</span>}
      </h2>
      <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
        Mở lại đúng bộ tiêu chí đã chọn, không phải lọc lại từ đầu.
      </p>

      {boLocCoDuongDan.length === 0 ? (
        <div className="card mt-4 flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full" style={{ background: 'var(--bg-muted)' }}>
            <SlidersHorizontal size={CO_ICON.to} strokeWidth={NET_ICON} aria-hidden="true" />
          </span>
          <h3 className="text-title-lg font-bold">Chưa lưu bộ lọc nào</h3>
          <p className="max-w-lg text-base" style={{ color: 'var(--text-muted)' }}>
            Khi đang xem danh sách, chọn xong khu vực, tầm giá và loại hình thì bấm
            <strong> Lưu bộ lọc này</strong>. Lần sau mở lại chỉ mất một cú bấm.
          </p>
          <Link href="/nha-dat-ban" className="btn btn-primary mt-1">Bắt đầu lọc nhà đất bán</Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {boLocCoDuongDan.map((b, i) => (
            <li key={b.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={b.duongDan} className="text-title font-bold hover:underline">{b.name}</Link>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(moTa[i] ?? []).map((m, j) => (
                      <span
                        key={j}
                        className="badge"
                        style={m.manh
                          ? { background: 'var(--primary-soft)', color: 'var(--primary-text)' }
                          : { background: 'var(--bg-muted)', color: 'var(--text-muted)' }}
                      >
                        {m.nhan}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1.5 text-body" style={{ color: 'var(--text-subtle)' }}>
                    Lưu ngày {formatDate(b.createdAt)}
                  </p>
                </div>
                <Link href={b.duongDan} className="btn btn-sm btn-outline">Mở bộ lọc</Link>
              </div>
              <div className="mt-3 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                <ThaoTacBoLoc id={b.id} tanSuat={b.alertFreq} baoDuoc={baoDuoc(b.duongDan) !== null} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ChangeChip({ change }: { change: SavedChange }) {
  const tone =
    change.kind === 'REMOVED' ? { bg: 'var(--danger-soft)', fg: 'var(--danger)' }
    : change.kind === 'PRICE_DOWN' ? { bg: 'var(--verified-soft)', fg: 'var(--verified)' }
    : change.kind === 'PRICE_UP' ? { bg: 'var(--pending-soft)', fg: 'var(--pending)' }
    : { bg: 'var(--verified-soft)', fg: 'var(--verified)' }

  const amount =
    change.kind === 'PRICE_DOWN' || change.kind === 'PRICE_UP'
      ? ` ${formatPrice(Math.abs(change.deltaVnd))}`
      : ''

  return (
    <span className="badge" style={{ background: tone.bg, color: tone.fg }}>
      {change.label}{amount}
    </span>
  )
}

function EmptyState() {
  return (
    <div className="card mt-6 flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full" style={{ background: 'var(--bg-muted)' }}>
        <Heart size={CO_ICON.to} strokeWidth={NET_ICON} aria-hidden="true" />
      </span>
      <h2 className="text-title-lg font-bold">Chưa lưu tin nào</h2>
      <p className="max-w-lg text-base" style={{ color: 'var(--text-muted)' }}>
        Bấm vào trái tim ở góc mỗi tin để lưu lại. Sau đó sàn sẽ báo cho bạn khi tin
        đổi giá, bị gỡ, hoặc vừa qua thẩm định pháp lý.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Link href="/nha-dat-ban" className="btn btn-primary">Xem nhà đất bán</Link>
        <Link href="/nha-dat-cho-thue" className="btn btn-outline">Xem nhà đất cho thuê</Link>
      </div>
    </div>
  )
}
