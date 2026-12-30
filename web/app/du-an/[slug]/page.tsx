import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { jsonLd as jsonLdScript } from '@/lib/domain/json-ld'
import { getNearbyPois } from '@/lib/data/listings'
import { formatDate, formatInt, formatPrice } from '@/lib/domain/format'
import { PropertyMap } from '@/components/listing/PropertyMap'
import { PoiPanel } from '@/components/listing/PoiPanel'
import { ListingCardGrid } from '@/components/listing/ListingCard'

export const revalidate = 600

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const p = await db.project.findUnique({
    where: { slug },
    select: { name: true, wardName: true, description: true, coverUrl: true, priceFromVnd: true, handoverYear: true },
  })
  if (!p) return { title: 'Không tìm thấy dự án' }
  return {
    title: `Dự án ${p.name} — ${p.wardName}, Hà Nội`,
    description: `${p.name} tại ${p.wardName}, Hà Nội. Giá từ ${formatPrice(p.priceFromVnd ?? 0)}, bàn giao ${p.handoverYear}. Xem tiến độ, mặt bằng và giỏ hàng còn lại.`,
    alternates: { canonical: `/du-an/${slug}` },
    openGraph: {
      title: p.name, locale: 'vi_VN', siteName: 'An Cư', type: 'website',
      images: p.coverUrl ? [{ url: p.coverUrl }] : undefined,
    },
  }
}

const TRANG_THAI_DU_AN: Record<string, { label: string; tone: string }> = {
  PLANNING: { label: 'Sắp mở bán', tone: 'info' },
  SELLING: { label: 'Đang mở bán', tone: 'verified' },
  HANDED_OVER: { label: 'Đã bàn giao', tone: 'muted' },
}

export default async function ProjectDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const project = await db.project.findUnique({
    where: { slug },
    select: {
      id: true, slug: true, name: true, description: true, addressLine: true,
      wardName: true, provinceName: true, lat: true, lng: true,
      projectType: true, scale: true, totalUnits: true, status: true,
      priceFromVnd: true, priceToVnd: true, handoverYear: true, amenities: true, coverUrl: true,
      developer: { select: { name: true, taxCode: true, logoUrl: true } },
      location: { select: { name: true } },
      blocks: { select: { id: true, name: true, floors: true }, orderBy: { name: 'asc' } },
      progress: { select: { id: true, title: true, note: true, imageUrl: true, reportedAt: true }, orderBy: { reportedAt: 'desc' } },
      units: {
        select: {
          id: true, code: true, floorNo: true, areaSqm: true, bedrooms: true,
          direction: true, view: true, priceVnd: true, status: true,
          block: { select: { name: true } },
        },
        orderBy: [{ code: 'asc' }],
      },
    },
  })
  if (!project) notFound()

  const [pois, listings] = await Promise.all([
    getNearbyPois(project.lat, project.lng, 3000),
    db.listing.findMany({
      where: { status: 'PUBLISHED', property: { projectId: project.id } },
      select: {
        id: true, slug: true, title: true, priceVnd: true, transactionType: true,
        property: {
          select: {
            areaSqm: true, bedrooms: true, wardName: true, legalStatus: true,
            nationalCode: true, propertyType: true,
            media: { select: { url: true, isCover: true, kind: true, caption: true }, orderBy: { sortOrder: 'asc' } },
          },
        },
      },
      take: 8,
    }),
  ])

  project.units.sort((a, b) =>
    (a.block?.name ?? '').localeCompare(b.block?.name ?? '', 'vi')
    || (a.floorNo ?? 0) - (b.floorNo ?? 0)
    || a.code.localeCompare(b.code, 'vi', { numeric: true })
  )

  const byStatus = project.units.reduce<Record<string, number>>((acc, u) => {
    acc[u.status] = (acc[u.status] ?? 0) + 1
    return acc
  }, {})
  const available = byStatus.AVAILABLE ?? 0
  const amenities = project.amenities.split(',').filter(Boolean)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ApartmentComplex',
    name: project.name,
    description: project.description.slice(0, 500),
    url: `/du-an/${project.slug}`,
    numberOfAccommodationUnits: project.totalUnits,
    address: {
      '@type': 'PostalAddress',
      streetAddress: project.addressLine,
      addressLocality: project.wardName,
      addressRegion: project.provinceName,
      addressCountry: 'VN',
    },
  }

  return (
    <div className="container-page py-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />

      <nav aria-label="Đường dẫn" className="mb-3 flex flex-wrap items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span>
        <Link href="/du-an" className="hover:text-[var(--primary-text)]">Dự án</Link>
        <span>/</span><span style={{ color: 'var(--text)' }}>{project.name}</span>
      </nav>

      <div className="relative overflow-hidden rounded-[var(--radius-lg)]" style={{ background: 'var(--bg-muted)' }}>
        <div className="aspect-[21/9] w-full">
          <img src={project.coverUrl ?? ''} alt={project.name} className="h-full w-full object-cover" />
        </div>
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(8,16,30,.82) 0%, rgba(8,16,30,.25) 45%, transparent 75%)' }} />
        <div className="absolute inset-x-0 bottom-0 p-5">
          <span className={`badge badge-${TRANG_THAI_DU_AN[project.status]?.tone ?? 'muted'}`}>
            {TRANG_THAI_DU_AN[project.status]?.label ?? project.status}
          </span>
          <h1 className="mt-2 text-head-lg font-bold text-white sm:text-display">{project.name}</h1>
          <p className="mt-1 text-base" style={{ color: 'rgba(255,255,255,.85)' }}>
            {[`${project.addressLine}, ${project.provinceName}`, project.developer?.name]
              .filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { l: 'Khoảng giá', v: `${formatPrice(project.priceFromVnd ?? 0)} – ${formatPrice(project.priceToVnd ?? 0)}`, tone: 'accent' },
          { l: 'Quy mô', v: `${formatInt(project.totalUnits ?? 0)} căn` },
          { l: 'Bàn giao', v: String(project.handoverYear ?? '—') },
          { l: 'Còn hàng trên sàn', v: `${formatInt(available)} căn`, tone: 'verified' },
        ].map((x) => (
          <div key={x.l} className="card p-4">
            <dt className="text-meta font-semibold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>{x.l}</dt>
            <dd className="mt-1 text-title-lg font-bold" style={{ color: x.tone ? `var(--${x.tone})` : 'var(--text)' }}>{x.v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-7">
          <section>
            <h2 className="text-title-lg font-bold">Giới thiệu dự án</h2>
            <p className="mt-2 text-title leading-relaxed">{project.description}</p>
          </section>

          <section>
            <h2 className="text-title-lg font-bold">Tiến độ thực tế</h2>
            <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
              Do chủ đầu tư cập nhật, sàn công khai nguyên trạng.
            </p>
            {project.progress.length === 0 ? (
              <p className="card mt-3 p-5 text-center text-base" style={{ color: 'var(--text-muted)' }}>
                Chủ đầu tư chưa gửi cập nhật tiến độ nào cho sàn.
              </p>
            ) : (
              <ol className="mt-3 space-y-3">
                {project.progress.map((pr) => (
                  <li key={pr.id} className="card flex gap-3.5 p-3.5">
                    {pr.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={pr.imageUrl} alt={pr.title} loading="lazy"
                           className="h-24 w-32 shrink-0 rounded-[var(--radius-sm)] object-cover" style={{ background: 'var(--bg-muted)' }} />
                    )}
                    <div className="min-w-0">
                      <p className="text-title font-bold">{pr.title}</p>
                      <p className="text-body" style={{ color: 'var(--text-subtle)' }}>{formatDate(pr.reportedAt)}</p>
                      {pr.note && <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>{pr.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {amenities.length > 0 && (
            <section>
              <h2 className="text-title-lg font-bold">Tiện ích nội khu</h2>
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {amenities.map((a) => (
                  <li key={a} className="rounded-full border px-3 py-1.5 text-body font-medium"
                      style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}>
                    {a}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-2.5 text-title-lg font-bold">Vị trí dự án</h2>
            <PropertyMap lat={project.lat} lng={project.lng} title={project.name} pois={pois} hideExact={false} />
          </section>

          <PoiPanel pois={pois} />

          {listings.length > 0 && (
            <section>
              <h2 className="mb-3 text-title-lg font-bold">Tin đăng trong dự án</h2>
              <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                {listings.map((l) => <ListingCardGrid key={l.id} l={l as never} />)}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-3.5 lg:sticky lg:top-[5.5rem] lg:h-fit">
          <div className="card p-4">
            <h2 className="text-title font-bold">Chủ đầu tư</h2>
            <p className="mt-1.5 text-title font-bold">{project.developer?.name ?? '—'}</p>
            {project.developer?.taxCode && (
              <p className="text-body" style={{ color: 'var(--text-subtle)' }}>MST {project.developer.taxCode}</p>
            )}
            <div className="divider my-3" />
            <dl className="space-y-1.5 text-body">
              {[
                ['Loại hình', project.projectType === 'KHU_DO_THI' ? 'Khu đô thị' : 'Căn hộ'],
                ['Quy mô', project.scale ?? '—'],
                ['Số toà/phân khu', String(project.blocks.length)],
                ['Phường/xã', project.location?.name ?? '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <dt style={{ color: 'var(--text-muted)' }}>{k}</dt>
                  <dd className="text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {project.status !== 'HANDED_OVER' && (
          <div className="card p-4" style={{ background: 'var(--pending-soft)', borderColor: 'var(--pending)' }}>
            <h2 className="text-base font-bold" style={{ color: 'var(--pending)' }}>
              Bất động sản hình thành trong tương lai
            </h2>
            <p className="mt-1.5 text-body leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Tiền đặt cọc <strong>không vượt 5%</strong> giá bán theo quy định. Trước khi đặt cọc,
              hãy yêu cầu xem văn bản cho phép bán của Sở Xây dựng và văn bản bảo lãnh của ngân hàng.
            </p>
            <Link href="/tin-tuc" className="link mt-2 block text-body">Đọc hướng dẫn đặt cọc →</Link>
          </div>
          )}
        </aside>
      </div>
    </div>
  )
}
