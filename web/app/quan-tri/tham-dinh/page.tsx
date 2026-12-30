import type { Metadata } from 'next'
import { batBuocNoiBo } from '@/lib/auth/guard'
import { LAM_KIEM_DUYET } from '@/lib/auth/quyen-quan-tri'
import Link from 'next/link'
import { getLegalQueue, getQueueStats } from '@/lib/data/legal'
import { LEGAL_STATUS, RISK_FLAGS } from '@/lib/domain/status'
import { formatArea, formatPriceByTx, timeAgo } from '@/lib/domain/format'
import { propertyTypeLabel } from '@/lib/domain/taxonomy'
import { QueueFilters } from './QueueFilters'

export const metadata: Metadata = { title: 'Hàng đợi thẩm định', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function QueuePage({
  searchParams,
}: {
  searchParams: Promise<{ moi?: string; 'qua-han'?: string; 'uu-tien'?: string; 'cua-toi'?: string; 'trang-thai'?: string; q?: string; trang?: string }>
}) {
  const sp = await searchParams
  const user = await batBuocNoiBo(LAM_KIEM_DUYET)

  const [{ items: queue, tong, trang, soTrang }, stats] = await Promise.all([
    getLegalQueue({
      newest: sp.moi === '1',
      overdueOnly: sp['qua-han'] === '1',
      priority: sp['uu-tien'] === '1' ? 1 : undefined,
      assignedToMe: sp['cua-toi'] === '1' ? user!.id : undefined,
      status: sp['trang-thai'] ? [sp['trang-thai']] : undefined,
      q: sp.q,
      trang: Number(sp.trang) || 1,
    }),
    getQueueStats(),
  ])

  /* eslint-disable-next-line react-hooks/purity */
  const now = Date.now()

  return (
    <div className="container-app py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-head-lg font-bold">Hàng đợi thẩm định pháp lý</h1>
          <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
            {tong.toLocaleString('vi-VN')} hồ sơ
            {soTrang > 1 && <> · trang {trang}/{soTrang}</>}
            {' · '}
            {sp.moi === '1'
              ? 'hồ sơ nộp sau hiện trước'
              : 'ưu tiên cao trước, cùng mức thì hồ sơ nộp sớm trước'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-body">
          <span className="badge badge-pending">Đang chờ {stats.open}</span>
          {stats.overdue > 0 && <span className="badge badge-danger">Quá hạn {stats.overdue}</span>}
          <span className="badge badge-verified">Duyệt hôm nay {stats.verifiedToday}</span>
        </div>
      </div>

      <div className="mt-4">
        <QueueFilters />
      </div>

      {queue.length === 0 ? (
        <div className="card mt-4 p-10 text-center">
          <h2 className="text-title-lg font-bold">Không có hồ sơ nào khớp bộ lọc</h2>
          <p className="mt-1.5 text-base" style={{ color: 'var(--text-muted)' }}>
            Thử bỏ bộ lọc hoặc kiểm tra lại từ khoá.
          </p>
          <Link href="/quan-tri/tham-dinh" className="btn btn-outline mt-4">Xoá bộ lọc</Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {queue.map((c) => {
            const flags = c.riskFlags.split(',').filter(Boolean)
            const listing = c.property.listings[0]
            const meta = LEGAL_STATUS[c.status]
            const overdue = c.slaDueAt && c.slaDueAt.getTime() < now
            const hoursLeft = c.slaDueAt ? Math.round((c.slaDueAt.getTime() - now) / 3600000) : null
            const docCount = c.property.documents.length

            return (
              <li key={c.id}>
                <Link href={`/quan-tri/tham-dinh/${c.id}`} className="card card-hover block p-3.5">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <span className="h-[5.375rem] w-full shrink-0 overflow-hidden rounded-[var(--radius-sm)] sm:w-[7.5rem]" style={{ background: 'var(--bg-muted)' }}>
                      {c.property.media[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.property.media[0].url} alt="" loading="lazy" className="h-full w-full object-cover" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`badge badge-${meta?.tone ?? 'muted'}`}>{meta?.short ?? c.status}</span>
                        <span className={`badge ${c.priority === 1 ? 'badge-danger' : c.priority === 2 ? 'badge-pending' : 'badge-muted'}`}>
                          {c.priority === 1 ? 'Ưu tiên cao' : c.priority === 2 ? 'Ưu tiên thường' : 'Ưu tiên thấp'}
                        </span>
                        {overdue ? (
                          <span className="badge badge-danger">Quá hạn {Math.abs(hoursLeft!)}h</span>
                        ) : hoursLeft !== null && hoursLeft < 4 ? (
                          <span className="badge badge-pending">Còn {hoursLeft}h</span>
                        ) : null}
                        {c.assignedToId === null && <span className="badge badge-info">Chưa phân công</span>}
                        {c.property.nationalCode && <span className="badge badge-verified">Có mã QG</span>}
                      </div>

                      <h2 className="mt-1.5 line-clamp-1 text-title font-bold">
                        {listing?.title ?? `${propertyTypeLabel(c.property.propertyType)} ${c.property.code}`}
                      </h2>

                      <p className="mt-0.5 text-body" style={{ color: 'var(--text-muted)' }}>
                        {c.property.code} · {c.property.addressLine}, {c.property.wardName}
                      </p>

                      <p className="mt-1 flex flex-wrap items-center gap-x-3 text-body" style={{ color: 'var(--text-muted)' }}>
                        <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                          {listing ? formatPriceByTx(listing.priceVnd, listing.transactionType) : '—'}
                        </span>
                        <span>{formatArea(c.property.areaSqm)}</span>
                        <span>· Chủ: {c.property.owner.fullName}</span>
                        <span>
                          {c.property.owner.kycStatus === 'PASSED'
                            ? <span style={{ color: 'var(--verified)' }}>· đã eKYC</span>
                            : <span style={{ color: 'var(--pending)' }}>· chưa eKYC</span>}
                        </span>
                        <span>· {docCount} giấy tờ</span>
                        <span>· nộp {timeAgo(c.submittedAt)}</span>
                      </p>

                      {flags.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {flags.map((f) => (
                            <span key={f} className="badge badge-pending text-caption" title={RISK_FLAGS[f]?.desc}>
                              ⚠ {RISK_FLAGS[f]?.label ?? f}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <span className="btn btn-sm btn-primary shrink-0 self-start sm:self-center">Mở thẩm định</span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {soTrang > 1 && (
        <nav className="mt-4 flex flex-wrap gap-1.5" aria-label="Phân trang">
          {Array.from({ length: soTrang }, (_, i) => i + 1)
            .filter((n) => n === 1 || n === soTrang || Math.abs(n - trang) <= 2)
            .map((n, i, arr) => {
              const u = new URLSearchParams(
                Object.entries(sp).filter(([, v]) => v) as [string, string][]
              )
              u.set('trang', String(n))
              return (
                <span key={n} className="flex gap-1.5">
                  {i > 0 && arr[i - 1] !== n - 1 && (
                    <span className="px-1" style={{ color: 'var(--text-subtle)' }}>…</span>
                  )}
                  <Link
                    href={`/quan-tri/tham-dinh?${u}`}
                    className="rounded-full border px-3 py-1.5 text-body font-semibold"
                    style={{
                      borderColor: n === trang ? 'var(--primary)' : 'var(--border-strong)',
                      background: n === trang ? 'var(--primary-soft)' : 'var(--surface)',
                      color: n === trang ? 'var(--primary-text)' : 'var(--text-muted)',
                    }}
                  >
                    {n}
                  </Link>
                </span>
              )
            })}
        </nav>
      )}
    </div>
  )
}
