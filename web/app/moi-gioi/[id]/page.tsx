import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { getTinCuaNguoiDang } from '@/lib/data/listings'
import { getSessionUser } from '@/lib/auth/session'
import { xepTheoTen } from '@/lib/domain/sort-vi'
import { formatDate, formatDecimal, formatInt } from '@/lib/domain/format'
import { ListingCard } from '@/components/listing/ListingCard'

export const revalidate = 900

async function layMoiGioi(id: string) {
  return db.agentProfile.findUnique({
    where: { id },
    select: {
      id: true, licenseNo: true, licenseExpiry: true, verified: true,
      yearsExp: true, areas: true, bio: true, rating: true, dealsClosed: true,
      user: {
        select: {
          id: true, fullName: true, avatarUrl: true, kycStatus: true,
          org: { select: { name: true, kind: true } },
        },
      },
    },
  })
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const a = await layMoiGioi(id)
  if (!a) return { title: 'Không tìm thấy môi giới' }
  return {
    title: `${a.user.fullName} — môi giới bất động sản`,
    description: a.bio
      ? a.bio.slice(0, 160)
      : `Môi giới ${a.user.fullName}, chứng chỉ ${a.licenseNo}, ${a.yearsExp} năm kinh nghiệm. Xem các tin đăng đang có trên sàn.`,
    alternates: { canonical: `/moi-gioi/${id}` },
  }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [a, user] = await Promise.all([layMoiGioi(id), getSessionUser()])
  if (!a) notFound()

  const [tin, phuong, daLuu] = await Promise.all([
    getTinCuaNguoiDang(a.user.id),
    db.location.findMany({ where: { level: 'WARD' }, select: { id: true, name: true } }).then(xepTheoTen),
    user
      ? db.savedItem.findMany({ where: { userId: user.id }, select: { listingId: true } })
          .then((r) => new Set(r.map((x) => x.listingId)))
      : Promise.resolve(new Set<string>()),
  ])

  const tenPhuong = (x: string) => phuong.find((d) => d.id === x)?.name ?? x
  const khuVuc = a.areas.split(',').filter(Boolean).map(tenPhuong)

  /* eslint-disable-next-line react-hooks/purity */
  const bayGio = Date.now()
  const sapHetHan = a.licenseExpiry.getTime() - bayGio < 90 * 86400000

  return (
    <div className="container-page py-5">
      <nav aria-label="Đường dẫn" className="mb-3 flex flex-wrap items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span>
        <Link href="/moi-gioi" className="hover:text-[var(--primary-text)]">Danh bạ</Link>
        <span>/</span>
        <span style={{ color: 'var(--text)' }}>{a.user.fullName}</span>
      </nav>

      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full text-head font-bold"
                style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}>
            {a.user.fullName.split(' ').slice(-2).map((x) => x[0]).join('')}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-head font-bold sm:text-head-lg">{a.user.fullName}</h1>
            {a.user.org && (
              <p className="mt-0.5 text-title" style={{ color: 'var(--text-muted)' }}>{a.user.org.name}</p>
            )}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {a.verified
                ? <span className="badge badge-verified">Đã xác minh</span>
                : <span className="badge badge-pending">Chờ xác minh</span>}
              {a.user.kycStatus === 'PASSED' && <span className="badge badge-info">Đã eKYC</span>}
            </div>
          </div>
        </div>

        {a.bio && (
          <p className="mt-4 text-body leading-relaxed" style={{ color: 'var(--text-muted)' }}>{a.bio}</p>
        )}

        <dl className="mt-4 grid grid-cols-3 gap-2 border-t pt-3 text-center" style={{ borderColor: 'var(--border)' }}>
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

        {khuVuc.length > 0 && (
          <p className="mt-3 text-meta" style={{ color: 'var(--text-muted)' }}>
            Khu vực chuyên: {khuVuc.join(', ')}
          </p>
        )}
        <p className="mt-1 text-caption" style={{ color: sapHetHan ? 'var(--pending)' : 'var(--text-subtle)' }}>
          Chứng chỉ {a.licenseNo} · hiệu lực đến {formatDate(a.licenseExpiry)}
        </p>
      </div>

      <h2 className="mt-5 text-title font-bold">
        {tin.length > 0 ? `${formatInt(tin.length)} tin đang hiển thị` : 'Chưa có tin nào trên sàn'}
      </h2>

      {tin.length === 0 ? (
        <div className="card mt-3 p-10 text-center" style={{ color: 'var(--text-muted)' }}>
          Môi giới này hiện không có tin nào đang hiển thị.
          <div className="mt-3">
            <Link href="/moi-gioi" className="btn btn-outline">Xem môi giới khác</Link>
          </div>
        </div>
      ) : (
        <ul className="mt-3 space-y-3">
          {tin.map((l) => (
            <li key={l.id}><ListingCard l={l} saved={daLuu.has(l.id)} /></li>
          ))}
        </ul>
      )}
    </div>
  )
}
