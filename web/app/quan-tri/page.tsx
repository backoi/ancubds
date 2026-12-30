import type { Metadata } from 'next'
import { batBuocNoiBo } from '@/lib/auth/guard'
import { NOI_BO_TAT_CA } from '@/lib/auth/quyen-quan-tri'
import Link from 'next/link'
import { db } from '@/lib/db'
import { getQueueStats, getLegalQueue } from '@/lib/data/legal'
import { LEGAL_STATUS, RISK_FLAGS } from '@/lib/domain/status'
import { formatInt, timeAgo } from '@/lib/domain/format'

export const metadata: Metadata = { title: 'Tổng quan nội bộ', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function AdminHome() {
  await batBuocNoiBo(NOI_BO_TAT_CA)
  const [stats, queue, listingStats, reportOpen, byStatus] = await Promise.all([
    getQueueStats(),
    getLegalQueue({ overdueOnly: false }),
    Promise.all([
      db.listing.count({ where: { status: 'PUBLISHED' } }),
      db.listing.count({ where: { status: 'REPORTED_HOLD' } }),
      db.property.count({ where: { legalStatus: 'VERIFIED' } }),
      db.user.count(),
    ]),
    db.listing.count({ where: { reports: { some: { status: 'OPEN' } } } }),
    db.legalCase.groupBy({ by: ['status'], _count: true }),
  ])

  const [published, held, verified, users] = listingStats
  const urgent = queue.items.filter((c) => c.priority === 1).slice(0, 6)

  return (
    <div className="container-app py-6">
      <h1 className="text-head-lg font-bold">Tổng quan vận hành</h1>
      <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
        Số liệu thời gian thực từ hàng đợi thẩm định và tin đăng
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Hồ sơ đang chờ" value={stats.open} tone={stats.open > 50 ? 'pending' : 'primary'} href="/quan-tri/tham-dinh" />
        <Stat label="Quá hạn SLA" value={stats.overdue} tone={stats.overdue > 0 ? 'danger' : 'verified'} href="/quan-tri/tham-dinh?qua-han=1" />
        <Stat label="Ưu tiên cao" value={stats.highPriority} tone="pending" href="/quan-tri/tham-dinh?uu-tien=1" />
        <Stat label="Tin bị báo cáo" value={reportOpen} tone={reportOpen > 0 ? 'danger' : 'muted'} href="/quan-tri/tin-dang?bao_cao=1" />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Duyệt hôm nay" value={stats.verifiedToday} tone="verified" />
        <Stat label="Từ chối hôm nay" value={stats.rejectedToday} tone="muted" />
        <Stat label="Tin đang hiển thị" value={published} tone="muted" />
        <Stat label="Tài sản đã xác thực" value={verified} tone="verified" />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-title font-bold">Hồ sơ cần xử lý trước</h2>
            <Link href="/quan-tri/tham-dinh" className="btn btn-sm btn-outline">Xem hàng đợi</Link>
          </div>
          {urgent.length === 0 ? (
            <p className="py-6 text-center text-base" style={{ color: 'var(--text-muted)' }}>
              Không có hồ sơ ưu tiên cao. Hàng đợi đang trong tầm kiểm soát.
            </p>
          ) : (
            <ul className="space-y-2">
              {urgent.map((c) => {
                const flags = c.riskFlags.split(',').filter(Boolean)
                const overdue = c.slaDueAt && c.slaDueAt < new Date()
                return (
                  <li key={c.id}>
                    <Link href={`/quan-tri/tham-dinh/${c.id}`} className="card card-hover flex items-center gap-3 p-3">
                      <span className="h-12 w-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)]" style={{ background: 'var(--bg-muted)' }}>
                        {c.property.media[0] && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.property.media[0].url} alt="" className="h-full w-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-bold">
                          {c.property.listings[0]?.title ?? c.property.code}
                        </span>
                        <span className="block text-body" style={{ color: 'var(--text-muted)' }}>
                          {c.property.code} · {c.property.wardName} · nộp {timeAgo(c.submittedAt)}
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1">
                          {flags.slice(0, 3).map((f) => (
                            <span key={f} className="badge badge-pending text-caption">{RISK_FLAGS[f]?.label ?? f}</span>
                          ))}
                        </span>
                      </span>
                      {overdue && <span className="badge badge-danger shrink-0">Quá hạn</span>}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <aside className="card h-fit p-4">
          <h2 className="mb-3 text-title font-bold">Hồ sơ theo trạng thái</h2>
          <ul className="space-y-2">
            {byStatus
              .sort((a, b) => b._count - a._count)
              .map((s) => {
                const meta = LEGAL_STATUS[s.status]
                return (
                  <li key={s.status} className="flex items-center justify-between gap-2 text-base">
                    <span className={`badge badge-${meta?.tone ?? 'muted'}`}>{meta?.short ?? s.status}</span>
                    <span className="font-bold">{formatInt(s._count)}</span>
                  </li>
                )
              })}
          </ul>
          <div className="divider my-3" />
          <p className="text-body" style={{ color: 'var(--text-muted)' }}>
            Tổng người dùng: <strong style={{ color: 'var(--text)' }}>{formatInt(users)}</strong><br />
            Tin tạm ẩn do báo cáo: <strong style={{ color: 'var(--text)' }}>{formatInt(held)}</strong>
          </p>
        </aside>
      </div>
    </div>
  )
}

function Stat({ label, value, tone, href }: { label: string; value: number; tone: string; href?: string }) {
  const inner = (
    <>
      <p className="text-body font-semibold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>{label}</p>
      <p className="mt-1 text-display font-bold leading-none" style={{ color: `var(--${tone === 'muted' ? 'text' : tone})` }}>
        {formatInt(value)}
      </p>
    </>
  )
  return href
    ? <Link href={href} className="card card-hover block p-4">{inner}</Link>
    : <div className="card p-4">{inner}</div>
}
