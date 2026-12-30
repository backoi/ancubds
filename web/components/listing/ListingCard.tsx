import Link from 'next/link'
import type { ListingCardData } from '@/lib/data/listings'
import { formatArea, formatPriceByTx, formatPricePerSqm, timeAgo } from '@/lib/domain/format'
import { directionLabel, propertyTypeLabel } from '@/lib/domain/taxonomy'
import { TrustPill } from '@/components/ui/TrustBadge'
import { SaveButton } from './SaveButton'
import { Clock, Images, MapPin, User } from 'lucide-react'
import { CO_ICON, NET_ICON} from '@/components/ui/icon'

export function ListingCard({ l, saved = false }: { l: ListingCardData; saved?: boolean }) {
  const p = l.property
  const cover = p.media.find((m) => m.isCover) ?? p.media[0]
  const photoCount = p.media.filter((m) => m.kind === 'IMAGE').length

  return (
    <article className="card card-hover group overflow-hidden">
      <Link href={`/${l.slug}`} className="flex h-full flex-col sm:flex-row">
        <div className="relative shrink-0 overflow-hidden sm:w-[12.5rem]">
          <div className="aspect-[4/3] w-full bg-[var(--bg-muted)] sm:aspect-auto sm:h-full">
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cover.url}
                alt={l.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            )}
          </div>

          <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
            <TrustPill gonGang legalStatus={p.legalStatus} nationalCode={p.nationalCode} legalTier={p.legalTier} legalScore={p.legalScore} />
          </div>

          <div className="absolute bottom-2 left-2 flex gap-1.5">
            {photoCount > 0 && (
              <span className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-meta font-semibold text-white" style={{ background: 'rgba(8,12,22,.72)' }}>
                <Images size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
                {photoCount}
              </span>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col p-3">
          <h3 className="line-clamp-2 text-title-lg font-bold leading-snug transition-colors group-hover:text-[var(--primary-text)]">
            {l.title}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span className="so-lon text-title-lg font-bold" style={{ color: 'var(--accent)' }}>
              {formatPriceByTx(l.priceVnd, l.transactionType)}
            </span>
            {l.transactionType === 'SALE' && (
              <span className="so-cot text-base font-semibold" style={{ color: 'var(--text-muted)' }}>
                {formatPricePerSqm(l.priceVnd, p.areaSqm)}
              </span>
            )}
            {l.negotiable && <span className="badge badge-muted">Thương lượng</span>}
          </div>

          <ul className="so-cot mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-body" style={{ color: 'var(--text-muted)' }}>
            <li className="font-semibold">{formatArea(p.areaSqm)}</li>
            {p.bedrooms ? <li>· {p.bedrooms} PN</li> : null}
            {p.bathrooms ? <li>· {p.bathrooms} WC</li> : null}
            {p.direction ? <li>· Hướng {directionLabel(p.direction)}</li> : null}
            <li className="badge badge-muted">{propertyTypeLabel(p.propertyType)}</li>
          </ul>

          <p className="mt-1.5 line-clamp-1 text-body" style={{ color: 'var(--text-muted)' }}>
            <MapPin className="mr-1 inline-block align-[-2px]" size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
            {p.wardName}, {p.provinceName}
          </p>

          {p.project && (
            <p className="mt-1 text-body font-medium" style={{ color: 'var(--primary-text)' }}>
              Dự án {p.project.name}
            </p>
          )}

          <div className="mt-auto flex items-center justify-between gap-2 pt-2">
            <span className="flex min-w-0 items-center gap-1.5 text-body" style={{ color: 'var(--text-subtle)' }}>
              <Clock size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" className="shrink-0" />
              {l.publishedAt ? timeAgo(l.publishedAt) : 'Chưa đăng'}
              <span aria-hidden="true">·</span>
              <User size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" className="shrink-0" />
              <span className="truncate">{l.contactName}</span>
            </span>
            <SaveButton listingId={l.id} initialSaved={saved} />
          </div>
        </div>
      </Link>
    </article>
  )
}

export function ListingCardGrid({ l, saved = false }: { l: ListingCardData; saved?: boolean }) {
  const p = l.property
  const cover = p.media.find((m) => m.isCover) ?? p.media[0]
  const photoCount = p.media.filter((m) => m.kind === 'IMAGE').length

  return (
    <article className="card card-hover group flex flex-col overflow-hidden">
      <Link href={`/${l.slug}`} className="flex min-w-0 flex-1 flex-col">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--bg-muted)]">
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover.url}
              alt={l.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          )}
          <div className="absolute left-1.5 top-1.5 flex flex-wrap gap-1.5">
            <TrustPill gonGang legalStatus={p.legalStatus} nationalCode={p.nationalCode}
                       legalTier={p.legalTier} legalScore={p.legalScore} />
          </div>
          {photoCount > 1 && (
            <span
              className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-caption font-semibold text-white"
              style={{ background: 'rgba(8,12,22,.72)' }}
            >
              <Images size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
              {photoCount}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col px-2.5 pb-2 pt-2.5">
          <h3 className="line-clamp-2 min-h-[2.8em] text-title font-bold leading-[1.4] transition-colors group-hover:text-[var(--primary-text)]">
            {l.title}
          </h3>

          <p className="so-lon mt-1.5 flex items-baseline gap-1 overflow-hidden text-title font-bold leading-tight"
             style={{ color: 'var(--accent)' }}>
            <span className="shrink-0 whitespace-nowrap">{formatPriceByTx(l.priceVnd, l.transactionType)}</span>
            <span className="truncate font-bold">· {formatArea(p.areaSqm)}</span>
          </p>

          <p className="mt-1.5 flex items-center gap-1 truncate text-body" style={{ color: 'var(--text-muted)' }}>
            <MapPin className="shrink-0" size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
            <span className="truncate">{p.wardName}, {p.provinceName}</span>
          </p>
        </div>
      </Link>

      <div
        className="mt-auto flex items-center justify-between gap-2 border-t px-2.5 py-1.5"
        style={{ borderColor: 'var(--border)' }}
      >
        <span className="flex min-w-0 items-center gap-1 truncate text-meta" style={{ color: 'var(--text-subtle)' }}>
          <Clock size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{l.publishedAt ? `Đăng ${timeAgo(l.publishedAt)}` : 'Chưa đăng'}</span>
        </span>
        <SaveButton listingId={l.id} initialSaved={saved} />
      </div>
    </article>
  )
}

