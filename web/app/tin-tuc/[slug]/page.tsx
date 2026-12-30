import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { jsonLd as jsonLdScript } from '@/lib/domain/json-ld'
import { formatDate } from '@/lib/domain/format'
import { nhanDanhMuc } from '@/lib/domain/tin-tuc'

export const revalidate = 1800

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const a = await db.article.findUnique({
    where: { slug },
    select: { title: true, excerpt: true, coverUrl: true, publishedAt: true },
  })
  if (!a) return { title: 'Không tìm thấy bài viết' }
  return {
    title: a.title,
    description: a.excerpt,
    alternates: { canonical: `/tin-tuc/${slug}` },
    openGraph: {
      title: a.title, description: a.excerpt, type: 'article',
      locale: 'vi_VN', siteName: 'An Cư',
      publishedTime: a.publishedAt.toISOString(),
      images: a.coverUrl ? [{ url: a.coverUrl }] : undefined,
    },
  }
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const a = await db.article.findUnique({ where: { slug } })
  if (!a) notFound()

  const related = await db.article.findMany({
    where: { category: a.category, slug: { not: slug } },
    select: { slug: true, title: true, coverUrl: true, publishedAt: true },
    orderBy: { publishedAt: 'desc' },
    take: 4,
  })

  const label = nhanDanhMuc(a.category)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.excerpt,
    datePublished: a.publishedAt.toISOString(),
    author: { '@type': 'Organization', name: a.authorName },
    publisher: { '@type': 'Organization', name: 'An Cư' },
    image: a.coverUrl ?? undefined,
  }

  return (
    <div className="container-page py-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />

      <nav aria-label="Đường dẫn" className="mb-3 flex flex-wrap items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span>
        <Link href="/tin-tuc" className="hover:text-[var(--primary-text)]">Tin tức</Link>
        <span>/</span>
        <Link href={`/tin-tuc?danh-muc=${a.category}`} className="hover:text-[var(--primary-text)]">{label}</Link>
      </nav>

      <article className="mx-auto max-w-[47.5rem]">
        <span className="badge badge-primary">{label}</span>
        <h1 className="mt-3 text-head-lg font-bold leading-tight sm:text-display">{a.title}</h1>
        <p className="mt-2.5 text-body" style={{ color: 'var(--text-subtle)' }}>
          {a.authorName} · {formatDate(a.publishedAt)}
        </p>
        <p className="mt-4 text-title-lg font-medium leading-relaxed" style={{ color: 'var(--text-muted)' }}>{a.excerpt}</p>

        {a.coverUrl && (
          <div className="mt-5 overflow-hidden rounded-[var(--radius)]" style={{ background: 'var(--bg-muted)' }}>
            <img src={a.coverUrl} alt={a.title} className="aspect-[16/9] w-full object-cover" />
          </div>
        )}

        <div className="mt-6 space-y-4">
          {a.body.split('\n\n').map((block, i) =>
            block.startsWith('## ') ? (
              <h2 key={i} className="mt-7 text-head-lg font-bold">{block.replace('## ', '')}</h2>
            ) : (
              <p key={i} className="text-title leading-[1.75]">{block}</p>
            )
          )}
        </div>

        <aside className="mt-8 rounded-[var(--radius)] border p-4"
               style={{ background: 'var(--info-soft)', borderColor: 'var(--info)' }}>
          <p className="text-body leading-relaxed" style={{ color: 'var(--text)' }}>
            <strong>Lưu ý:</strong> nội dung mang tính tham khảo, không thay thế tư vấn pháp lý cho
            từng giao dịch cụ thể. Với hồ sơ của bạn, hãy liên hệ bộ phận pháp lý của sàn để được kiểm tra.
          </p>
        </aside>
      </article>

      {related.length > 0 && (
        <section className="mx-auto mt-10 max-w-[47.5rem]">
          <h2 className="mb-3 text-title-lg font-bold">Bài liên quan</h2>
          <div className="grid gap-3.5 sm:grid-cols-2">
            {related.map((r) => (
              <Link key={r.slug} href={`/tin-tuc/${r.slug}`} className="card card-hover group flex gap-3 overflow-hidden p-3">
                <img src={r.coverUrl ?? ''} alt="" loading="lazy"
                     className="h-20 w-28 shrink-0 rounded-[var(--radius-sm)] object-cover" style={{ background: 'var(--bg-muted)' }} />
                <div className="min-w-0">
                  <h3 className="line-clamp-3 text-base font-bold leading-snug transition-colors group-hover:text-[var(--primary-text)]">
                    {r.title}
                  </h3>
                  <p className="mt-1 text-meta" style={{ color: 'var(--text-subtle)' }}>{formatDate(r.publishedAt)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
