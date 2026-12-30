import type { Metadata } from 'next'
import Link from 'next/link'
import { db } from '@/lib/db'
import { xepTheoTen } from '@/lib/domain/sort-vi'
import { formatInt, formatPrice } from '@/lib/domain/format'

export const metadata: Metadata = {
  title: 'Dự án bất động sản tại Hà Nội',
  description: 'Danh sách dự án đang mở bán và đã bàn giao tại Hà Nội. Xem tiến độ, mặt bằng, giỏ hàng và pháp lý dự án.',
  alternates: { canonical: '/du-an' },
}
export const revalidate = 600

const STATUS: Record<string, { label: string; tone: string }> = {
  PLANNING: { label: 'Sắp mở bán', tone: 'info' },
  SELLING: { label: 'Đang mở bán', tone: 'verified' },
  HANDED_OVER: { label: 'Đã bàn giao', tone: 'muted' },
}

export default async function ProjectsPage({
  searchParams,
}: { searchParams: Promise<{ phuong?: string; q?: string; cdt?: string; 'trang-thai'?: string }> }) {
  const sp = await searchParams

  const [projects, districts] = await Promise.all([
    db.project.findMany({
      where: {
        ...(sp['trang-thai'] ? { status: sp['trang-thai'] } : {}),
        ...(sp.q ? { name: { contains: sp.q } } : {}),
        ...(sp.cdt ? { developer: { name: { contains: sp.cdt } } } : {}),
        ...(sp.phuong ? { location: { slug: sp.phuong } } : {}),
      },
      select: {
        id: true, slug: true, name: true, wardName: true, coverUrl: true,
        priceFromVnd: true, priceToVnd: true, handoverYear: true, totalUnits: true,
        status: true, scale: true, amenities: true,
        developer: { select: { name: true } },
        _count: { select: { units: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    }),
    db.location.findMany({ where: { level: 'WARD' }, select: { name: true, slug: true }, orderBy: { name: 'asc' } }).then(xepTheoTen),
  ])

  const UU_TIEN: Record<string, number> = { SELLING: 0, PLANNING: 1, HANDED_OVER: 2 }
  projects.sort((a, b) => (UU_TIEN[a.status] ?? 9) - (UU_TIEN[b.status] ?? 9))

  const tongDuAn = await db.project.count()

  return (
    <div className="container-page py-5">
      <nav aria-label="Đường dẫn" className="mb-3 flex items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span><span style={{ color: 'var(--text)' }}>Dự án</span>
      </nav>

      <h1 className="text-head font-bold sm:text-head-lg">Dự án bất động sản tại Hà Nội</h1>
      <p className="mt-1.5 max-w-3xl text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Thông tin pháp lý dự án, tiến độ thực tế và giỏ hàng còn lại. Với bất động sản hình thành
        trong tương lai, sàn kiểm tra văn bản cho phép bán và bảo lãnh của ngân hàng trước khi phân phối.
      </p>

      <div className="card mt-4 flex flex-wrap items-center gap-2 p-3">
        <Link
          href="/du-an"
          className="rounded-full border px-3 py-1.5 text-body font-semibold"
          style={{
            borderColor: !sp['trang-thai'] ? 'var(--primary)' : 'var(--border-strong)',
            background: !sp['trang-thai'] ? 'var(--primary-soft)' : 'transparent',
            color: !sp['trang-thai'] ? 'var(--primary-text)' : 'var(--text-muted)',
          }}
        >
          Tất cả ({tongDuAn})
        </Link>
        {Object.entries(STATUS).map(([code, s]) => (
          <Link
            key={code}
            href={`/du-an?trang-thai=${code}`}
            className="rounded-full border px-3 py-1.5 text-body font-semibold"
            style={{
              borderColor: sp['trang-thai'] === code ? 'var(--primary)' : 'var(--border-strong)',
              background: sp['trang-thai'] === code ? 'var(--primary-soft)' : 'transparent',
              color: sp['trang-thai'] === code ? 'var(--primary-text)' : 'var(--text-muted)',
            }}
          >
            {s.label}
          </Link>
        ))}
      </div>

      {projects.length === 0 ? (
        <div className="card mt-4 p-10 text-center">
          <h2 className="text-title-lg font-bold">Không có dự án nào khớp bộ lọc</h2>
          <Link href="/du-an" className="btn btn-outline mt-4">Xoá bộ lọc</Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const st = STATUS[p.status] ?? STATUS.SELLING
            return (
              <Link key={p.id} href={`/du-an/${p.slug}`} className="card card-hover group overflow-hidden">
                <div className="relative aspect-[16/9] overflow-hidden" style={{ background: 'var(--bg-muted)' }}>
                  <img src={p.coverUrl ?? ''} alt={p.name} loading="lazy"
                       className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
                  <span className={`badge badge-${st.tone} absolute left-2.5 top-2.5`}>{st.label}</span>
                </div>
                <div className="p-4">
                  <h2 className="text-title font-bold transition-colors group-hover:text-[var(--primary-text)]">{p.name}</h2>
                  <p className="mt-1 text-body" style={{ color: 'var(--text-muted)' }}>
                    {p.developer?.name ? `${p.developer.name} · ` : ''}{p.wardName}
                  </p>
                  <dl className="mt-3 space-y-1.5 text-body">
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-muted)' }}>Khoảng giá</dt>
                      <dd className="font-bold" style={{ color: 'var(--accent)' }}>
                        {formatPrice(p.priceFromVnd ?? 0)} – {formatPrice(p.priceToVnd ?? 0)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-muted)' }}>Quy mô</dt>
                      <dd className="font-semibold">{formatInt(p.totalUnits ?? 0)} căn</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-muted)' }}>Bàn giao</dt>
                      <dd className="font-semibold">{p.handoverYear}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt style={{ color: 'var(--text-muted)' }}>Giỏ hàng trên sàn</dt>
                      <dd className="font-semibold">{formatInt(p._count.units)} căn</dd>
                    </div>
                  </dl>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      <section className="mt-8">
        <h2 className="mb-2.5 text-title font-bold">Dự án theo khu vực</h2>
        <div className="flex flex-wrap gap-1.5">
          {districts.map((d) => (
            <Link key={d.slug} href={`/du-an?phuong=${d.slug}`}
                  className="rounded-full border px-3 py-1.5 text-body font-medium transition-colors hover:border-[var(--primary)] hover:text-[var(--primary-text)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
              Dự án {d.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
