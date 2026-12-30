import Link from 'next/link'
import { db } from '@/lib/db'
import { xepTheoTen } from '@/lib/domain/sort-vi'
import { searchListings, demTinTheoPhuong } from '@/lib/data/listings'
import { parseSearchParams, buildPageTitle, type RawParams } from '@/lib/domain/search-params'
import { propertyTypeLabel, PRICE_BANDS_RENT, PRICE_BANDS_SALE, TRANSACTION_TYPES } from '@/lib/domain/taxonomy'
import { getSessionUser } from '@/lib/auth/session'
import { ListingCard } from './ListingCard'
import { SearchFilters } from './SearchFilters'
import { SortBar } from './SortBar'
import { Pagination } from './Pagination'
import { SearchSidebarRight } from './SearchSidebarRight'
import { NutLuuBoLoc } from './NutLuuBoLoc'
import { Search } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export async function ListingSearchPage({
  transactionType, params, basePath,
}: {
  transactionType: 'SALE' | 'RENT'
  params: RawParams
  basePath: string
}) {
  const user = await getSessionUser()

  const wardRows = await db.location.findMany({
    where: { level: 'WARD' },
    select: { id: true, name: true, slug: true },
    orderBy: { name: 'asc' },
  }).then(xepTheoTen)
  const slugToId = new Map(wardRows.map((d) => [d.slug, d.id]))

  const filter = parseSearchParams(params, transactionType, slugToId)

  const [result, soTinTheoPhuong, savedIds] = await Promise.all([
    searchListings(filter),
    demTinTheoPhuong(transactionType, filter.propertyTypes?.length === 1 ? filter.propertyTypes[0] : undefined),
    user
      ? db.savedItem.findMany({ where: { userId: user.id }, select: { listingId: true } }).then((r) => new Set(r.map((x) => x.listingId)))
      : Promise.resolve(new Set<string>()),
  ])
  const wardsWithCount = wardRows.map((d) => ({ ...d, count: soTinTheoPhuong.get(d.id) ?? 0 }))

  const TOP_KHU_VUC = 24
  const nguongTop = [...wardsWithCount].sort((a, b) => b.count - a.count)[TOP_KHU_VUC - 1]?.count ?? 0
  const khuVucNoiBat = wardsWithCount
    .filter((d) => d.count > 0 && d.count >= nguongTop)
    .slice(0, TOP_KHU_VUC)

  const bands = transactionType === 'SALE' ? PRICE_BANDS_SALE : PRICE_BANDS_RENT
  const selectedWard = filter.wardIds?.length === 1
    ? wardRows.find((d) => d.id === filter.wardIds![0])
    : undefined
  const selectedType = filter.propertyTypes?.length === 1 ? filter.propertyTypes[0] : undefined
  const bandLabel = bands.find((b) => b.slug === (Array.isArray(params.gia) ? params.gia[0] : params.gia))?.label

  const { h1 } = buildPageTitle(transactionType, {
    propertyTypeLabel: selectedType ? propertyTypeLabel(selectedType) : undefined,
    wardName: selectedWard?.name,
    bandLabel,
    total: result.total,
  })

  return (
    <div className="container-app py-5">
      <nav aria-label="Đường dẫn" className="mb-3 flex flex-wrap items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span>
        <Link href={basePath} className="hover:text-[var(--primary-text)]">
          {transactionType === 'SALE' ? 'Nhà đất bán' : 'Nhà đất cho thuê'}
        </Link>
        {selectedWard && (<><span>/</span><span style={{ color: 'var(--text)' }}>{selectedWard.name}</span></>)}
      </nav>

      <h1 className="text-head-lg font-bold sm:text-display">{h1}</h1>
      <p className="mt-1.5 max-w-3xl text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Tài sản trên sàn được kiểm tra giấy tờ sở hữu và đối chiếu chủ sở hữu trước khi gắn nhãn xác thực.
        Tin chưa qua thẩm định vẫn hiển thị nhưng được ghi rõ để bạn biết.
      </p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_300px]">
        <div>
          <SearchFilters transactionType={transactionType} phuongXa={wardsWithCount} />
        </div>

        <div className="min-w-0">
          <div className="card mb-3.5 p-3">
            <SortBar total={result.total} />
            <div className="mt-3 border-t pt-3 xl:hidden" style={{ borderColor: 'var(--border)' }}>
              <NutLuuBoLoc
                daDangNhap={!!user}
                tenGoiY={[transactionType === 'SALE' ? 'Nhà đất bán' : 'Nhà đất cho thuê', selectedWard?.name]
                  .filter(Boolean).join(' · ')}
              />
            </div>
          </div>

          {result.items.length === 0 ? (
            <EmptyState basePath={basePath} transactionType={transactionType} locked={!!filter.propertyTypes?.length} />
          ) : (
            <>
              <div className="space-y-3.5">
                {result.items.map((l) => (
                  <ListingCard key={l.id} l={l} saved={savedIds.has(l.id)} />
                ))}
              </div>
              <Pagination page={result.page} totalPages={result.totalPages} basePath={basePath} params={params} />
            </>
          )}

          <section className="mt-8">
            <h2 className="mb-2.5 text-title font-bold">Tìm theo khu vực</h2>
            <div className="flex flex-wrap gap-1.5">
              {khuVucNoiBat.map((d) => (
                <Link
                  key={d.id}
                  href={`${basePath}?phuong=${d.slug}`}
                  className="rounded-full border px-3 py-1.5 text-body font-medium transition-colors hover:border-[var(--primary)] hover:text-[var(--primary-text)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  {transactionType === 'SALE' ? 'Bán' : 'Cho thuê'} nhà đất {d.name} <span style={{ color: 'var(--text-subtle)' }}>({d.count})</span>
                </Link>
              ))}
            </div>

            <h2 className="mb-2.5 mt-5 text-title font-bold">Tìm theo khoảng giá</h2>
            <div className="flex flex-wrap gap-1.5">
              {bands.map((b) => (
                <Link
                  key={b.slug}
                  href={`${basePath}?gia=${b.slug}`}
                  className="rounded-full border px-3 py-1.5 text-body font-medium transition-colors hover:border-[var(--primary)] hover:text-[var(--primary-text)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  {transactionType === 'SALE' ? 'Bán' : 'Cho thuê'} {b.label.toLowerCase()}
                </Link>
              ))}
            </div>
          </section>
        </div>

        <SearchSidebarRight
          transactionType={transactionType}
          wardName={selectedWard?.name}
        />
      </div>
    </div>
  )
}

function EmptyState({ basePath, transactionType, locked }: {
  basePath: string
  transactionType: 'SALE' | 'RENT'
  locked: boolean
}) {
  const tatCaLoai = `/${TRANSACTION_TYPES[transactionType].slug}`
  return (
    <div className="card p-8 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full" style={{ background: 'var(--bg-muted)' }}>
        <Search size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
      </span>
      <h2 className="mt-3 text-title-lg font-bold">Không có tin nào khớp bộ lọc</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-base" style={{ color: 'var(--text-muted)' }}>
        Thử nới rộng khoảng giá, bỏ một vài bộ lọc, hoặc mở rộng khu vực tìm kiếm.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Link href={basePath} className="btn btn-primary">Xoá tất cả bộ lọc</Link>
        {locked && (
          <Link href={tatCaLoai} className="btn btn-outline">
            Xem tất cả loại hình {transactionType === 'SALE' ? 'đang bán' : 'cho thuê'}
          </Link>
        )}
      </div>
    </div>
  )
}
