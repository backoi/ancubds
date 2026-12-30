'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export type HeroBannerSlide = {
  id: string
  advertiser: string
  title: string
  subtitle: string | null
  imageUrl: string
  ctaLabel: string | null
  ctaHref: string | null
  overlayFrom: string
  overlayTo: string
}

const AUTOPLAY_MS = 6500

export function HeroBanner({
  slides, children,
}: {
  slides: HeroBannerSlide[]
  children: React.ReactNode
}) {
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  const go = useCallback(
    (d: number) => setIdx((i) => (slides.length ? (i + d + slides.length) % slides.length : 0)),
    [slides.length]
  )

  const giamChuyenDong = useSyncExternalStore(
    (goiLai) => {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
      mq.addEventListener('change', goiLai)
      return () => mq.removeEventListener('change', goiLai)
    },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  )

  useEffect(() => {
    if (paused || giamChuyenDong || slides.length < 2) return
    timer.current = setInterval(() => go(1), AUTOPLAY_MS)
    return () => { if (timer.current) clearInterval(timer.current) }
  }, [paused, giamChuyenDong, slides.length, go])

  const hasSlides = slides.length > 0
  const many = slides.length > 1
  const slide = hasSlides ? slides[idx] : null

  return (
    <section
      className="relative isolate overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Quảng cáo dự án"
    >
      <div className="absolute inset-0 -z-10">
        {hasSlides ? (
          slides.map((s, i) => (
            <div
              key={s.id}
              aria-hidden={i !== idx}
              className="absolute inset-0 transition-opacity duration-700"
              style={{ opacity: i === idx ? 1 : 0 }}
            >
              <img
                src={s.imageUrl}
                alt=""
                className="h-full w-full object-cover"
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'auto'}
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(97deg, ${s.overlayFrom}f2 0%, ${s.overlayFrom}cc 30%, ${s.overlayTo}5c 62%, ${s.overlayTo}1f 100%)`,
                }}
              />
            </div>
          ))
        ) : (
          <div className="absolute inset-0" style={{ background: 'linear-gradient(110deg, #0a2540 0%, #1266cc 100%)' }} />
        )}
      </div>

      {many && (
        <>
          <NavButton dir={-1} onClick={() => go(-1)} className="absolute left-3 top-1/2 hidden -translate-y-1/2 xl:grid" />
          <NavButton dir={1} onClick={() => go(1)} className="absolute right-3 top-1/2 hidden -translate-y-1/2 xl:grid" />
        </>
      )}

      <div className="container-page relative flex min-h-[28rem] flex-col py-10 sm:min-h-[32rem] sm:py-12">
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-[46rem]">{children}</div>
        </div>

        {slide && (
          <div className="mt-8 grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end">
            <div className="min-w-0 max-w-xl">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-micro font-bold uppercase tracking-wide"
                style={{ background: 'rgba(255,255,255,.22)', color: '#fff' }}
              >
                Quảng cáo · {slide.advertiser}
              </span>
              <h2 className="mt-2 text-head font-bold leading-[1.15] text-white drop-shadow-sm sm:text-display">
                {slide.ctaHref ? (
                  <Link href={slide.ctaHref} className="transition-opacity hover:opacity-85">
                    {slide.title}
                  </Link>
                ) : slide.title}
              </h2>
              {slide.subtitle && (
                <p className="mt-1.5 text-base leading-relaxed" style={{ color: 'rgba(255,255,255,.9)' }}>
                  {slide.subtitle}
                </p>
              )}
            </div>

            {many ? (
              <div className="flex items-center justify-center gap-3 sm:justify-self-center">
                <NavButton dir={-1} onClick={() => go(-1)} className="grid xl:hidden" />
                <div className="nen-toi flex gap-1.5" role="tablist" aria-label="Chọn quảng cáo">
                  {slides.map((sl, i) => (
                    <button
                      key={sl.id}
                      role="tab"
                      aria-selected={i === idx}
                      aria-label={`Quảng cáo ${i + 1}: ${sl.title}`}
                      onClick={() => setIdx(i)}
                      className="h-2 rounded-full transition-all"
                      style={{ width: i === idx ? 26 : 8, background: i === idx ? '#fff' : 'rgba(255,255,255,.45)' }}
                    />
                  ))}
                </div>
                <NavButton dir={1} onClick={() => go(1)} className="grid xl:hidden" />
              </div>
            ) : (
              <div />
            )}

          </div>
        )}
      </div>
    </section>
  )
}

function NavButton({ dir, onClick, className }: { dir: -1 | 1; onClick: () => void; className: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={dir === -1 ? 'Quảng cáo trước' : 'Quảng cáo sau'}
      className={`h-11 w-11 shrink-0 place-items-center rounded-full backdrop-blur-sm transition hover:brightness-125 ${className}`}
      style={{ background: 'rgba(12,24,44,.4)', color: '#fff', border: '1px solid rgba(255,255,255,.35)' }}
    >
      {dir === -1
        ? <ChevronLeft size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
        : <ChevronRight size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />}
    </button>
  )
}
