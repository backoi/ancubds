'use client'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Clock } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'
import { timeAgo } from '@/lib/domain/format'

export type BaiViet = {
  slug: string
  title: string
  excerpt: string
  coverUrl: string | null
  category: string
  publishedAt: Date | string | null
}

export type QuangCao = {
  slug: string
  name: string
  coverUrl: string | null
  wardName: string
  priceFromVnd: number | null
}

export function TinTucNoiBat({ baiViet, quangCao }: { baiViet: BaiViet[]; quangCao: QuangCao[] }) {
  const [dangXem, setDangXem] = useState(0)
  const noiBat = baiViet[dangXem] ?? baiViet[0]
  if (!noiBat) return null

  return (
    <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr] xl:grid-cols-[1.15fr_1fr_16rem]">
      <Link href={`/tin-tuc/${noiBat.slug}`} className="group block">
        <div className="aspect-[16/10] w-full overflow-hidden rounded-lg bg-[var(--bg-muted)]">
          {noiBat.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={noiBat.slug} src={noiBat.coverUrl} alt={noiBat.title}
                 className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          )}
        </div>
        <h3 className="mt-3 line-clamp-2 text-head font-bold leading-snug transition-colors group-hover:text-[var(--primary-text)]">
          {noiBat.title}
        </h3>
        {noiBat.publishedAt && (
          <p className="mt-2 flex items-center gap-1.5 text-meta" style={{ color: 'var(--text-subtle)' }}>
            <Clock size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
            {timeAgo(noiBat.publishedAt)}
          </p>
        )}
      </Link>

      <ul>
        {baiViet.map((a, i) => (
          <li key={a.slug} className="border-b last:border-b-0" style={{ borderColor: 'var(--border)' }}>
            <Link
              href={`/tin-tuc/${a.slug}`}
              onMouseEnter={() => setDangXem(i)}
              onFocus={() => setDangXem(i)}
              aria-current={i === dangXem ? 'true' : undefined}
              className="block py-2.5 text-base font-semibold leading-snug transition-colors"
              style={{ color: i === dangXem ? 'var(--primary-text)' : 'var(--text)' }}
            >
              <span className="line-clamp-2">{a.title}</span>
            </Link>
          </li>
        ))}
      </ul>

      <aside className="hidden gap-4 xl:grid xl:content-start">
        {quangCao.slice(0, 2).map((d) => (
          <Link key={d.slug} href={`/du-an/${d.slug}`}
                className="card card-hover group block overflow-hidden">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--bg-muted)]">
              {d.coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.coverUrl} alt={d.name} loading="lazy"
                     className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
              )}
            </div>
            <div className="p-2.5">
              <p className="text-micro font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>
                Dự án nổi bật
              </p>
              <p className="mt-0.5 line-clamp-2 text-body font-bold leading-snug transition-colors group-hover:text-[var(--primary-text)]">
                {d.name}
              </p>
              <p className="mt-1 flex items-center gap-1 text-meta" style={{ color: 'var(--text-muted)' }}>
                {d.wardName}
                <ArrowRight size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" className="ml-auto" />
              </p>
            </div>
          </Link>
        ))}
      </aside>
    </div>
  )
}
