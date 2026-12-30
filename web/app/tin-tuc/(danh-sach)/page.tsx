import type { Metadata } from 'next'
import Link from 'next/link'
import { db } from '@/lib/db'
import { MarketNews } from '@/components/site/MarketNews'
import { formatDate } from '@/lib/domain/format'
import { DANH_MUC_BAI, nhanDanhMuc, timDanhMuc } from '@/lib/domain/tin-tuc'

const CHIP = [{ code: '', ten: 'Tất cả' }, ...DANH_MUC_BAI.map((d) => ({ code: d.code, ten: d.ten }))]

export const revalidate = 900

export async function generateMetadata({
  searchParams,
}: { searchParams: Promise<{ 'danh-muc'?: string }> }): Promise<Metadata> {
  const sp = await searchParams
  const dm = timDanhMuc(sp['danh-muc'])
  return {
    title: dm ? dm.ten : 'Tin tức & kiến thức bất động sản',
    description: dm
      ? dm.mo
      : 'Tin tức, phân tích thị trường và kiến thức pháp lý bất động sản, dựa trên dữ liệu thật trên sàn.',
    alternates: { canonical: dm ? `/tin-tuc?danh-muc=${dm.code}` : '/tin-tuc' },
  }
}

export default async function NewsPage({
  searchParams,
}: { searchParams: Promise<{ 'danh-muc'?: string }> }) {
  const sp = await searchParams
  const cat = sp['danh-muc']

  const articles = await db.article.findMany({
    where: cat ? { category: cat } : {},
    select: { slug: true, title: true, excerpt: true, coverUrl: true, category: true, publishedAt: true, authorName: true },
    orderBy: { publishedAt: 'desc' },
  })

  const [featured, ...rest] = articles
  const dm = timDanhMuc(cat)

  return (
    <div className="container-page py-5">
      <nav aria-label="Đường dẫn" className="mb-3 flex items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span><span style={{ color: 'var(--text)' }}>{dm ? dm.ten : 'Tin tức'}</span>
      </nav>

      <h1 className="text-head font-bold sm:text-head-lg">
        {dm ? dm.ten : 'Tin tức & kiến thức bất động sản'}
      </h1>
      <p className="mt-1.5 max-w-3xl text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        {dm
          ? dm.mo
          : 'Tin thị trường, phân tích dựa trên dữ liệu thật trên sàn, và hướng dẫn pháp lý do bộ phận thẩm định biên soạn.'}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {CHIP.map((c) => {
          const on = (cat ?? '') === c.code
          return (
            <Link
              key={c.code}
              href={c.code ? `/tin-tuc?danh-muc=${c.code}` : '/tin-tuc'}
              className="rounded-full border px-3.5 py-1.5 text-body font-semibold transition-colors"
              style={{
                borderColor: on ? 'var(--primary)' : 'var(--border-strong)',
                background: on ? 'var(--primary-soft)' : 'transparent',
                color: on ? 'var(--primary-text)' : 'var(--text-muted)',
              }}
            >
              {c.ten}
            </Link>
          )
        })}
      </div>

      {articles.length === 0 ? (
        <div className="card mt-5 p-10 text-center">
          <h2 className="text-title-lg font-bold">Chưa có bài viết trong danh mục này</h2>
          <Link href="/tin-tuc" className="btn btn-outline mt-4">Xem tất cả</Link>
        </div>
      ) : (
        <>
          {featured && (
            <Link href={`/tin-tuc/${featured.slug}`} className="card card-hover group mt-5 grid overflow-hidden md:grid-cols-2">
              <div className="aspect-[16/10] overflow-hidden md:aspect-auto" style={{ background: 'var(--bg-muted)' }}>
                <img src={featured.coverUrl ?? ''} alt={featured.title}
                     className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
              </div>
              <div className="p-5">
                <span className="badge badge-primary">{nhanDanhMuc(featured.category)}</span>
                <h2 className="mt-2.5 text-head-lg font-bold leading-snug transition-colors group-hover:text-[var(--primary-text)]">
                  {featured.title}
                </h2>
                <p className="mt-2 text-title leading-relaxed" style={{ color: 'var(--text-muted)' }}>{featured.excerpt}</p>
                <p className="mt-3 text-body" style={{ color: 'var(--text-subtle)' }}>
                  {featured.authorName} · {formatDate(featured.publishedAt)}
                </p>
              </div>
            </Link>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((a) => (
              <Link key={a.slug} href={`/tin-tuc/${a.slug}`} className="card card-hover group overflow-hidden">
                <div className="aspect-[16/9] overflow-hidden" style={{ background: 'var(--bg-muted)' }}>
                  <img src={a.coverUrl ?? ''} alt={a.title} loading="lazy"
                       className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
                </div>
                <div className="p-4">
                  <span className="badge badge-primary">{nhanDanhMuc(a.category)}</span>
                  <h2 className="mt-2 line-clamp-2 text-title font-bold leading-snug transition-colors group-hover:text-[var(--primary-text)]">
                    {a.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-body leading-relaxed" style={{ color: 'var(--text-muted)' }}>{a.excerpt}</p>
                  <p className="mt-2.5 text-meta" style={{ color: 'var(--text-subtle)' }}>{formatDate(a.publishedAt)}</p>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      <MarketNews />
    </div>
  )
}
