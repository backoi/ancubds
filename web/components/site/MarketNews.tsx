import { getMarketNews } from '@/lib/data/news-feed'
import { formatDate } from '@/lib/domain/format'
import { ExternalLink } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export async function MarketNews() {
  const items = await getMarketNews(8)
  if (items.length === 0) return null

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-head-lg font-bold">Tin thị trường từ báo chí</h2>
          <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
            Không phải nội dung của sàn. Bấm vào bài sẽ mở trang gốc của báo.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {items.map((n) => (
          <a
            key={n.id}
            href={n.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="card card-hover group flex gap-3.5 overflow-hidden p-3"
          >
            {n.imageUrl && (
              <div className="h-[5.5rem] w-[8.5rem] shrink-0 overflow-hidden rounded-[var(--radius-sm)]" style={{ background: 'var(--bg-muted)' }}>
                <img src={n.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-title font-bold leading-snug transition-colors group-hover:text-[var(--primary-text)]">
                {n.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-body leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {n.excerpt}
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
                <span className="badge badge-muted">Nguồn: {n.sourceName}</span>
                {formatDate(n.publishedAt)}
                <ExternalLink size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
              </p>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}
