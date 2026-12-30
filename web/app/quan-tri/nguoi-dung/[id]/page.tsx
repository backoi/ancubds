import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { batBuocNoiBo } from '@/lib/auth/guard'
import { XEM_NGUOI_DUNG } from '@/lib/auth/quyen-quan-tri'
import { ROLE_LABELS } from '@/lib/auth/roles'
import { TRANG_THAI_TIN } from '@/lib/data/moderation'
import { formatArea, formatDate, formatInt, formatPriceByTx, maskPhone } from '@/lib/domain/format'

export const metadata: Metadata = {
  title: 'Tin đăng của người dùng',
  robots: { index: false, follow: false },
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await batBuocNoiBo(XEM_NGUOI_DUNG)
  const { id } = await params

  const u = await db.user.findUnique({
    where: { id },
    select: {
      id: true, fullName: true, username: true, phone: true, email: true,
      roles: true, kycStatus: true, createdAt: true, anonymizedAt: true,
    },
  })
  if (!u) notFound()

  const tin = await db.listing.findMany({
    where: { createdById: id },
    orderBy: [{ createdAt: 'desc' }],
    select: {
      id: true, code: true, slug: true, title: true, status: true,
      transactionType: true, priceVnd: true, publishedAt: true, createdAt: true,
      viewCount: true, contactCount: true, reportCount: true,
      property: { select: { code: true, areaSqm: true, wardName: true, addressLine: true } },
    },
  })

  const dem = tin.reduce<Record<string, number>>((a, t) => {
    a[t.status] = (a[t.status] ?? 0) + 1
    return a
  }, {})

  return (
    <div className="container-page py-5">
      <nav className="mb-3 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/quan-tri/nguoi-dung" className="hover:underline">Người dùng</Link>
        <span> / </span>
        <span style={{ color: 'var(--text)' }}>{u.fullName}</span>
      </nav>

      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-head font-bold">{u.fullName}</h1>
          {u.anonymizedAt && <span className="badge badge-danger">Đã xoá {formatDate(u.anonymizedAt)}</span>}
          {u.kycStatus === 'PASSED' && <span className="badge badge-verified">Đã eKYC</span>}
        </div>
        <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-body" style={{ color: 'var(--text-muted)' }}>
          {u.username && <div><dt className="inline font-semibold">Tài khoản: </dt><dd className="inline">{u.username}</dd></div>}
          {u.phone && <div><dt className="inline font-semibold">Điện thoại: </dt><dd className="inline">{maskPhone(u.phone)}</dd></div>}
          <div><dt className="inline font-semibold">Vai trò: </dt><dd className="inline">{u.roles.split(',').map((r) => ROLE_LABELS[r.trim()] ?? r).join(' · ')}</dd></div>
          <div><dt className="inline font-semibold">Tham gia: </dt><dd className="inline">{formatDate(u.createdAt)}</dd></div>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <h2 className="text-title font-bold">{formatInt(tin.length)} tin đăng</h2>
        {Object.entries(dem).sort((a, b) => b[1] - a[1]).map(([ma, so]) => (
          <span key={ma} className="badge badge-muted">
            {TRANG_THAI_TIN[ma as keyof typeof TRANG_THAI_TIN] ?? ma} {so}
          </span>
        ))}
      </div>

      {tin.length === 0 ? (
        <div className="card mt-3 p-10 text-center" style={{ color: 'var(--text-muted)' }}>
          Người này chưa đăng tin nào.
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {tin.map((l) => {
            const daGo = l.status === 'DELETED'
            return (
              <li key={l.id} className="card p-3.5">
                <div className="mb-1 flex flex-wrap items-center gap-1.5">
                  <span className={`badge ${daGo ? 'badge-danger' : l.status === 'PUBLISHED' ? 'badge-verified' : 'badge-muted'}`}>
                    {TRANG_THAI_TIN[l.status as keyof typeof TRANG_THAI_TIN] ?? l.status}
                  </span>
                  <span className="font-mono text-body" style={{ color: 'var(--text-subtle)' }}>{l.code}</span>
                  <span className="font-mono text-body" style={{ color: 'var(--text-subtle)' }}>{l.property.code}</span>
                  {l.reportCount > 0 && <span className="badge badge-danger">{l.reportCount} báo cáo</span>}
                </div>

                {daGo ? (
                  <p className="text-title font-bold">{l.title}</p>
                ) : (
                  <Link href={`/${l.slug}`} target="_blank" className="block text-title font-bold hover:underline">
                    {l.title}
                  </Link>
                )}

                <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--accent)' }}>
                    {formatPriceByTx(l.priceVnd, l.transactionType)}
                  </strong>
                  {' · '}{formatArea(l.property.areaSqm)}
                  {' · '}{l.property.wardName}
                  {' · '}{formatInt(l.viewCount)} lượt xem
                  {' · '}{formatInt(l.contactCount)} lượt liên hệ
                  {' · '}tạo {formatDate(l.createdAt)}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
