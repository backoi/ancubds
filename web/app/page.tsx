import Link from 'next/link'
import { db } from '@/lib/db'
import { xepTheoTen } from '@/lib/domain/sort-vi'
import { searchListings, getPriceBenchmarkTheoPhuong } from '@/lib/data/listings'
import { ListingCardGrid } from '@/components/listing/ListingCard'
import { ProjectCardGrid } from '@/components/project/ProjectCardGrid'
import { HeroSearch } from '@/components/site/HeroSearch'
import { TinTucNoiBat } from '@/components/site/TinTucNoiBat'
import { HeroBanner } from '@/components/site/HeroBanner'
import { PROPERTY_TYPES } from '@/lib/domain/taxonomy'
import { formatInt , formatDecimal} from '@/lib/domain/format'
import { getSessionUser } from '@/lib/auth/session'
import { BadgeCheck, Building2, FileText, MapPin, ShieldCheck, UserCheck } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export const revalidate = 300

export default async function HomePage() {
  const user = await getSessionUser()
  const [districts, verified, newest, projects, articles, benchmark, stats, banners, savedIds] = await Promise.all([
    db.location.findMany({ where: { level: 'WARD' }, select: { id: true, name: true, slug: true }, orderBy: { name: 'asc' } }).then(xepTheoTen),
    searchListings({ verifiedOnly: true, perPage: 8, sort: 'RELEVANT' }),
    searchListings({ perPage: 8, sort: 'NEWEST' }),
    db.project.findMany({
      where: { status: 'SELLING' }, take: 4, orderBy: { createdAt: 'desc' },
      select: { id: true, slug: true, name: true, wardName: true, coverUrl: true, priceFromVnd: true, handoverYear: true, totalUnits: true,
                developer: { select: { name: true } } },
    }),
    db.article.findMany({ take: 9, orderBy: { publishedAt: 'desc' }, select: { slug: true, title: true, excerpt: true, coverUrl: true, category: true, publishedAt: true } }),
    getPriceBenchmarkTheoPhuong('SALE'),
    Promise.all([
      db.listing.count({ where: { status: 'PUBLISHED' } }),
      db.listing.count({ where: { status: 'PUBLISHED', property: { legalStatus: 'VERIFIED' } } }),
      db.agentProfile.count({ where: { verified: true } }),
      db.project.count({ where: { status: 'SELLING' } }),
    ]),
    db.banner.findMany({
      where: {
        placement: 'HERO',
        active: true,
        OR: [{ startAt: null }, { startAt: { lte: new Date() } }],
        AND: [{ OR: [{ endAt: null }, { endAt: { gte: new Date() } }] }],
      },
      select: {
        id: true, advertiser: true, title: true, subtitle: true, imageUrl: true,
        ctaLabel: true, ctaHref: true, overlayFrom: true, overlayTo: true,
      },
      orderBy: { sortOrder: 'asc' },
      take: 5,
    }),
    user
      ? db.savedItem.findMany({ where: { userId: user.id }, select: { listingId: true } })
          .then((r) => new Set(r.map((x) => x.listingId)))
      : Promise.resolve(new Set<string>()),
  ])

  const [totalListings, totalVerified, totalAgents, totalProjects] = stats

  return (
    <>
      <h1 className="sr-only">
        Sàn giao dịch bất động sản Hà Nội — nhà đất đã kiểm tra pháp lý
      </h1>

      <HeroBanner slides={banners}>
        <HeroSearch districts={districts} />
      </HeroBanner>

      <section className="container-page py-14">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-head-lg font-bold">
              <span className="badge badge-verified">Đã xác thực</span>
              Tài sản đã kiểm tra pháp lý
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
              Giấy tờ đã được đối chiếu, chủ sở hữu đã định danh
            </p>
          </div>
          <Link href="/nha-dat-ban?xac-thuc=1" className="btn btn-sm btn-outline">Xem tất cả</Link>
        </div>
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {verified.items.map((l) => <ListingCardGrid key={l.id} l={l} saved={savedIds.has(l.id)} />)}
        </div>
      </section>

      <section className="container-page pb-14">
        <h2 className="mb-4 text-head-lg font-bold">Vì sao tin ở đây đáng tin</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { t: 'Giấy tờ được kiểm tra trước', d: 'Chuyên viên của sàn đối chiếu giấy chứng nhận với CCCD chủ sở hữu và dữ liệu quốc gia. Tin không đạt sẽ không được gắn nhãn xác thực.', i: 'shield' },
            { t: 'Tiện ích nói cả điểm trừ', d: 'Trường học, bệnh viện, metro — và cả nghĩa trang, khu công nghiệp gần đó. Bạn cần biết đủ để quyết định, không chỉ điều tốt.', i: 'map' },
            { t: 'Mọi bước đều lưu vết', d: 'Ai nộp hồ sơ, ai duyệt, căn cứ gì, lúc nào — tất cả được ghi lại và không sửa được. Tra cứu được khi có tranh chấp.', i: 'file' },
          ].map((f) => (
            <div key={f.t} className="card p-5">
              <span className="grid h-10 w-10 place-items-center rounded-lg" style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}>
                {f.i === 'shield' && <ShieldCheck size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />}
                {f.i === 'map' && <MapPin size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />}
                {f.i === 'file' && <FileText size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />}
              </span>
              <h3 className="mt-3 text-title-lg font-bold">{f.t}</h3>
              <p className="mt-1.5 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>{f.d}</p>
            </div>
          ))}
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { v: totalListings, l: 'Tin đang hiển thị', icon: Building2 },
            { v: totalVerified, l: 'Tin đã xác thực', icon: BadgeCheck },
            { v: totalAgents, l: 'Môi giới đã xác minh', icon: UserCheck },
            { v: totalProjects, l: 'Dự án đang mở bán', icon: FileText },
          ].map((x) => (
            <div key={x.l} className="card flex items-center gap-3 p-4">
              <span
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg"
                style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}
              >
                <x.icon size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <dt className="so-lon text-head font-bold leading-none" style={{ color: 'var(--primary-text)' }}>
                  {formatInt(x.v)}
                </dt>
                <dd className="mt-1 text-body font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {x.l}
                </dd>
              </span>
            </div>
          ))}
        </dl>
      </section>

      <section className="container-page pb-5">
        <h2 className="mb-4 text-head-lg font-bold">Tìm theo loại hình</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {PROPERTY_TYPES.filter((t) => t.forSale).slice(0, 10).map((t) => (
            <Link key={t.code} href={`/${t.slugSale}`} className="card card-hover flex items-center gap-2.5 p-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-base font-bold" style={{ background: 'var(--bg-muted)', color: 'var(--primary-text)' }}>
                {t.label.charAt(0)}
              </span>
              <span className="min-w-0 text-base font-semibold leading-tight">{t.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="container-page flex flex-wrap items-center gap-1.5 pb-14">
        <span className="text-body" style={{ color: 'var(--text-subtle)' }}>Tìm nhiều:</span>
        {[
          { label: 'Chung cư Cầu Giấy', href: '/nha-dat-ban?phuong=cau-giay&loai=CAN_HO' },
          { label: 'Nhà riêng 3 - 5 tỷ', href: '/nha-dat-ban?loai=NHA_RIENG&gia=tu-3-5-ty' },
          { label: 'Thuê căn hộ 2PN', href: '/nha-dat-cho-thue?loai=CAN_HO&pn=2' },
          { label: 'Chỉ tin đã xác thực', href: '/nha-dat-ban?xac-thuc=1' },
          { label: 'Biệt thự Thanh Xuân', href: '/nha-dat-ban?phuong=thanh-xuan&loai=BIET_THU' },
        ].map((k) => (
          <Link
            key={k.href}
            href={k.href}
            className="rounded-full border px-3 py-1.5 text-body font-medium transition-colors hover:border-[var(--primary)] hover:text-[var(--primary-text)]"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}
          >
            {k.label}
          </Link>
        ))}
      </div>

      <section className="py-14" style={{ background: 'var(--bg-subtle)' }}>
        <div className="container-page">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-head-lg font-bold">Dự án đang mở bán</h2>
            <Link href="/du-an" className="btn btn-sm btn-outline">Tất cả dự án</Link>
          </div>
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {projects.map((p) => <ProjectCardGrid key={p.id} p={p as never} />)}
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-head-lg font-bold">Tin mới đăng</h2>
          <Link href="/nha-dat-ban?sap-xep=NEWEST" className="btn btn-sm btn-outline">Xem thêm</Link>
        </div>
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {newest.items.map((l) => <ListingCardGrid key={l.id} l={l} saved={savedIds.has(l.id)} />)}
        </div>
      </section>

      <section className="py-14" style={{ background: 'var(--bg-subtle)' }}>
        <div className="container-page">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-head-lg font-bold">Mặt bằng giá nhà đất Hà Nội</h2>
              <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
                Giá trung vị mỗi m², tính từ tin đăng trên nền tảng
              </p>
            </div>
            <Link href="/gia-nha-dat" className="btn btn-sm btn-outline">Xem chi tiết</Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {benchmark.slice(0, 8).map((b) => (
              <Link key={b.wardName} href={`/gia-nha-dat`} className="card card-hover p-3.5">
                <p className="text-base font-semibold" style={{ color: 'var(--text-muted)' }}>{b.wardName}</p>
                <p className="mt-1 text-title-lg font-bold">{formatDecimal(b.median / 1e6)}<span className="text-body font-semibold"> tr/m²</span></p>
                <p className="mt-0.5 text-meta" style={{ color: 'var(--text-subtle)' }}>{b.count} tin</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-head-lg font-bold">Kiến thức & tin tức</h2>
            <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
              Hướng dẫn pháp lý từ bộ phận thẩm định của sàn
            </p>
          </div>
          <Link href="/tin-tuc" className="btn btn-sm btn-outline">Tất cả bài viết</Link>
        </div>
        <TinTucNoiBat baiViet={articles} quangCao={projects} />
      </section>
    </>
  )
}
