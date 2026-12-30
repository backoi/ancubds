import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { getListingBySlug, getNearbyPois, getSimilarListings } from '@/lib/data/listings'
import { jsonLd as jsonLdScript } from '@/lib/domain/json-ld'
import { getSessionUser } from '@/lib/auth/session'
import { db } from '@/lib/db'
import {
  directionLabel, furnishingLabel, legalDocLabel, propertyTypeLabel,
} from '@/lib/domain/taxonomy'
import {
  formatArea, formatDate, formatPriceByTx, formatPricePerSqm, formatInt, maskPhone, timeAgo,
} from '@/lib/domain/format'
import { PROPERTY_TYPES } from '@/lib/domain/taxonomy'
import { Gallery } from '@/components/listing/Gallery'
import { TrustPanel } from '@/components/ui/TrustBadge'
import { ContactBox } from '@/components/listing/ContactBox'
import { CanhBaoTinDaGo } from '@/components/listing/CanhBaoTinDaGo'
import { PoiPanel } from '@/components/listing/PoiPanel'
import { PropertyMap } from '@/components/listing/PropertyMap'
import { DirectionsButton } from '@/components/listing/DirectionsButton'
import { publicCoords } from '@/lib/domain/geo'
import { conChoLienHe, duocXemTinRieng, tinCongKhai, tinDaXoa } from '@/lib/domain/listing-access'
import { MortgageCalc } from '@/components/listing/MortgageCalc'
import { ListingCardGrid } from '@/components/listing/ListingCard'
import { ReportButton } from '@/components/listing/ReportButton'
import { SaveButton } from '@/components/listing/SaveButton'
import { ShareButton } from '@/components/listing/ShareButton'
import { MapPin } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export const revalidate = 300

function matchCategory(slug: string) {
  for (const t of PROPERTY_TYPES) {
    if (t.slugSale === slug) return { propertyType: t.code, transactionType: 'SALE' as const, label: t.label }
    if (t.slugRent === slug) return { propertyType: t.code, transactionType: 'RENT' as const, label: t.label }
  }
  return null
}

const isListingSlug = (slug: string) => /-pr\d+$/.test(slug)

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params

  const cat = matchCategory(slug)
  if (cat) {
    const verb = cat.transactionType === 'SALE' ? 'Bán' : 'Cho thuê'
    return {
      title: `${verb} ${cat.label.toLowerCase()} tại Hà Nội`,
      description:
        `Danh sách ${cat.label.toLowerCase()} ${cat.transactionType === 'SALE' ? 'đang bán' : 'cho thuê'} tại Hà Nội. ` +
        'Tài sản được sàn kiểm tra giấy tờ sở hữu và đối chiếu chủ sở hữu trước khi đăng.',
      alternates: { canonical: `/${slug}` },
      robots: { index: true, follow: true },
    }
  }

  const l = await getListingBySlug(slug)
  const KHONG_THAY: Metadata = {
    title: 'Không tìm thấy tin đăng',
    description: 'Tin đăng này không còn trên sàn.',
    robots: { index: false, follow: false },
  }
  if (!l) return KHONG_THAY

  if (tinDaXoa(l.status)) return KHONG_THAY
  if (!tinCongKhai(l.status)) {
    const nguoiXem = await getSessionUser()
    if (!duocXemTinRieng(l, nguoiXem)) return KHONG_THAY
  }

  const p = l.property
  const cover = p.media.find((m) => m.isCover) ?? p.media[0]
  const desc = `${formatPriceByTx(l.priceVnd, l.transactionType)} · ${formatArea(p.areaSqm)}`
    + `${p.bedrooms ? ` · ${p.bedrooms} phòng ngủ` : ''} tại ${p.wardName}, ${p.provinceName}. `
    + (p.legalStatus === 'VERIFIED' ? 'Tài sản đã được sàn kiểm tra giấy tờ pháp lý.' : '')

  return {
    title: l.title,
    description: desc.slice(0, 300),
    alternates: { canonical: `/${l.slug}` },
    robots: { index: l.status === 'PUBLISHED', follow: true },
    openGraph: {
      title: l.title, description: desc.slice(0, 200), type: 'article',
      images: cover ? [{ url: cover.url }] : undefined,
    },
  }
}

export default async function SlugPage({
  params, searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { slug } = await params

  const cat = matchCategory(slug)
  if (cat && !isListingSlug(slug)) {
    const sp = await searchParams
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) {
      if (k === 'loai' || v === undefined) continue
      for (const x of Array.isArray(v) ? v : [v]) if (x) q.append(k, x)
    }
    q.set('loai', cat.propertyType)
    const goc = cat.transactionType === 'SALE' ? '/nha-dat-ban' : '/nha-dat-cho-thue'
    permanentRedirect(`${goc}?${q}`)
  }

  const [l, user] = await Promise.all([getListingBySlug(slug), getSessionUser()])
  if (!l) notFound()

  if (tinDaXoa(l.status)) notFound()
  if (!tinCongKhai(l.status) && !duocXemTinRieng(l, user)) notFound()
  const choLienHe = conChoLienHe(l.status)

  const p = l.property
  const coords = publicCoords(p.lat, p.lng, p.hideExactLocation)
  const [pois, similar, owner, daLuu] = await Promise.all([
    getNearbyPois(coords.lat, coords.lng, 3000),
    getSimilarListings({ id: l.id, priceVnd: l.priceVnd, transactionType: l.transactionType, property: { propertyType: p.propertyType, wardName: p.wardName } }),
    db.user.findUnique({ where: { id: p.ownerId }, select: { kycStatus: true } }),
    user
      ? db.savedItem.findMany({ where: { userId: user.id }, select: { listingId: true } })
          .then((r) => new Set(r.map((x) => x.listingId)))
      : Promise.resolve(new Set<string>()),
  ])

  await db.listing.update({ where: { id: l.id }, data: { viewCount: { increment: 1 } } }).catch(() => {})

  const isAgent = l.createdBy.roles.includes('AGENT')
  const specs: { label: string; value: string }[] = [
    { label: 'Loại hình', value: propertyTypeLabel(p.propertyType) },
    { label: 'Diện tích', value: formatArea(p.areaSqm) },
    ...(l.transactionType === 'SALE' ? [{ label: 'Giá/m²', value: formatPricePerSqm(l.priceVnd, p.areaSqm) }] : []),
    ...(p.bedrooms ? [{ label: 'Số phòng ngủ', value: `${p.bedrooms} phòng` }] : []),
    ...(p.bathrooms ? [{ label: 'Số phòng vệ sinh', value: `${p.bathrooms} phòng` }] : []),
    ...(p.floors ? [{ label: 'Số tầng', value: `${p.floors} tầng` }] : []),
    ...(p.direction ? [{ label: 'Hướng nhà', value: directionLabel(p.direction) }] : []),
    ...(p.balconyDir ? [{ label: 'Hướng ban công', value: directionLabel(p.balconyDir) }] : []),
    ...(p.frontageM ? [{ label: 'Mặt tiền', value: `${p.frontageM} m` }] : []),
    ...(p.roadWidthM ? [{ label: 'Đường vào', value: `${p.roadWidthM} m` }] : []),
    ...(p.furnishing ? [{ label: 'Nội thất', value: furnishingLabel(p.furnishing) }] : []),
    ...(p.legalDocType ? [{ label: 'Giấy tờ pháp lý', value: legalDocLabel(p.legalDocType) }] : []),
    { label: 'Mã tin', value: l.code },
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: l.title,
    description: l.description.slice(0, 500),
    url: `/${l.slug}`,
    datePosted: l.publishedAt?.toISOString(),
    image: p.media.filter((m) => m.kind === 'IMAGE').map((m) => m.url).slice(0, 6),
    offers: { '@type': 'Offer', price: l.priceVnd, priceCurrency: 'VND', availability: 'https://schema.org/InStock' },
    address: {
      '@type': 'PostalAddress',
      streetAddress: p.hideExactLocation ? undefined : p.addressLine,
      addressLocality: p.wardName, addressRegion: p.provinceName, addressCountry: 'VN',
    },
    floorSize: { '@type': 'QuantitativeValue', value: p.areaSqm, unitCode: 'MTK' },
    ...(p.bedrooms ? { numberOfBedrooms: p.bedrooms } : {}),
    ...(p.bathrooms ? { numberOfBathroomsTotal: p.bathrooms } : {}),
  }

  const canhChung = tinCongKhai(l.status)

  return (
    <div className="container-page py-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
      {canhChung && (
        <CanhBaoTinDaGo
          id={l.id}
          duongDanDanhSach={l.transactionType === 'SALE' ? '/nha-dat-ban' : '/nha-dat-cho-thue'}
        />
      )}

      <nav aria-label="Đường dẫn" className="mb-3 flex flex-wrap items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span>
        <Link href={l.transactionType === 'SALE' ? '/nha-dat-ban' : '/nha-dat-cho-thue'} className="hover:text-[var(--primary-text)]">
          {l.transactionType === 'SALE' ? 'Nhà đất bán' : 'Nhà đất cho thuê'}
        </Link>
        <span>/</span>
        <span style={{ color: 'var(--text)' }}>{p.wardName}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_330px]">
        <div className="min-w-0">
          <Gallery media={p.media} title={l.title} />

          <div className="mt-4">
            <h1 className="text-head font-bold leading-snug sm:text-head-lg">{l.title}</h1>

            <p className="mt-2 flex items-start gap-1.5 text-base" style={{ color: 'var(--text-muted)' }}>
              <MapPin size={CO_ICON.vua} strokeWidth={NET_ICON} className="mt-[3px] shrink-0" aria-hidden="true" />
              {p.hideExactLocation ? `${p.wardName}, ${p.provinceName}` : `${p.addressLine}, ${p.wardName}, ${p.provinceName}`}
            </p>

            <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-2 rounded-[var(--radius)] p-3.5" style={{ background: 'var(--bg-subtle)' }}>
              <div>
                <p className="text-meta font-semibold uppercase" style={{ color: 'var(--text-subtle)' }}>Mức giá</p>
                <p className="text-head-lg font-bold leading-tight" style={{ color: 'var(--accent)' }}>
                  {formatPriceByTx(l.priceVnd, l.transactionType)}
                </p>
                {l.transactionType === 'SALE' && (
                  <p className="text-body" style={{ color: 'var(--text-muted)' }}>{formatPricePerSqm(l.priceVnd, p.areaSqm)}</p>
                )}
              </div>
              <div>
                <p className="text-meta font-semibold uppercase" style={{ color: 'var(--text-subtle)' }}>Diện tích</p>
                <p className="text-head-lg font-bold leading-tight">{formatArea(p.areaSqm)}</p>
              </div>
              {p.bedrooms ? (
                <div>
                  <p className="text-meta font-semibold uppercase" style={{ color: 'var(--text-subtle)' }}>Phòng ngủ</p>
                  <p className="text-head-lg font-bold leading-tight">{p.bedrooms}</p>
                </div>
              ) : null}
              {l.negotiable && <span className="badge badge-accent mb-1">Có thương lượng</span>}
            </div>
          </div>

          <div className="mt-4">
            <TrustPanel
              legalStatus={p.legalStatus}
              legalTier={p.legalTier}
              verifiedAt={p.verifiedAt}
              nationalCode={p.nationalCode}
              ownerVerified={owner?.kycStatus === 'PASSED'}
            />
          </div>

          <section className="mt-6">
            <h2 className="text-title-lg font-bold">Thông tin mô tả</h2>
            <div className="mt-2 space-y-2.5 text-title leading-relaxed" style={{ color: 'var(--text)' }}>
              {l.description.split('\n\n').map((para, i) => <p key={i}>{para}</p>)}
            </div>
          </section>

          <section className="mt-6">
            <h2 className="text-title-lg font-bold">Đặc điểm bất động sản</h2>
            <dl className="mt-2.5 grid gap-x-6 sm:grid-cols-2">
              {specs.map((s) => (
                <div key={s.label} className="flex items-baseline justify-between gap-3 border-b py-2.5 text-base" style={{ borderColor: 'var(--border)' }}>
                  <dt style={{ color: 'var(--text-muted)' }}>{s.label}</dt>
                  <dd className="text-right font-semibold">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-6">
            <h2 className="mb-2.5 text-title-lg font-bold">Vị trí trên bản đồ</h2>
            <PropertyMap lat={coords.lat} lng={coords.lng} title={l.title} pois={pois} hideExact={p.hideExactLocation} />
            <DirectionsButton lat={coords.lat} lng={coords.lng} approximate={!coords.exact} />
          </section>

          <div className="mt-6">
            <PoiPanel pois={pois} />
          </div>

          {l.priceHistory.length > 1 && (
            <section className="mt-6">
              <h2 className="text-title-lg font-bold">Lịch sử giá của tin này</h2>
              <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
                Chúng tôi công khai mọi lần chủ tin thay đổi giá.
              </p>
              <ol className="mt-2.5 space-y-2">
                {l.priceHistory.map((h, i) => (
                  <li key={i} className="card flex items-center justify-between gap-3 p-3 text-base">
                    <span style={{ color: 'var(--text-muted)' }}>{formatDate(h.changedAt)} · {h.note}</span>
                    <span className="font-bold">{formatPriceByTx(h.priceVnd, l.transactionType)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-body" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
            <span>
              Đăng {l.publishedAt ? timeAgo(l.publishedAt) : '—'} · {formatInt(l.viewCount)} lượt xem
              · {formatInt(l.saveCount)} lượt lưu
              {l.expiresAt ? ` · hết hạn ${formatDate(l.expiresAt)}` : ''}
            </span>
            <span className="flex flex-wrap items-center gap-4">
              <SaveButton listingId={l.id} initialSaved={daLuu.has(l.id)} coNhan />
              <ShareButton title={l.title} />
              <ReportButton listingId={l.id} />
            </span>
          </div>
        </div>

        <aside className="space-y-3.5 lg:sticky lg:top-[5.5rem] lg:h-fit">
          <ContactBox
            listingId={l.id}
            contactName={l.contactName}
            maskedPhone={maskPhone(l.contactPhone)}
            choLienHe={choLienHe}
            isAgent={isAgent}
            agentMeta={l.createdBy.agentProfile}
            orgName={l.createdBy.org?.name}
            loggedIn={!!user}
            laTinCuaToi={user?.id === l.createdById}
          />
          {l.transactionType === 'SALE' && <MortgageCalc priceVnd={l.priceVnd} />}

          {p.project && (
            <div className="card p-4">
              <h3 className="text-title font-bold">Thuộc dự án</h3>
              <Link href={`/du-an/${p.project.slug}`} className="link mt-1 block text-title font-semibold">
                {p.project.name}
              </Link>
              <p className="mt-1 text-body" style={{ color: 'var(--text-muted)' }}>
                Xem tiến độ, mặt bằng và giỏ hàng của dự án
              </p>
            </div>
          )}
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3.5 text-head font-bold">Tin đăng tương tự</h2>
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {similar.map((s) => <ListingCardGrid key={s.id} l={s} saved={daLuu.has(s.id)} />)}
          </div>
        </section>
      )}
    </div>
  )
}
