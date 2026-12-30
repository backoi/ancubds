import type { Metadata } from 'next'
import Link from 'next/link'
import { db } from '@/lib/db'
import { LocKhuVuc } from './LocKhuVuc'
import { xepTheoTen } from '@/lib/domain/sort-vi'
import { formatDate, formatInt , formatDecimal} from '@/lib/domain/format'

export const metadata: Metadata = {
  title: 'Danh bạ môi giới bất động sản đã xác minh',
  description:
    'Danh sách môi giới có chứng chỉ hành nghề còn hiệu lực, đã định danh eKYC. Xem khu vực chuyên, số giao dịch và đánh giá trước khi liên hệ.',
  alternates: { canonical: '/moi-gioi' },
}
export const revalidate = 900

export default async function AgentsPage({
  searchParams,
}: { searchParams: Promise<{ phuong?: string; q?: string; 'xac-minh'?: string }> }) {
  const sp = await searchParams

  const [districts, agents, orgs] = await Promise.all([
    db.location.findMany({ where: { level: 'WARD' }, select: { id: true, name: true, slug: true }, orderBy: { name: 'asc' } }).then(xepTheoTen),
    db.agentProfile.findMany({
      where: {
        ...(sp['xac-minh'] === '1' ? { verified: true } : {}),
        ...(sp.q ? { user: { fullName: { contains: sp.q } } } : {}),
      },
      select: {
        id: true, licenseNo: true, licenseExpiry: true, verified: true,
        yearsExp: true, areas: true, bio: true, rating: true, dealsClosed: true,
        user: {
          select: {
            id: true, fullName: true, avatarUrl: true, kycStatus: true,
            org: { select: { name: true, kind: true } },
            _count: { select: { listings: { where: { status: 'PUBLISHED' } } } },
          },
        },
      },
      orderBy: [{ verified: 'desc' }, { dealsClosed: 'desc' }],
    }),
    db.organization.findMany({
      where: { kind: { in: ['BROKERAGE', 'AGENCY'] } },
      select: { id: true, name: true, kind: true, logoUrl: true, _count: { select: { members: true } } },
    }),
  ])

  const wardName = (id: string) => districts.find((d) => d.id === id)?.name ?? id
  const filtered = sp.phuong
    ? agents.filter((a) => a.areas.split(',').some((id) => districts.find((d) => d.id === id)?.slug === sp.phuong))
    : agents

  /* eslint-disable-next-line react-hooks/purity */
  const now = Date.now()

  return (
    <div className="container-page py-5">
      <nav aria-label="Đường dẫn" className="mb-3 flex items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span><span style={{ color: 'var(--text)' }}>Danh bạ môi giới</span>
      </nav>

      <h1 className="text-head font-bold sm:text-head-lg">Danh bạ môi giới bất động sản</h1>
      <p className="mt-1.5 max-w-3xl text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Môi giới có nhãn <span className="badge badge-verified">Đã xác minh</span> nghĩa là đã định danh eKYC
        và có chứng chỉ hành nghề còn hiệu lực. Sàn kiểm tra lại hiệu lực chứng chỉ hằng ngày; hết hạn thì
        tin đăng của môi giới đó tự bị ẩn.
      </p>

      <div className="card mt-4 flex flex-wrap items-center gap-2 p-3">
        <Link
          href={(() => {
            const p = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])
            if (sp['xac-minh'] === '1') p.delete('xac-minh')
            else p.set('xac-minh', '1')
            return `/moi-gioi${p.toString() ? `?${p}` : ''}`
          })()}
          className="rounded-full border px-3.5 py-1.5 text-body font-semibold transition-colors"
          style={{
            borderColor: sp['xac-minh'] === '1' ? 'var(--verified)' : 'var(--border-strong)',
            background: sp['xac-minh'] === '1' ? 'var(--verified-soft)' : 'transparent',
            color: sp['xac-minh'] === '1' ? 'var(--verified)' : 'var(--text-muted)',
          }}
        >
          Chỉ môi giới đã xác minh
        </Link>
        <LocKhuVuc districts={districts} />
        <span className="ml-auto text-body" style={{ color: 'var(--text-muted)' }}>
          {filtered.length} môi giới
        </span>
      </div>

      {filtered.length === 0 && (
        <div className="card mt-4 p-10 text-center">
          <h2 className="text-title-lg font-bold">Không có môi giới nào khớp bộ lọc</h2>
          <p className="mt-1.5 text-base" style={{ color: 'var(--text-muted)' }}>
            Thử bỏ bộ lọc khu vực, hoặc tắt &ldquo;Chỉ môi giới đã xác minh&rdquo;.
          </p>
          <Link href="/moi-gioi" className="btn btn-outline mt-4">Xoá bộ lọc</Link>
        </div>
      )}
      <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((a) => {
          const areas = a.areas.split(',').filter(Boolean).map(wardName)
          const expSoon = a.licenseExpiry.getTime() - now < 90 * 86400000
          return (
            <article key={a.id} className="card card-hover p-4">
              <Link href={`/moi-gioi/${a.id}`} className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-base font-bold"
                      style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}>
                  {a.user.fullName.split(' ').slice(-2).map((x) => x[0]).join('')}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-title font-bold hover:underline">{a.user.fullName}</h2>
                  {a.user.org && (
                    <p className="truncate text-body" style={{ color: 'var(--text-muted)' }}>{a.user.org.name}</p>
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {a.verified
                      ? <span className="badge badge-verified">Đã xác minh</span>
                      : <span className="badge badge-pending">Chờ xác minh</span>}
                    {a.user.kycStatus === 'PASSED' && <span className="badge badge-info">Đã eKYC</span>}
                  </div>
                </div>
              </Link>

              {a.bio && (
                <p className="mt-3 line-clamp-2 text-body leading-relaxed" style={{ color: 'var(--text-muted)' }}>{a.bio}</p>
              )}

              <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-center" style={{ borderColor: 'var(--border)' }}>
                {[
                  { l: 'Giao dịch', v: formatInt(a.dealsClosed) },
                  { l: 'Đánh giá', v: `${formatDecimal(a.rating)}★` },
                  { l: 'Kinh nghiệm', v: `${a.yearsExp} năm` },
                ].map((x) => (
                  <div key={x.l}>
                    <dt className="text-caption" style={{ color: 'var(--text-subtle)' }}>{x.l}</dt>
                    <dd className="text-title font-bold">{x.v}</dd>
                  </div>
                ))}
              </dl>

              {areas.length > 0 && (
                <p className="mt-2.5 text-meta" style={{ color: 'var(--text-muted)' }}>
                  Khu vực: {areas.join(', ')}
                </p>
              )}
              <p className="mt-1 text-caption" style={{ color: expSoon ? 'var(--pending)' : 'var(--text-subtle)' }}>
                Chứng chỉ {a.licenseNo} · hiệu lực đến {formatDate(a.licenseExpiry)}
              </p>

              <Link
                href={`/moi-gioi/${a.id}`}
                className="mt-2.5 inline-block text-meta font-semibold hover:underline"
                style={{ color: 'var(--primary-text)' }}
              >
                {a.user._count.listings} tin đăng trên sàn — xem tất cả →
              </Link>
            </article>
          )
        })}
      </div>

      {orgs.length > 0 && (
        <section className="mt-9">
          <h2 className="mb-3 text-title-lg font-bold">Sàn và đại lý phân phối</h2>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {orgs.map((o) => (
              <article key={o.id} className="card p-4">
                <h3 className="text-title font-bold">{o.name}</h3>
                <p className="mt-1 text-body" style={{ color: 'var(--text-muted)' }}>
                  {o.kind === 'BROKERAGE' ? 'Sàn giao dịch' : 'Đại lý phân phối'} · {o._count.members} thành viên
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="mt-9">
        <h2 className="mb-2.5 text-title font-bold">Môi giới theo khu vực</h2>
        <div className="flex flex-wrap gap-1.5">
          {districts.map((d) => (
            <Link key={d.slug} href={`/moi-gioi?phuong=${d.slug}`}
                  className="rounded-full border px-3 py-1.5 text-body font-medium transition-colors hover:border-[var(--primary)] hover:text-[var(--primary-text)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
              Môi giới {d.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
