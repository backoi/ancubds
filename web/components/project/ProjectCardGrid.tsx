import Link from 'next/link'
import { formatInt, formatPrice } from '@/lib/domain/format'
import { MapPin, Building2, Landmark } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export type ProjectCardData = {
  id: string
  slug: string
  name: string
  coverUrl: string | null
  wardName: string
  priceFromVnd: number | null
  totalUnits: number | null
  handoverYear: number | null
  developer?: { name: string } | null
}

export function ProjectCardGrid({ p }: { p: ProjectCardData }) {
  return (
    <article className="card card-hover group flex flex-col overflow-hidden">
      <Link href={`/du-an/${p.slug}`} className="flex min-w-0 flex-1 flex-col">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--bg-muted)]">
          {p.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.coverUrl}
              alt={p.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col px-2.5 pb-2 pt-2.5">
          <h3 className="line-clamp-2 min-h-[2.8em] text-title font-bold leading-[1.4] transition-colors group-hover:text-[var(--primary-text)]">
            {p.name}
          </h3>

          <p
            className="mt-1.5 flex items-baseline gap-1 overflow-hidden text-title font-bold leading-tight"
            style={{ color: 'var(--accent)' }}
          >
            <span className="shrink-0 whitespace-nowrap">Từ {formatPrice(p.priceFromVnd ?? 0)}</span>
            {p.totalUnits ? (
              <span className="flex items-center gap-1 truncate font-bold">
                <span aria-hidden="true">·</span>
                <Building2 size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" className="shrink-0" />
                {formatInt(p.totalUnits)} căn
              </span>
            ) : null}
          </p>

          <p className="mt-1.5 flex items-center gap-1 truncate text-body" style={{ color: 'var(--text-muted)' }}>
            <MapPin className="shrink-0" size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
            <span className="truncate">{p.wardName}, Hà Nội</span>
          </p>
        </div>
      </Link>

      <div
        className="mt-auto flex items-center justify-between gap-2 border-t px-2.5 py-1.5"
        style={{ borderColor: 'var(--border)' }}
      >
        {p.developer?.name ? (
          <span className="flex min-w-0 items-center gap-1 text-meta" style={{ color: 'var(--text-subtle)' }}>
            <Landmark size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{p.developer.name}</span>
          </span>
        ) : <span />}
        {p.handoverYear ? (
          <span className="badge badge-info shrink-0">Bàn giao {p.handoverYear}</span>
        ) : null}
      </div>
    </article>
  )
}
