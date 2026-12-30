'use client'
import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

type Media = { url: string; kind: string; caption: string | null; isCover: boolean }

export function Gallery({ media, title }: { media: Media[]; title: string }) {
  const images = media.filter((m) => m.kind === 'IMAGE')
  const [idx, setIdx] = useState(0)
  const [lightbox, setLightbox] = useState(false)

  const go = useCallback(
    (d: number) => setIdx((i) => (i + d + images.length) % images.length),
    [images.length]
  )

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(false)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [lightbox, go])

  if (!images.length) {
    return <div className="aspect-[16/10] w-full rounded-[var(--radius)]" style={{ background: 'var(--bg-muted)' }} />
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-[var(--radius)]">
        <button
          onClick={() => setLightbox(true)}
          className="relative block aspect-[16/10] w-full overflow-hidden bg-[var(--bg-muted)]"
          aria-label="Xem ảnh lớn"
        >
          <img src={images[idx].url} alt={images[idx].caption ?? title} className="h-full w-full object-cover" />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-3 top-[calc(50%-1.125rem)] grid h-9 w-9 place-items-center rounded-full text-white"
              style={{ background: 'rgba(8,12,22,.6)' }}
              aria-label="Ảnh trước"
            >
              <ChevronLeft size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-3 top-[calc(50%-1.125rem)] grid h-9 w-9 place-items-center rounded-full text-white"
              style={{ background: 'rgba(8,12,22,.6)' }}
              aria-label="Ảnh sau"
            >
              <ChevronRight size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
            </button>
          </>
        )}

        <span className="pointer-events-none absolute bottom-3 right-3 rounded-md px-2 py-1 text-body font-semibold text-white" style={{ background: 'rgba(8,12,22,.68)' }}>
          {idx + 1} / {images.length}
        </span>
        {images[idx].caption && (
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-md px-2 py-1 text-body font-medium text-white" style={{ background: 'rgba(8,12,22,.68)' }}>
            {images[idx].caption}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1 scroll-thin">
          {images.map((m, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              aria-label={`Ảnh ${i + 1}`}
              aria-current={i === idx}
              className="h-16 w-[5.375rem] shrink-0 overflow-hidden rounded-[var(--radius-sm)] border-2 transition-opacity"
              style={{ borderColor: i === idx ? 'var(--primary)' : 'transparent', opacity: i === idx ? 1 : 0.62 }}
            >
              <img src={m.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div className="hien-nen fixed inset-0 z-[200] flex items-center justify-center" style={{ background: 'rgba(6,9,16,.94)' }}>
          <button onClick={() => setLightbox(false)} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full text-white" style={{ background: 'rgba(255,255,255,.14)' }} aria-label="Đóng">
            <X size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
          </button>
          <button onClick={() => go(-1)} className="absolute left-4 grid h-11 w-11 place-items-center rounded-full text-white" style={{ background: 'rgba(255,255,255,.14)' }} aria-label="Ảnh trước">
            <ChevronLeft size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
          </button>
          <img src={images[idx].url} alt={images[idx].caption ?? title} className="hien-khung max-h-[86dvh] max-w-[92vw] object-contain" />
          <button onClick={() => go(1)} className="absolute right-4 grid h-11 w-11 place-items-center rounded-full text-white" style={{ background: 'rgba(255,255,255,.14)' }} aria-label="Ảnh sau">
            <ChevronRight size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
          </button>
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-base text-white/80">
            {idx + 1} / {images.length}{images[idx].caption ? ` · ${images[idx].caption}` : ''}
          </p>
        </div>
      )}
    </>
  )
}
